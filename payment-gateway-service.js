// Payment Gateway Integration Module
// BusinessHub Pro - Complete Payment Processing System

const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const paypal = require('paypal-rest-sdk');
const Razorpay = require('razorpay');

// PayPal Configuration
paypal.configure({
  'mode': process.env.PAYPAL_MODE || 'sandbox',
  'client_id': process.env.PAYPAL_CLIENT_ID,
  'client_secret': process.env.PAYPAL_CLIENT_SECRET
});

// Razorpay Configuration
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET
});

// Payment Gateway Service
class PaymentGatewayService {
  constructor() {
    this.supportedGateways = ['stripe', 'paypal', 'razorpay'];
  }

  // Create Payment Intent
  async createPaymentIntent(gateway, amount, currency, metadata = {}) {
    try {
      switch (gateway.toLowerCase()) {
        case 'stripe':
          return await this.createStripePaymentIntent(amount, currency, metadata);
        case 'paypal':
          return await this.createPayPalPayment(amount, currency, metadata);
        case 'razorpay':
          return await this.createRazorpayOrder(amount, currency, metadata);
        default:
          throw new Error(`Unsupported payment gateway: ${gateway}`);
      }
    } catch (error) {
      console.error(`Payment intent creation error for ${gateway}:`, error);
      throw error;
    }
  }

  // Stripe Payment Intent
  async createStripePaymentIntent(amount, currency = 'usd', metadata = {}) {
    try {
      const paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(amount * 100), // Convert to cents
        currency: currency.toLowerCase(),
        metadata: metadata,
        automatic_payment_methods: {
          enabled: true,
        },
        payment_method_types: ['card'],
      });

