// Affiliate/Reseller System
// BusinessHub Pro - Complete Affiliate Management & Reseller Platform

const { Pool } = require('pg');
const cron = require('node-cron');

class AffiliateService {
  constructor(databasePool) {
    this.pool = databasePool;
    this.commissionTiers = {
      starter: { percentage: 20, recurring: 5 },
      growth: { percentage: 25, recurring: 7 },
      enterprise: { percentage: 30, recurring: 10 },
      agency: { percentage: 35, recurring: 15 }
    };
    this.startPayoutEngine();
  }

  // Create Affiliate Account
  async createAffiliateAccount(userId, affiliateData) {
    try {
      const { affiliate_code, payout_method, payout_details, referral_landing_url } = affiliateData;
      
      // Generate unique affiliate code if not provided
      let finalCode = affiliate_code;
      if (!finalCode) {
        finalCode = await this.generateAffiliateCode(userId);
      }

      // Check if code is already taken
      const existingCode = await this.pool.query(`
        SELECT id FROM affiliate_accounts 
        WHERE affiliate_code = $1 AND user_id != $2
      `, [finalCode, userId]);

      if (existingCode.rows.length > 0) {
        throw new Error('Affiliate code already exists');
      }

      const result = await this.pool.query(`
        INSERT INTO affiliate_accounts 
        (user_id, affiliate_code, commission_rate, payout_method, payout_details, status, created_at)
        VALUES ($1, $2, $3, $4, $5, 'active', CURRENT_TIMESTAMP)
        RETURNING *
      `, [
        userId,
        finalCode,
        this.commissionTiers.starter.percentage,
        payout_method,
        JSON.stringify(payout_details),
        finalCode
      ]);

      // Create affiliate dashboard link
      const dashboardUrl = `${process.env.BASE_URL}/affiliate/${finalCode}`;

      return {
        ...result.rows[0],
        dashboard_url: dashboardUrl,
        referral_link: `${process.env.BASE_URL}/signup?ref=${finalCode}`
      };
    } catch (error) {
      console.error('Create affiliate account error:', error);
      throw error;
    }
  }

