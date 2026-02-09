/**
 * BusinessHub Pro - Service Orchestrator
 * Manages coordination between all services
 */

class ServiceOrchestrator {
  constructor(services = {}) {
    this.services = services;
    this.eventEmitters = {};
    this.initialized = false;
  }

  /**
   * Initialize all services and their dependencies
   */
  async initialize() {
    try {
      console.log('🔧 Initializing service orchestrator...');
      
      // Initialize services in dependency order
      const initOrder = [
        'auth',
        'users',
        'crm',
        'email-marketing',
        'payment-gateway',
        'whatsapp',
        'lms',
        'erp',
        'analytics',
        'social-media',
        'affiliate'
      ];

      for (const serviceName of initOrder) {
        if (this.services[serviceName] && typeof this.services[serviceName].init === 'function') {
          await this.services[serviceName].init();
          console.log(`✅ Service initialized: ${serviceName}`);
        }
      }

      this.initialized = true;
      console.log('✅ All services initialized\n');
    } catch (error) {
      console.error('❌ Failed to initialize services:', error);
      throw error;
    }
  }

  /**
   * Get a service instance
   */
  getService(name) {
    if (!this.services[name]) {
      throw new Error(`Service '${name}' not found`);
    }
    return this.services[name];
  }

  /**
   * Call a service method with error handling
   */
  async callService(serviceName, methodName, ...args) {
    try {
      const service = this.getService(serviceName);
      
      if (typeof service[methodName] !== 'function') {
        throw new Error(`Method '${methodName}' not found in service '${serviceName}'`);
      }

      return await service[methodName](...args);
    } catch (error) {
      console.error(`Error calling ${serviceName}.${methodName}:`, error);
      throw error;
    }
  }

  /**
   * Execute a workflow across multiple services
   */
  async executeWorkflow(workflowName, data) {
    const workflows = {
      // User Registration Workflow
      'user-registration': async (userData) => {
        const user = await this.callService('users', 'create', userData);
        await this.callService('crm', 'createContact', { user_id: user.id, ...userData });
        await this.callService('email-marketing', 'subscribeToList', user.id, user.email);
        return user;
      },

      // Email Campaign Execution Workflow
      'email-campaign': async (campaignData) => {
        const campaign = await this.callService('email-marketing', 'createCampaign', campaignData);
        await this.callService('analytics', 'trackEvent', 'campaign_launched', { campaign_id: campaign.id });
        return campaign;
      },

      // Payment Processing Workflow
      'process-payment': async (paymentData) => {
        const payment = await this.callService('payment-gateway', 'processPayment', paymentData);
        if (payment.success) {
          await this.callService('crm', 'updateCustomerStatus', paymentData.customer_id, 'paid');
          await this.callService('erp', 'createInvoice', paymentData);
        }
        return payment;
      },

      // Order Fulfillment Workflow
      'order-fulfillment': async (orderData) => {
        const order = await this.callService('erp', 'createOrder', orderData);
        await this.callService('email-marketing', 'sendOrderConfirmation', order.customer_id, order.id);
        await this.callService('analytics', 'trackEvent', 'order_placed', { order_id: order.id });
        return order;
      },

      // Lead Scoring Workflow
      'lead-scoring': async (leadData) => {
        const score = await this.callService('crm', 'calculateLeadScore', leadData);
        if (score > 80) {
          await this.callService('email-marketing', 'sendHighValueLeadAlert', leadData);
        }
        return score;
      },

      // WhatsApp Campaign Workflow
      'whatsapp-campaign': async (campaignData) => {
        const campaign = await this.callService('whatsapp', 'createCampaign', campaignData);
        await this.callService('analytics', 'trackEvent', 'whatsapp_campaign_created', { campaign_id: campaign.id });
        return campaign;
      },

      // Course Enrollment Workflow
      'course-enrollment': async (enrollmentData) => {
        const enrollment = await this.callService('lms', 'enrollStudent', enrollmentData);
        await this.callService('email-marketing', 'sendEnrollmentConfirmation', enrollmentData.student_id);
        await this.callService('crm', 'updateStudentStatus', enrollmentData.student_id, 'enrolled');
        return enrollment;
      },

      // Affiliate Commission Workflow
      'affiliate-commission': async (saleData) => {
        const commission = await this.callService('affiliate', 'calculateCommission', saleData);
        await this.callService('erp', 'recordCommission', commission);
        return commission;
      }
    };

    if (!workflows[workflowName]) {
      throw new Error(`Workflow '${workflowName}' not found`);
    }

    return await workflows[workflowName](data);
  }