      return {
        gateway: 'stripe',
        client_secret: paymentIntent.client_secret,
        payment_intent_id: paymentIntent.id,
        amount: paymentIntent.amount,
        currency: paymentIntent.currency,
        status: paymentIntent.status
      };
    } catch (error) {
      throw new Error(`Stripe payment intent failed: ${error.message}`);
    }
  }

  // PayPal Payment Creation
  async createPayPalPayment(amount, currency = 'USD', metadata = {}) {
    return new Promise((resolve, reject) => {
      const payment_data = {
        intent: 'sale',
        payer: {
          payment_method: 'paypal'
        },
        redirect_urls: {
          return_url: metadata.return_url || `${process.env.BASE_URL}/payment/paypal/return`,
          cancel_url: metadata.cancel_url || `${process.env.BASE_URL}/payment/paypal/cancel`
        },
        transactions: [{
          amount: {
            total: amount.toFixed(2),
            currency: currency.toUpperCase()
          },
          description: metadata.description || 'BusinessHub Pro Payment',
          custom: metadata.custom || ''
        }]
      };

      paypal.payment.create(payment_data, (error, payment) => {
        if (error) {
          reject(new Error(`PayPal payment creation failed: ${error.message}`));
        } else {
          const approval_url = payment.links.find(link => link.rel === 'approval_url');
          resolve({
            gateway: 'paypal',
            payment_id: payment.id,
            approval_url: approval_url.href,
            amount: amount,
            currency: currency,
            status: 'created'
          });
        }
      });
    });
  }

  // Razorpay Order Creation
  async createRazorpayOrder(amount, currency = 'INR', metadata = {}) {
    try {
      if (currency.toUpperCase() !== 'INR') {
        throw new Error('Razorpay only supports INR currency');
      }

      const order = await razorpay.orders.create({
        amount: Math.round(amount * 100), // Convert to paise
        currency: currency.toUpperCase(),
        receipt: metadata.receipt || `receipt_${Date.now()}`,
        notes: metadata.notes || {},
        payment_capture: 1
      });

      return {
        gateway: 'razorpay',
        order_id: order.id,
        amount: order.amount,
        currency: order.currency,
        status: order.status,
        key_id: process.env.RAZORPAY_KEY_ID
      };
    } catch (error) {
      throw new Error(`Razorpay order creation failed: ${error.message}`);
    }
  }

  // Verify Payment
  async verifyPayment(gateway, paymentData) {
    try {
      switch (gateway.toLowerCase()) {
        case 'stripe':
          return await this.verifyStripePayment(paymentData);
        case 'paypal':
          return await this.verifyPayPalPayment(paymentData);
        case 'razorpay':
          return await this.verifyRazorpayPayment(paymentData);
        default:
          throw new Error(`Unsupported payment gateway: ${gateway}`);
      }
    } catch (error) {
      console.error(`Payment verification error for ${gateway}:`, error);
      throw error;
    }
  }

  // Verify Stripe Payment
  async verifyStripePayment(paymentIntentId) {
    try {
      const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
      
      return {
        gateway: 'stripe',
        payment_id: paymentIntent.id,
        status: paymentIntent.status,
        amount: paymentIntent.amount,
        currency: paymentIntent.currency,
        paid: paymentIntent.status === 'succeeded',
        charges: paymentIntent.charges.data.map(charge => ({
          id: charge.id,
          amount: charge.amount,
          currency: charge.currency,
          status: charge.status,
          payment_method: charge.payment_method
        }))
      };
    } catch (error) {
      throw new Error(`Stripe payment verification failed: ${error.message}`);
    }
  }

  // Verify PayPal Payment
  async verifyPayPalPayment(paymentId, payerId) {
    return new Promise((resolve, reject) => {
      paypal.payment.execute(paymentId, { payer_id: payerId }, (error, payment) => {
        if (error) {
          reject(new Error(`PayPal payment verification failed: ${error.message}`));
        } else {
          resolve({
            gateway: 'paypal',
            payment_id: payment.id,
            status: payment.state,
            amount: payment.transactions[0].amount.total,
            currency: payment.transactions[0].amount.currency,
            paid: payment.state === 'approved',
            payer_info: payment.payer.payer_info
          });
        }
      });
    });
  }

  // Verify Razorpay Payment
  async verifyRazorpayPayment(orderId, razorpay_payment_id, razorpay_signature) {
    try {
      const crypto = require('crypto');
      const generated_signature = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
        .update(`${orderId}|${razorpay_payment_id}`)
        .digest('hex');

      const is_valid = generated_signature === razorpay_signature;

      if (is_valid) {
        const payment = await razorpay.payments.fetch(razorpay_payment_id);
        return {
          gateway: 'razorpay',
          payment_id: payment.id,
          order_id: orderId,
          status: payment.status,
          amount: payment.amount,
          currency: payment.currency,
          paid: payment.status === 'captured',
          method: payment.method,
          email: payment.email
        };
      } else {
        throw new Error('Invalid Razorpay signature');
      }
    } catch (error) {
      throw new Error(`Razorpay payment verification failed: ${error.message}`);
    }
  }

  // Create Subscription
  async createSubscription(gateway, planId, customerId, metadata = {}) {
    try {
      switch (gateway.toLowerCase()) {
        case 'stripe':
          return await this.createStripeSubscription(planId, customerId, metadata);
        case 'paypal':
          return await this.createPayPalSubscription(planId, customerId, metadata);
        case 'razorpay':
          return await this.createRazorpaySubscription(planId, customerId, metadata);
        default:
          throw new Error(`Unsupported payment gateway: ${gateway}`);
      }
    } catch (error) {
      console.error(`Subscription creation error for ${gateway}:`, error);
      throw error;
    }
  }

  // Create Stripe Subscription
  async createStripeSubscription(planId, customerId, metadata = {}) {
    try {
      const subscription = await stripe.subscriptions.create({
        customer: customerId,
        items: [{ plan: planId }],
        metadata: metadata,
        payment_behavior: 'default_incomplete',
        expand: ['latest_invoice.payment_intent']
      });

      return {
        gateway: 'stripe',
        subscription_id: subscription.id,
        client_secret: subscription.latest_invoice.payment_intent.client_secret,
        status: subscription.status,
        current_period_start: subscription.current_period_start,
        current_period_end: subscription.current_period_end
      };
    } catch (error) {
      throw new Error(`Stripe subscription creation failed: ${error.message}`);
    }
  }

  // Create PayPal Subscription
  async createPayPalSubscription(planId, customerId, metadata = {}) {
    return new Promise((resolve, reject) => {
      const subscription_data = {
        'plan_id': planId,
        'custom_id': customerId,
        'application_context': {
          'brand_name': 'BusinessHub Pro',
          'locale': 'en-US',
          'shipping_preference': 'NO_SHIPPING',
          'user_action': 'SUBSCRIBE_NOW',
          'payment_method': {
            'payer_selected': 'PAYPAL',
            'payee_preferred': 'IMMEDIATELY_REQUIRED'
          },
          'return_url': metadata.return_url || `${process.env.BASE_URL}/subscription/paypal/return`,
          'cancel_url': metadata.cancel_url || `${process.env.BASE_URL}/subscription/paypal/cancel`
        }
      };

      paypal.billing.subscriptions.create(subscription_data, (error, subscription) => {
        if (error) {
          reject(new Error(`PayPal subscription creation failed: ${error.message}`));
        } else {
          const approval_url = subscription.links.find(link => link.rel === 'approve');
          resolve({
            gateway: 'paypal',
            subscription_id: subscription.id,
            approval_url: approval_url.href,
            status: subscription.status
          });
        }
      });
    });
  }

  // Create Razorpay Subscription
  async createRazorpaySubscription(planId, customerId, metadata = {}) {
    try {
      const subscription = await razorpay.subscriptions.create({
        plan_id: planId,
        customer_notify: 1,
        quantity: 1,
        total_count: 12, // 12 months
        start_at: Math.floor(Date.now() / 1000) + 86400, // Start tomorrow
        notes: metadata.notes || {},
        customer_id: customerId
      });

      return {
        gateway: 'razorpay',
        subscription_id: subscription.id,
        status: subscription.status,
        current_period_start: subscription.start_at,
        short_url: subscription.short_url
      };
    } catch (error) {
      throw new Error(`Razorpay subscription creation failed: ${error.message}`);
    }
  }

  // Cancel Subscription
  async cancelSubscription(gateway, subscriptionId) {
    try {
      switch (gateway.toLowerCase()) {
        case 'stripe':
          return await this.cancelStripeSubscription(subscriptionId);
        case 'paypal':
          return await this.cancelPayPalSubscription(subscriptionId);
        case 'razorpay':
          return await this.cancelRazorpaySubscription(subscriptionId);
        default:
          throw new Error(`Unsupported payment gateway: ${gateway}`);
      }
    } catch (error) {
      console.error(`Subscription cancellation error for ${gateway}:`, error);
      throw error;
    }
  }

  // Cancel Stripe Subscription
  async cancelStripeSubscription(subscriptionId) {
    try {
      const subscription = await stripe.subscriptions.del(subscriptionId);
      return {
        gateway: 'stripe',
        subscription_id: subscription.id,
        status: subscription.status,
        canceled_at: subscription.canceled_at
      };
    } catch (error) {
      throw new Error(`Stripe subscription cancellation failed: ${error.message}`);
    }
  }

  // Cancel PayPal Subscription
  async cancelPayPalSubscription(subscriptionId) {
    return new Promise((resolve, reject) => {
      paypal.billing.subscriptions.cancel(subscriptionId, {}, (error, subscription) => {
        if (error) {
          reject(new Error(`PayPal subscription cancellation failed: ${error.message}`));
        } else {
          resolve({
            gateway: 'paypal',
            subscription_id: subscription.id,
            status: subscription.status
          });
        }
      });
    });
  }

  // Cancel Razorpay Subscription
  async cancelRazorpaySubscription(subscriptionId) {
    try {
      const subscription = await razorpay.subscriptions.cancel(subscriptionId);
      return {
        gateway: 'razorpay',
        subscription_id: subscription.id,
        status: subscription.status,
        end_at: subscription.end_at
      };
    } catch (error) {
      throw new Error(`Razorpay subscription cancellation failed: ${error.message}`);
    }
  }

  // Get Payment Methods
  async getPaymentMethods(gateway, customerId) {
    try {
      switch (gateway.toLowerCase()) {
        case 'stripe':
          return await this.getStripePaymentMethods(customerId);
        case 'paypal':
          return await this.getPayPalPaymentMethods(customerId);
        case 'razorpay':
          return await this.getRazorpayPaymentMethods(customerId);
        default:
          throw new Error(`Unsupported payment gateway: ${gateway}`);
      }
    } catch (error) {
      console.error(`Payment methods fetch error for ${gateway}:`, error);
      throw error;
    }
  }

  // Get Stripe Payment Methods
  async getStripePaymentMethods(customerId) {
    try {
      const paymentMethods = await stripe.paymentMethods.list({
        customer: customerId,
        type: 'card'
      });

      return {
        gateway: 'stripe',
        payment_methods: paymentMethods.data.map(method => ({
          id: method.id,
          type: method.type,
          card: {
            brand: method.card.brand,
            last4: method.card.last4,
            exp_month: method.card.exp_month,
            exp_year: method.card.exp_year
          },
          created: method.created
        }))
      };
    } catch (error) {
      throw new Error(`Stripe payment methods fetch failed: ${error.message}`);
    }
  }

  // Get PayPal Payment Methods
  async getPayPalPaymentMethods(customerId) {
    // PayPal doesn't have a direct way to list saved payment methods
    // This would typically be handled through PayPal's vault
    return {
      gateway: 'paypal',
      payment_methods: [],
      message: 'PayPal payment methods are managed through PayPal account'
    };
  }

  // Get Razorpay Payment Methods
  async getRazorpayPaymentMethods(customerId) {
    try {
      const cards = await razorpay.customers.fetchCards(customerId);
      return {
        gateway: 'razorpay',
        payment_methods: cards.items.map(card => ({
          id: card.id,
          type: 'card',
          card: {
            last4: card.last4,
            network: card.network,
            issuer: card.issuer,
            exp_month: card.exp_month,
            exp_year: card.exp_year
          },
          created: card.created_at
        }))
      };
    } catch (error) {
      throw new Error(`Razorpay payment methods fetch failed: ${error.message}`);
    }
  }

  // Process Refund
  async processRefund(gateway, paymentId, amount, reason = 'requested_by_customer') {
    try {
      switch (gateway.toLowerCase()) {
        case 'stripe':
          return await this.processStripeRefund(paymentId, amount, reason);
        case 'paypal':
          return await this.processPayPalRefund(paymentId, amount, reason);
        case 'razorpay':
          return await this.processRazorpayRefund(paymentId, amount, reason);
        default:
          throw new Error(`Unsupported payment gateway: ${gateway}`);
      }
    } catch (error) {
      console.error(`Refund processing error for ${gateway}:`, error);
      throw error;
    }
  }

  // Process Stripe Refund
  async processStripeRefund(paymentIntentId, amount, reason) {
    try {
      const refund = await stripe.refunds.create({
        payment_intent: paymentIntentId,
        amount: amount ? Math.round(amount * 100) : undefined, // Convert to cents if provided
        reason: reason
      });

      return {
        gateway: 'stripe',
        refund_id: refund.id,
        amount: refund.amount,
        currency: refund.currency,
        status: refund.status,
        reason: refund.reason
      };
    } catch (error) {
      throw new Error(`Stripe refund processing failed: ${error.message}`);
    }
  }

  // Process PayPal Refund
  async processPayPalRefund(saleId, amount, reason) {
    return new Promise((resolve, reject) => {
      const refund_data = {
        amount: {
          total: amount.toFixed(2),
          currency: 'USD'
        }
      };

      paypal.sale.refund(saleId, refund_data, (error, refund) => {
        if (error) {
          reject(new Error(`PayPal refund processing failed: ${error.message}`));
        } else {
          resolve({
            gateway: 'paypal',
            refund_id: refund.id,
            amount: refund.amount.total,
            currency: refund.amount.currency,
            status: refund.state
          });
        }
      });
    });
  }

  // Process Razorpay Refund
  async processRazorpayRefund(paymentId, amount, reason) {
    try {
      const refund = await razorpay.payments.refund(paymentId, {
        amount: amount ? Math.round(amount * 100) : undefined // Convert to paise if provided
      });

      return {
        gateway: 'razorpay',
        refund_id: refund.id,
        amount: refund.amount,
        currency: refund.currency,
        status: refund.status,
        speed: refund.speed_processed
      };
    } catch (error) {
      throw new Error(`Razorpay refund processing failed: ${error.message}`);
    }
  }

  // Webhook Handler
  async handleWebhook(gateway, event, signature) {
    try {
      switch (gateway.toLowerCase()) {
        case 'stripe':
          return await this.handleStripeWebhook(event, signature);
        case 'paypal':
          return await this.handlePayPalWebhook(event);
        case 'razorpay':
          return await this.handleRazorpayWebhook(event, signature);
        default:
          throw new Error(`Unsupported payment gateway: ${gateway}`);
      }
    } catch (error) {
      console.error(`Webhook handling error for ${gateway}:`, error);
      throw error;
    }
  }

  // Handle Stripe Webhook
  async handleStripeWebhook(event, signature) {
    try {
      const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
      
      // Verify webhook signature
      const crypto = require('crypto');
      const expectedSignature = crypto
        .createHmac('sha256', webhookSecret)
        .update(event)
        .digest('hex');

      if (signature !== expectedSignature) {
        throw new Error('Invalid webhook signature');
      }

      const webhookEvent = JSON.parse(event);
      
      return {
        gateway: 'stripe',
        event_type: webhookEvent.type,
        event_id: webhookEvent.id,
        data: webhookEvent.data,
        processed: true
      };
    } catch (error) {
      throw new Error(`Stripe webhook handling failed: ${error.message}`);
    }
  }

  // Handle PayPal Webhook
  async handlePayPalWebhook(event) {
    try {
      const webhookEvent = JSON.parse(event);
      
      // Verify PayPal webhook (implementation depends on PayPal webhook verification)
      return {
        gateway: 'paypal',
        event_type: webhookEvent.event_type,
        event_id: webhookEvent.id,
        resource: webhookEvent.resource,
        processed: true
      };
    } catch (error) {
      throw new Error(`PayPal webhook handling failed: ${error.message}`);
    }
  }

  // Handle Razorpay Webhook
  async handleRazorpayWebhook(event, signature) {
    try {
      const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
      
      // Verify webhook signature
      const crypto = require('crypto');
      const expectedSignature = crypto
        .createHmac('sha256', webhookSecret)
        .update(event)
        .digest('hex');

      if (signature !== expectedSignature) {
        throw new Error('Invalid webhook signature');
      }

      const webhookEvent = JSON.parse(event);
      
      return {
        gateway: 'razorpay',
        event_type: webhookEvent.event,
        event_id: webhookEvent.id,
        data: webhookEvent.payload,
        processed: true
      };
    } catch (error) {
      throw new Error(`Razorpay webhook handling failed: ${error.message}`);
    }
  }
}

module.exports = PaymentGatewayService;