  // Generate Unique Affiliate Code
  async generateAffiliateCode(userId) {
    try {
      // Get user info for code generation
      const user = await this.pool.query(`
        SELECT first_name, last_name, email FROM users WHERE id = $1
      `, [userId]);

      if (user.rows.length === 0) {
        throw new Error('User not found');
      }

      const userData = user.rows[0];
      let code = '';

      // Generate code based on user info
      if (userData.first_name) {
        code = userData.first_name.toLowerCase().replace(/[^a-z0-9]/g, '');
      } else {
        code = userData.email.split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '');
      }

      // Add random number for uniqueness
      const randomNum = Math.floor(Math.random() * 1000);
      code = `${code}${randomNum}`;

      // Check uniqueness
      const exists = await this.pool.query(`
        SELECT id FROM affiliate_accounts WHERE affiliate_code = $1
      `, [code]);

      if (exists.rows.length > 0) {
        // If exists, add more randomness
        return this.generateAffiliateCode(userId);
      }

      return code;
    } catch (error) {
      console.error('Generate affiliate code error:', error);
      return 'aff' + Math.random().toString(36).substr(2, 9);
    }
  }

  // Track Referral
  async trackReferral(affiliateCode, referredUserData) {
    try {
      // Find affiliate
      const affiliate = await this.pool.query(`
        SELECT aa.*, u.first_name, u.last_name, u.email as affiliate_email
        FROM affiliate_accounts aa
        JOIN users u ON aa.user_id = u.id
        WHERE aa.affiliate_code = $1 AND aa.status = 'active'
      `, [affiliateCode]);

      if (affiliate.rows.length === 0) {
        throw new Error('Invalid affiliate code');
      }

      const affiliateData = affiliate.rows[0];

      // Check if this referral already exists
      const existingReferral = await this.pool.query(`
        SELECT id FROM affiliate_referrals 
        WHERE affiliate_id = $1 AND referred_email = $2
      `, [affiliateData.id, referredUserData.email]);

      if (existingReferral.rows.length > 0) {
        throw new Error('Referral already tracked');
      }

      // Create referral record
      const result = await this.pool.query(`
        INSERT INTO affiliate_referrals 
        (affiliate_id, referred_email, referred_name, status, commission_amount, created_at)
        VALUES ($1, $2, $3, 'pending', 0, CURRENT_TIMESTAMP)
        RETURNING *
      `, [
        affiliateData.id,
        referredUserData.email,
        `${referredUserData.first_name} ${referredUserData.last_name}`,
      ]);

      // Set referral session/cookie
      await this.setReferralSession(affiliateData.id, referredUserData);

      return {
        ...result.rows[0],
        affiliate_info: {
          name: `${affiliateData.first_name} ${affiliateData.last_name}`,
          email: affiliateData.affiliate_email,
          commission_rate: affiliateData.commission_rate
        }
      };
    } catch (error) {
      console.error('Track referral error:', error);
      throw error;
    }
  }

  // Set Referral Session
  async setReferralSession(affiliateId, referredUserData) {
    try {
      // This would set a session/cookie to track the referral
      // Implementation depends on your session management system
      console.log(`Referral session set for affiliate ${affiliateId} and user ${referredUserData.email}`);
      
      // Store in database for tracking
      await this.pool.query(`
        INSERT INTO referral_sessions 
        (affiliate_id, referred_email, session_data, created_at)
        VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
        ON CONFLICT (referred_email) DO NOTHING
      `, [
        affiliateId,
        referredUserData.email,
        JSON.stringify({
          ip_address: referredUserData.ip_address,
          user_agent: referredUserData.user_agent,
          referrer: referredUserData.referrer
        })
      ]);
    } catch (error) {
      console.error('Set referral session error:', error);
    }
  }

  // Convert Referral to Commission
  async convertReferral(userId, conversionData) {
    try {
      const { order_id, amount, currency, product_type } = conversionData;
      
      // Find referral session for this user
      const referralSession = await this.pool.query(`
        SELECT rs.*, aa.affiliate_id, aa.commission_rate, aa.user_id as affiliate_user_id
        FROM referral_sessions rs
        JOIN affiliate_accounts aa ON rs.affiliate_id = aa.id
        WHERE rs.referred_email = (SELECT email FROM users WHERE id = $1)
        ORDER BY rs.created_at DESC
        LIMIT 1
      `, [userId]);

      if (referralSession.rows.length === 0) {
        return { success: false, message: 'No referral session found' };
      }

      const sessionData = referralSession.rows[0];
      
      // Calculate commission
      const commissionAmount = (amount * sessionData.commission_rate) / 100;
      
      // Update referral record
      const result = await this.pool.query(`
        UPDATE affiliate_referrals 
        SET status = 'converted', 
            commission_amount = $1,
            converted_at = CURRENT_TIMESTAMP,
            conversion_data = $2
        WHERE id = $3
        RETURNING *
      `, [
        commissionAmount,
        JSON.stringify({
          order_id,
          amount,
          currency,
          product_type,
          conversion_date: new Date().toISOString()
        }),
        sessionData.id
      ]);

      // Create commission record
      await this.pool.query(`
        INSERT INTO affiliate_commissions 
        (affiliate_id, referral_id, order_id, amount, commission_rate, commission_amount, status, created_at)
        VALUES ($1, $2, $3, $4, $5, $6, 'pending', CURRENT_TIMESTAMP)
      `, [
        sessionData.affiliate_id,
        sessionData.id,
        order_id,
        amount,
        sessionData.commission_rate,
        commissionAmount
      ]);

      // Update affiliate total earnings
      await this.pool.query(`
        UPDATE affiliate_accounts 
        SET total_earnings = total_earnings + $1,
            total_referrals = total_referrals + 1
        WHERE id = $2
      `, [commissionAmount, sessionData.affiliate_id]);

      // Send notification to affiliate
      await this.sendReferralNotification(sessionData.affiliate_user_id, {
        type: 'conversion',
        commission_amount: commissionAmount,
        referred_user: userId,
        order_details: conversionData
      });

      return {
        success: true,
        referral: result.rows[0],
        commission_amount: commissionAmount
      };
    } catch (error) {
      console.error('Convert referral error:', error);
      throw error;
    }
  }

  // Get Affiliate Dashboard Data
  async getAffiliateDashboard(userId) {
    try {
      // Get affiliate account info
      const affiliate = await this.pool.query(`
        SELECT * FROM affiliate_accounts 
        WHERE user_id = $1 AND status = 'active'
      `, [userId]);

      if (affiliate.rows.length === 0) {
        throw new Error('No active affiliate account found');
      }

      const affiliateData = affiliate.rows[0];

      // Get referral statistics
      const referralStats = await this.pool.query(`
        SELECT 
          COUNT(*) as total_referrals,
          COUNT(CASE WHEN status = 'converted' THEN 1 END) as converted_referrals,
          COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_referrals,
          SUM(CASE WHEN status = 'converted' THEN commission_amount ELSE 0 END) as total_commissions,
          AVG(CASE WHEN status = 'converted' THEN commission_amount ELSE NULL END) as avg_commission
        FROM affiliate_referrals ar
        WHERE ar.affiliate_id = $1
      `, [affiliateData.id]);

      // Get recent referrals
      const recentReferrals = await this.pool.query(`
        SELECT * FROM affiliate_referrals 
        WHERE affiliate_id = $1 
        ORDER BY created_at DESC 
        LIMIT 10
      `, [affiliateData.id]);

      // Get commission history
      const commissionHistory = await this.pool.query(`
        SELECT ac.*, ar.referred_name, ar.referred_email
        FROM affiliate_commissions ac
        JOIN affiliate_referrals ar ON ac.referral_id = ar.id
        WHERE ac.affiliate_id = $1 
        ORDER BY ac.created_at DESC 
        LIMIT 20
      `, [affiliateData.id]);

      // Get monthly earnings trend
      const earningsTrend = await this.pool.query(`
        SELECT 
          DATE_TRUNC('month', created_at) as month,
          SUM(commission_amount) as monthly_earnings,
          COUNT(*) as conversions
        FROM affiliate_commissions 
        WHERE affiliate_id = $1 AND status = 'approved'
        GROUP BY DATE_TRUNC('month', created_at)
        ORDER BY month DESC
        LIMIT 12
      `, [affiliateData.id]);

      // Generate marketing materials
      const marketingMaterials = await this.generateMarketingMaterials(affiliateData);

      return {
        affiliate_info: affiliateData,
        referral_stats: referralStats.rows[0],
        recent_referrals: recentReferrals.rows,
        commission_history: commissionHistory.rows,
        earnings_trend: earningsTrend.rows,
        marketing_materials: marketingMaterials
      };
    } catch (error) {
      console.error('Affiliate dashboard error:', error);
      throw error;
    }
  }

  // Generate Marketing Materials
  async generateMarketingMaterials(affiliateData) {
    try {
      const baseUrl = process.env.BASE_URL;
      const affiliateCode = affiliateData.affiliate_code;
      
      return {
        referral_link: `${baseUrl}/signup?ref=${affiliateCode}`,
        banners: [
          {
            size: '728x90',
            url: `${baseUrl}/banners/${affiliateCode}_728x90.png`,
            embed_code: `<a href="${baseUrl}/signup?ref=${affiliateCode}"><img src="${baseUrl}/banners/${affiliateCode}_728x90.png" alt="BusinessHub Pro"></a>`
          },
          {
            size: '300x250',
            url: `${baseUrl}/banners/${affiliateCode}_300x250.png`,
            embed_code: `<a href="${baseUrl}/signup?ref=${affiliateCode}"><img src="${baseUrl}/banners/${affiliateCode}_300x250.png" alt="BusinessHub Pro"></a>`
          },
          {
            size: '160x600',
            url: `${baseUrl}/banners/${affiliateCode}_160x600.png`,
            embed_code: `<a href="${baseUrl}/signup?ref=${affiliateCode}"><img src="${baseUrl}/banners/${affiliateCode}_160x600.png" alt="BusinessHub Pro"></a>`
          }
        ],
        email_templates: [
          {
            subject: 'Start Your Business with BusinessHub Pro',
            body: `I've been using BusinessHub Pro and it's transformed my business! Start with my referral link: ${baseUrl}/signup?ref=${affiliateCode}`
          },
          {
            subject: 'Build Your Website Easily',
            body: `Looking for an all-in-one business solution? Try BusinessHub Pro with my special offer: ${baseUrl}/signup?ref=${affiliateCode}`
          }
        ],
        social_media_posts: [
          {
            platform: 'Twitter',
            content: `Just discovered BusinessHub Pro - the ultimate all-in-one business platform! 🚀 Check it out: ${baseUrl}/signup?ref=${affiliateCode} #Business #SaaS`
          },
          {
            platform: 'LinkedIn',
            content: `I recommend BusinessHub Pro for anyone looking to streamline their business operations. Complete solution for website building, CRM, email marketing, and more. ${baseUrl}/signup?ref=${affiliateCode}`
          },
          {
            platform: 'Facebook',
            content: `BusinessHub Pro has been a game-changer for my business! Website builder, CRM, email marketing, all in one platform. Try it with my referral: ${baseUrl}/signup?ref=${affiliateCode}`
          }
        ]
      };
    } catch (error) {
      console.error('Generate marketing materials error:', error);
      throw error;
    }
  }

  // Process Payouts
  async processPayouts() {
    try {
      // Get pending commissions for payout
      const pendingCommissions = await this.pool.query(`
        SELECT ac.*, aa.user_id, aa.payout_method, aa.payout_details
        FROM affiliate_commissions ac
        JOIN affiliate_accounts aa ON ac.affiliate_id = aa.id
        WHERE ac.status = 'pending' 
        AND ac.created_at <= CURRENT_DATE - INTERVAL '7 days' -- 7-day holding period
        AND aa.status = 'active'
      `);

      // Group commissions by affiliate
      const commissionsByAffiliate = {};
      for (const commission of pendingCommissions.rows) {
        if (!commissionsByAffiliate[commission.affiliate_id]) {
          commissionsByAffiliate[commission.affiliate_id] = {
            affiliate_id: commission.affiliate_id,
            user_id: commission.user_id,
            payout_method: commission.payout_method,
            payout_details: JSON.parse(commission.payout_details),
            total_amount: 0,
            commission_ids: []
          };
        }
        commissionsByAffiliate[commission.affiliate_id].total_amount += commission.commission_amount;
        commissionsByAffiliate[commission.affiliate_id].commission_ids.push(commission.id);
      }

      // Process payouts for each affiliate
      for (const [affiliateId, payoutData] of Object.entries(commissionsByAffiliate)) {
        try {
          await this.processSinglePayout(payoutData);
        } catch (error) {
          console.error(`Error processing payout for affiliate ${affiliateId}:`, error);
        }
      }
    } catch (error) {
      console.error('Process payouts error:', error);
    }
  }

  // Process Single Payout
  async processSinglePayout(payoutData) {
    try {
      const { affiliate_id, user_id, total_amount, payout_method, payout_details, commission_ids } = payoutData;

      // Check minimum payout amount
      if (total_amount < 50) { // Minimum $50 payout
        return { skipped: true, reason: 'Below minimum payout amount' };
      }

      // Create payout record
      const payoutResult = await this.pool.query(`
        INSERT INTO affiliate_payouts 
        (affiliate_id, amount, payout_method, payout_details, status, created_at)
        VALUES ($1, $2, $3, $4, 'processing', CURRENT_TIMESTAMP)
        RETURNING *
      `, [affiliate_id, total_amount, payout_method, JSON.stringify(payout_details)]);

      const payoutId = payoutResult.rows[0].id;

      // Process actual payment based on method
      let paymentResult;
      switch (payout_method) {
        case 'paypal':
          paymentResult = await this.processPayPalPayout(payout_details, total_amount);
          break;
        case 'stripe':
          paymentResult = await this.processStripePayout(payout_details, total_amount);
          break;
        case 'bank_transfer':
          paymentResult = await this.processBankTransferPayout(payout_details, total_amount);
          break;
        default:
          throw new Error('Unsupported payout method');
      }

      // Update commissions status
      await this.pool.query(`
        UPDATE affiliate_commissions 
        SET status = 'paid', payout_id = $1
        WHERE id = ANY($2)
      `, [payoutId, commission_ids]);

      // Update payout status
      if (paymentResult.success) {
        await this.pool.query(`
          UPDATE affiliate_payouts 
          SET status = 'completed', transaction_id = $1, processed_at = CURRENT_TIMESTAMP
          WHERE id = $2
        `, [paymentResult.transaction_id, payoutId]);

        // Send notification
        await this.sendPayoutNotification(user_id, {
          type: 'payout_completed',
          amount: total_amount,
          transaction_id: paymentResult.transaction_id
        });
      } else {
        await this.pool.query(`
          UPDATE affiliate_payouts 
          SET status = 'failed', error_message = $1
          WHERE id = $2
        `, [paymentResult.error, payoutId]);
      }

      return paymentResult;
    } catch (error) {
      console.error('Process single payout error:', error);
      throw error;
    }
  }

  // Process PayPal Payout
  async processPayPalPayout(payoutDetails, amount) {
    try {
      // This would integrate with PayPal Payouts API
      console.log(`Processing PayPal payout of $${amount} to ${payoutDetails.email}`);
      
      // Placeholder implementation
      return {
        success: true,
        transaction_id: 'PP_' + Date.now(),
        method: 'paypal'
      };
    } catch (error) {
      console.error('PayPal payout error:', error);
      return { success: false, error: error.message };
    }
  }

  // Process Stripe Payout
  async processStripePayout(payoutDetails, amount) {
    try {
      // This would integrate with Stripe Connect Payouts
      console.log(`Processing Stripe payout of $${amount} to ${payoutDetails.account_id}`);
      
      // Placeholder implementation
      return {
        success: true,
        transaction_id: 'STRIPE_' + Date.now(),
        method: 'stripe'
      };
    } catch (error) {
      console.error('Stripe payout error:', error);
      return { success: false, error: error.message };
    }
  }

  // Process Bank Transfer Payout
  async processBankTransferPayout(payoutDetails, amount) {
    try {
      // This would integrate with bank transfer API or manual processing
      console.log(`Processing bank transfer payout of $${amount} to account ${payoutDetails.account_number}`);
      
      // Placeholder implementation
      return {
        success: true,
        transaction_id: 'BANK_' + Date.now(),
        method: 'bank_transfer',
        note: 'Manual processing required'
      };
    } catch (error) {
      console.error('Bank transfer payout error:', error);
      return { success: false, error: error.message };
    }
  }

  // Get Affiliate Leaderboard
  async getAffiliateLeaderboard(timeRange = 'month') {
    try {
      let dateCondition = '';
      switch (timeRange) {
        case 'week':
          dateCondition = "AND ar.created_at >= CURRENT_DATE - INTERVAL '7 days'";
          break;
        case 'month':
          dateCondition = "AND ar.created_at >= CURRENT_DATE - INTERVAL '30 days'";
          break;
        case 'year':
          dateCondition = "AND ar.created_at >= CURRENT_DATE - INTERVAL '365 days'";
          break;
      }

      const result = await this.pool.query(`
        SELECT 
          aa.affiliate_code,
          u.first_name,
          u.last_name,
          COUNT(ar.id) as total_referrals,
          COUNT(CASE WHEN ar.status = 'converted' THEN 1 END) as converted_referrals,
          SUM(ar.commission_amount) as total_earnings,
          (SUM(ar.commission_amount) / NULLIF(COUNT(CASE WHEN ar.status = 'converted' THEN 1 END), 0)) as avg_conversion_value
        FROM affiliate_accounts aa
        JOIN users u ON aa.user_id = u.id
        LEFT JOIN affiliate_referrals ar ON aa.id = ar.affiliate_id ${dateCondition}
        WHERE aa.status = 'active'
        GROUP BY aa.id, aa.affiliate_code, u.first_name, u.last_name
        ORDER BY total_earnings DESC
        LIMIT 50
      `);

      return result.rows;
    } catch (error) {
      console.error('Affiliate leaderboard error:', error);
      throw error;
    }
  }

  // Create Reseller Account
  async createResellerAccount(userId, resellerData) {
    try {
      const { reseller_type, max_clients, custom_pricing, white_label_settings } = resellerData;
      
      // Check if user already has a reseller account
      const existing = await this.pool.query(`
        SELECT id FROM affiliate_accounts 
        WHERE user_id = $1 AND user_id IN (SELECT user_id FROM reseller_accounts)
      `, [userId]);

      if (existing.rows.length > 0) {
        throw new Error('User already has a reseller account');
      }

      // Create affiliate account first
      const affiliate = await this.createAffiliateAccount(userId, {
        affiliate_code: resellerData.affiliate_code,
        payout_method: resellerData.payout_method,
        payout_details: resellerData.payout_details
      });

      // Create reseller account
      const result = await this.pool.query(`
        INSERT INTO reseller_accounts 
        (user_id, affiliate_id, reseller_type, max_clients, custom_pricing, white_label_settings, status, created_at)
        VALUES ($1, $2, $3, $4, $5, $6, 'active', CURRENT_TIMESTAMP)
        RETURNING *
      `, [
        userId,
        affiliate.id,
        reseller_type,
        max_clients,
        JSON.stringify(custom_pricing || {}),
        JSON.stringify(white_label_settings || {})
      ]);

      return {
        ...result.rows[0],
        affiliate_info: affiliate
      };
    } catch (error) {
      console.error('Create reseller account error:', error);
      throw error;
    }
  }

  // Get Reseller Dashboard
  async getResellerDashboard(userId) {
    try {
      // Get reseller account info
      const reseller = await this.pool.query(`
        SELECT ra.*, aa.affiliate_code, aa.total_earnings
        FROM reseller_accounts ra
        JOIN affiliate_accounts aa ON ra.affiliate_id = aa.id
        WHERE ra.user_id = $1 AND ra.status = 'active'
      `, [userId]);

      if (reseller.rows.length === 0) {
        throw new Error('No active reseller account found');
      }

      const resellerData = reseller.rows[0];

      // Get client statistics
      const clientStats = await this.pool.query(`
        SELECT 
          COUNT(*) as total_clients,
          COUNT(CASE WHERE up.plan_type = 'growth' THEN 1 END) as growth_clients,
          COUNT(CASE WHERE up.plan_type = 'enterprise' THEN 1 END) as enterprise_clients,
          COUNT(CASE WHERE up.plan_type = 'agency' THEN 1 END) as agency_clients,
          SUM(CASE WHEN up.plan_type = 'growth' THEN up.monthly_price WHEN up.plan_type = 'enterprise' THEN up.monthly_price WHEN up.plan_type = 'agency' THEN up.monthly_price ELSE 0 END) as monthly_revenue
        FROM user_plans up
        JOIN users u ON up.user_id = u.id
        WHERE u.referred_by = (SELECT affiliate_code FROM affiliate_accounts WHERE id = $1)
      `, [resellerData.affiliate_id]);

      // Get recent client signups
      const recentClients = await this.pool.query(`
        SELECT 
          u.first_name,
          u.last_name,
          u.email,
          up.plan_type,
          up.monthly_price,
          u.created_at
        FROM users u
        LEFT JOIN user_plans up ON u.id = up.user_id
        WHERE u.referred_by = (SELECT affiliate_code FROM affiliate_accounts WHERE id = $1)
        ORDER BY u.created_at DESC
        LIMIT 10
      `, [resellerData.affiliate_id]);

      // Calculate reseller commission
      const monthlyResellerRevenue = (clientStats.rows[0].monthly_revenue || 0) * 0.3; // 30% reseller commission
      
      return {
        reseller_info: resellerData,
        client_stats: clientStats.rows[0],
        recent_clients: recentClients.rows,
        monthly_reseller_revenue: monthlyResellerRevenue
      };
    } catch (error) {
      console.error('Reseller dashboard error:', error);
      throw error;
    }
  }

  // Send Referral Notification
  async sendReferralNotification(userId, notificationData) {
    try {
      // This would integrate with your email service
      console.log(`Referral notification sent to user ${userId}:`, notificationData);
      
      // Implementation would use EmailMarketingService
      // await emailService.sendEmail(userId, {
      //   to: user.email,
      //   subject: 'New Referral Conversion!',
      //   html: this.generateReferralEmail(notificationData)
      // });
    } catch (error) {
      console.error('Send referral notification error:', error);
    }
  }

  // Send Payout Notification
  async sendPayoutNotification(userId, notificationData) {
    try {
      console.log(`Payout notification sent to user ${userId}:`, notificationData);
      
      // Implementation would use EmailMarketingService
    } catch (error) {
      console.error('Send payout notification error:', error);
    }
  }

  // Start Payout Engine
  startPayoutEngine() {
    // Process payouts daily at 9 AM
    cron.schedule('0 9 * * *', async () => {
      await this.processPayouts();
    });

    console.log('Affiliate payout engine started');
  }

  // Get Affiliate Analytics
  async getAffiliateAnalytics(userId, dateRange = '30') {
    try {
      const days = parseInt(dateRange);
      const affiliate = await this.pool.query(`
        SELECT id FROM affiliate_accounts 
        WHERE user_id = $1 AND status = 'active'
      `, [userId]);

      if (affiliate.rows.length === 0) {
        throw new Error('No active affiliate account found');
      }

      const affiliateId = affiliate.rows[0].id;

      // Get referral analytics
      const referralAnalytics = await this.pool.query(`
        SELECT 
          DATE_TRUNC('day', ar.created_at) as date,
          COUNT(*) as referrals,
          COUNT(CASE WHEN ar.status = 'converted' THEN 1 END) as conversions,
          SUM(ar.commission_amount) as commissions
        FROM affiliate_referrals ar
        WHERE ar.affiliate_id = $1 
        AND ar.created_at >= CURRENT_DATE - INTERVAL '${days} days'
        GROUP BY DATE_TRUNC('day', ar.created_at)
        ORDER BY date DESC
      `, [affiliateId]);

      // Get conversion sources
      const conversionSources = await this.pool.query(`
        SELECT 
          rs.session_data->>'referrer' as source,
          COUNT(*) as conversions,
          SUM(ar.commission_amount) as commission_total
        FROM affiliate_referrals ar
        JOIN referral_sessions rs ON ar.id = rs.id
        WHERE ar.affiliate_id = $1 
        AND ar.status = 'converted'
        AND ar.created_at >= CURRENT_DATE - INTERVAL '${days} days'
        GROUP BY rs.session_data->>'referrer'
        ORDER BY commission_total DESC
      `, [affiliateId]);

      // Get performance metrics
      const performanceMetrics = await this.pool.query(`
        SELECT 
          COUNT(*) as total_referrals,
          COUNT(CASE WHEN ar.status = 'converted' THEN 1 END) as total_conversions,
          SUM(ar.commission_amount) as total_commissions,
          AVG(ar.commission_amount) as avg_commission,
          (COUNT(CASE WHEN ar.status = 'converted' THEN 1 END) * 100.0 / COUNT(*)) as conversion_rate
        FROM affiliate_referrals ar
        WHERE ar.affiliate_id = $1 
        AND ar.created_at >= CURRENT_DATE - INTERVAL '${days} days'
      `, [affiliateId]);

      return {
        daily_referrals: referralAnalytics.rows,
        conversion_sources: conversionSources.rows,
        performance_metrics: performanceMetrics.rows[0]
      };
    } catch (error) {
      console.error('Affiliate analytics error:', error);
      throw error;
    }
  }
}

module.exports = AffiliateService;