  /**
   * Get service status
   */
  getStatus() {
    const status = {
      initialized: this.initialized,
      services: {}
    };

    for (const [name, service] of Object.entries(this.services)) {
      status.services[name] = {
        loaded: !!service,
        hasInit: typeof service?.init === 'function',
        hasHealthCheck: typeof service?.healthCheck === 'function'
      };
    }

    return status;
  }

  /**
   * Health check for all services
   */
  async healthCheck() {
    const health = {
      timestamp: new Date().toISOString(),
      status: 'healthy',
      services: {}
    };

    for (const [name, service] of Object.entries(this.services)) {
      try {
        if (typeof service?.healthCheck === 'function') {
          const result = await service.healthCheck();
          health.services[name] = { status: 'healthy', ...result };
        } else {
          health.services[name] = { status: 'unknown' };
        }
      } catch (error) {
        health.services[name] = { status: 'unhealthy', error: error.message };
        health.status = 'degraded';
      }
    }

    return health;
  }

  /**
   * Get aggregated analytics
   */
  async getAggregatedAnalytics(timeRange = '30d') {
    try {
      const analytics = await this.callService('analytics', 'getAggregatedMetrics', timeRange);
      const crm = await this.callService('crm', 'getMetrics', timeRange);
      const email = await this.callService('email-marketing', 'getMetrics', timeRange);

      return {
        timestamp: new Date().toISOString(),
        timeRange,
        overview: analytics,
        crmMetrics: crm,
        emailMetrics: email
      };
    } catch (error) {
      console.error('Failed to get aggregated analytics:', error);
      return null;
    }
  }

  /**
   * Start background jobs across services
   */
  async startBackgroundJobs() {
    const backgroundTasks = {
      'email-marketing': 'processPendingCampaigns',
      'erp': 'generateReports',
      'affiliate': 'processCommissions',
      'lms': 'sendReminders',
      'crm': 'updateLeadScores'
    };

    for (const [serviceName, methodName] of Object.entries(backgroundTasks)) {
      try {
        const service = this.getService(serviceName);
        if (typeof service[methodName] === 'function') {
          service[methodName]().catch(error => {
            console.error(`Error in background job ${serviceName}.${methodName}:`, error);
          });
        }
      } catch (error) {
        console.error(`Failed to start background job for ${serviceName}:`, error.message);
      }
    }
  }

  /**
   * Get service metrics
   */
  async getServiceMetrics(serviceName) {
    try {
      const service = this.getService(serviceName);
      
      if (typeof service?.getMetrics === 'function') {
        return await service.getMetrics();
      }

      return { service: serviceName, message: 'Metrics not available' };
    } catch (error) {
      console.error(`Failed to get metrics for ${serviceName}:`, error);
      return null;
    }
  }

  /**
   * List all available services
   */
  listServices() {
    return Object.keys(this.services);
  }

  /**
   * Shutdown all services gracefully
   */
  async shutdown() {
    console.log('\n🛑 Shutting down service orchestrator...');
    
    for (const [name, service] of Object.entries(this.services)) {
      try {
        if (typeof service?.shutdown === 'function') {
          await service.shutdown();
          console.log(`✅ Service shutdown: ${name}`);
        }
      } catch (error) {
        console.error(`⚠️  Error shutting down service ${name}:`, error.message);
      }
    }
  }
}

module.exports = ServiceOrchestrator;
