// Email Marketing & Automation System
// BusinessHub Pro - Complete Email Marketing Solution

const nodemailer = require('nodemailer');
const cron = require('node-cron');
const { Pool } = require('pg');

class EmailMarketingService {
  constructor(databasePool) {
    this.pool = databasePool;
    this.transporters = new Map();
    this.initializeTransporters();
    this.startAutomationEngine();
  }

  // Initialize Email Transporters
  async initializeTransporters() {
    try {
      // Get all user email configurations
      const result = await this.pool.query(`
        SELECT DISTINCT ON (user_id) user_id, config 
        FROM email_integrations 
        WHERE is_active = true
      `);

      for (const config of result.rows) {
        const transporter = nodemailer.createTransporter(config.config);
        this.transporters.set(config.user_id, transporter);
      }

      console.log(`Initialized ${result.rows.length} email transporters`);
    } catch (error) {
      console.error('Error initializing email transporters:', error);
    }
  }

  // Send Single Email
  async sendEmail(userId, options) {
    try {
      const transporter = this.transporters.get(userId);
      if (!transporter) {
        throw new Error('No email transporter configured for user');
      }

      const mailOptions = {
        from: options.from || process.env.DEFAULT_FROM_EMAIL,
        to: options.to,
        subject: options.subject,
        html: options.html,
        text: options.text,
        attachments: options.attachments,
        headers: options.headers
      };

      const result = await transporter.sendMail(mailOptions);
      
      // Log the email
      await this.logEmail(userId, {
        ...options,
        message_id: result.messageId,
        status: 'sent',
        sent_at: new Date()
      });

      return {
        success: true,
        message_id: result.messageId,
        response: result.response
      };
    } catch (error) {
      console.error('Email send error:', error);
      
      // Log the failed email
      await this.logEmail(userId, {
        ...options,
        status: 'failed',
        error: error.message,
        failed_at: new Date()
      });

      throw error;
    }
  }

  // Send Campaign
  async sendCampaign(campaignId) {
    try {
      // Get campaign details
      const campaign = await this.pool.query(`
        SELECT ec.*, ue.email, ue.from_name
        FROM email_campaigns ec
        JOIN users u ON ec.user_id = u.id
        LEFT JOIN user_settings ue ON u.id = ue.user_id AND ue.setting_key = 'email_from'
        WHERE ec.id = $1
      `, [campaignId]);

      if (campaign.rows.length === 0) {
        throw new Error('Campaign not found');
      }

      const campaignData = campaign.rows[0];
      
      // Get list subscribers
      const subscribers = await this.pool.query(`
        SELECT es.email, es.first_name, es.last_name
        FROM email_subscribers es
        WHERE es.list_id = $1 AND es.status = 'active'
      `, [campaignData.list_id]);

      const totalRecipients = subscribers.rows.length;
      
      // Update campaign status
      await this.pool.query(`
        UPDATE email_campaigns 
        SET status = 'sending', sent_at = CURRENT_TIMESTAMP, total_recipients = $1
        WHERE id = $2
      `, [totalRecipients, campaignId]);

      let sentCount = 0;
      let failedCount = 0;

      // Send emails in batches
      const batchSize = 50;
      for (let i = 0; i < subscribers.rows.length; i += batchSize) {
        const batch = subscribers.rows.slice(i, i + batchSize);
        
        for (const subscriber of batch) {
          try {
            // Personalize content
            const personalizedContent = this.personalizeContent(
              campaignData.content,
              subscriber
            );

            await this.sendEmail(campaignData.user_id, {
              to: subscriber.email,
              subject: this.personalizeSubject(campaignData.subject_line, subscriber),
              html: personalizedContent.html,
              text: personalizedContent.text,
              from: `"${campaignData.from_name || 'BusinessHub Pro'}" <${campaignData.from_email}>`,
              headers: {
                'X-Campaign-ID': campaignId,
                'X-Subscriber-ID': subscriber.email
              }
            });

            sentCount++;
          } catch (error) {
            console.error(`Failed to send to ${subscriber.email}:`, error);
            failedCount++;
          }

          // Small delay to prevent rate limiting
          await new Promise(resolve => setTimeout(resolve, 100));
        }

        // Update progress
        await this.pool.query(`
          UPDATE email_campaigns 
          SET sent_count = $1, opened_count = $2, clicked_count = $3
          WHERE id = $4
        `, [sentCount, 0, 0, campaignId]);
      }

      // Update final status
      const finalStatus = failedCount === 0 ? 'sent' : 'partial';
      await this.pool.query(`
        UPDATE email_campaigns 
        SET status = $1, sent_count = $2
        WHERE id = $3
      `, [finalStatus, sentCount, campaignId]);

      return {
        success: true,
        total_recipients: totalRecipients,
        sent_count: sentCount,
        failed_count: failedCount
      };
    } catch (error) {
      console.error('Campaign send error:', error);
      throw error;
    }
  }

  // Create Automation
  async createAutomation(userId, automationData) {
    try {
      const { name, trigger_type, trigger_config, actions } = automationData;
      
      const result = await this.pool.query(`
        INSERT INTO email_automations 
        (user_id, name, trigger_type, trigger_config, actions, is_active)
        VALUES ($1, $2, $3, $4, $5, true)
        RETURNING *
      `, [userId, name, trigger_type, trigger_config, JSON.stringify(actions)]);

      return result.rows[0];
    } catch (error) {
      console.error('Automation creation error:', error);
      throw error;
    }
  }

  // Process Automation Triggers
  async processTrigger(triggerType, triggerData) {
    try {
      // Get automations for this trigger type
      const automations = await this.pool.query(`
        SELECT * FROM email_automations 
        WHERE trigger_type = $1 AND is_active = true
      `, [triggerType]);

      for (const automation of automations.rows) {
        if (this.evaluateTrigger(automation.trigger_config, triggerData)) {
          await this.executeAutomationActions(automation, triggerData);
        }
      }
    } catch (error) {
      console.error('Trigger processing error:', error);
    }
  }

  // Evaluate Trigger Conditions
  evaluateTrigger(triggerConfig, triggerData) {
    switch (triggerConfig.event) {
      case 'signup':
        return triggerData.type === 'user_signup';
      case 'purchase':
        return triggerData.type === 'purchase' && 
               (!triggerConfig.min_amount || triggerData.amount >= triggerConfig.min_amount);
      case 'date':
        return this.evaluateDateTrigger(triggerConfig, triggerData);
      case 'custom':
        return this.evaluateCustomTrigger(triggerConfig, triggerData);
      default:
        return false;
    }
  }

  // Execute Automation Actions
  async executeAutomationActions(automation, triggerData) {
    try {
      for (const action of automation.actions) {
        await this.executeAction(action, triggerData, automation.user_id);
      }
    } catch (error) {
      console.error('Action execution error:', error);
    }
  }

  // Execute Individual Action
  async executeAction(action, triggerData, userId) {
    switch (action.type) {
      case 'send_email':
        await this.executeSendEmailAction(action, triggerData, userId);
        break;
      case 'add_to_list':
        await this.executeAddToListAction(action, triggerData, userId);
        break;
      case 'remove_from_list':
        await this.executeRemoveFromListAction(action, triggerData, userId);
        break;
      case 'update_tag':
        await this.executeUpdateTagAction(action, triggerData, userId);
        break;
      case 'wait':
        await this.executeWaitAction(action);
        break;
      case 'webhook':
        await this.executeWebhookAction(action, triggerData);
        break;
      default:
        console.warn(`Unknown action type: ${action.type}`);
    }
  }

  // Send Email Action
  async executeSendEmailAction(action, triggerData, userId) {
    try {
      const template = await this.pool.query(`
        SELECT * FROM email_templates WHERE id = $1 AND user_id = $2
      `, [action.template_id, userId]);

      if (template.rows.length === 0) {
        throw new Error('Email template not found');
      }

      const templateData = template.rows[0];
      const personalizedContent = this.personalizeContent(
        { html: templateData.html_content, text: templateData.text_content },
        triggerData.contact
      );

      await this.sendEmail(userId, {
        to: triggerData.contact.email,
        subject: this.personalizeSubject(templateData.subject, triggerData.contact),
        html: personalizedContent.html,
        text: personalizedContent.text
      });
    } catch (error) {
      console.error('Send email action error:', error);
    }
  }

  // Add to List Action
  async executeAddToListAction(action, triggerData, userId) {
    try {
      await this.pool.query(`
        INSERT INTO email_subscribers (list_id, email, first_name, last_name, subscribed_at)
        VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)
        ON CONFLICT (list_id, email) DO UPDATE SET
          status = 'active', subscribed_at = CURRENT_TIMESTAMP
      `, [
        action.list_id,
        triggerData.contact.email,
        triggerData.contact.first_name,
        triggerData.contact.last_name
      ]);
    } catch (error) {
      console.error('Add to list action error:', error);
    }
  }

  // Remove from List Action
  async executeRemoveFromListAction(action, triggerData, userId) {
    try {
      await this.pool.query(`
        DELETE FROM email_subscribers 
        WHERE list_id = $1 AND email = $2
      `, [action.list_id, triggerData.contact.email]);
    } catch (error) {
      console.error('Remove from list action error:', error);
    }
  }

  // Update Tag Action
  async executeUpdateTagAction(action, triggerData, userId) {
    try {
      if (action.operation === 'add') {
        await this.pool.query(`
          UPDATE crm_contacts 
          SET tags = array_append(tags, $1)
          WHERE user_id = $2 AND email = $3
        `, [action.tag, userId, triggerData.contact.email]);
      } else if (action.operation === 'remove') {
        await this.pool.query(`
          UPDATE crm_contacts 
          SET tags = array_remove(tags, $1)
          WHERE user_id = $2 AND email = $3
        `, [action.tag, userId, triggerData.contact.email]);
      }
    } catch (error) {
      console.error('Update tag action error:', error);
    }
  }

  // Wait Action
  async executeWaitAction(action) {
    return new Promise(resolve => {
      setTimeout(resolve, action.delay_minutes * 60 * 1000);
    });
  }

  // Webhook Action
  async executeWebhookAction(action, triggerData) {
    try {
      const axios = require('axios');
      
      await axios.post(action.url, {
        trigger_data: triggerData,
        timestamp: new Date().toISOString()
      }, {
        headers: action.headers || {},
        timeout: 10000
      });
    } catch (error) {
      console.error('Webhook action error:', error);
    }
  }

  // Personalize Email Content
  personalizeContent(content, contact) {
    if (!contact) {
      return content;
    }

    const replacements = {
      '[[first_name]]': contact.first_name || 'there',
      '[[last_name]]': contact.last_name || '',
      '[[email]]': contact.email || '',
      '[[full_name]]': `${contact.first_name || ''} ${contact.last_name || ''}`.trim() || 'there',
      '[[company]]': contact.company || '',
      '[[position]]': contact.position || ''
    };

    let personalized = { html: content.html, text: content.text };
    
    for (const [placeholder, value] of Object.entries(replacements)) {
      if (personalized.html) {
        personalized.html = personalized.html.replace(new RegExp(placeholder, 'g'), value);
      }
      if (personalized.text) {
        personalized.text = personalized.text.replace(new RegExp(placeholder, 'g'), value);
      }
    }

    return personalized;
  }

  // Personalize Subject Line
  personalizeSubject(subject, contact) {
    if (!contact) {
      return subject;
    }

    const replacements = {
      '[[first_name]]': contact.first_name || 'there',
      '[[last_name]]': contact.last_name || '',
      '[[email]]': contact.email || '',
      '[[full_name]]': `${contact.first_name || ''} ${contact.last_name || ''}`.trim() || 'there',
      '[[company]]': contact.company || '',
      '[[position]]': contact.position || ''
    };

    let personalized = subject;
    
    for (const [placeholder, value] of Object.entries(replacements)) {
      personalized = personalized.replace(new RegExp(placeholder, 'g'), value);
    }

    return personalized;
  }

  // Log Email Activity
  async logEmail(userId, emailData) {
    try {
      await this.pool.query(`
        INSERT INTO email_logs 
        (user_id, to, subject, message_id, status, error, sent_at, failed_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      `, [
        userId,
        emailData.to,
        emailData.subject,
        emailData.message_id,
        emailData.status,
        emailData.error,
        emailData.sent_at,
        emailData.failed_at
      ]);
    } catch (error) {
      console.error('Email logging error:', error);
    }
  }

  // Track Email Open
  async trackEmailOpen(messageId, userId) {
    try {
      await this.pool.query(`
        INSERT INTO email_opens (message_id, user_id, opened_at, ip_address, user_agent)
        VALUES ($1, $2, CURRENT_TIMESTAMP, $3, $4)
        ON CONFLICT (message_id) DO NOTHING
      `, [messageId, userId, '192.168.1.1', 'Email Client']);

      // Update campaign open count
      await this.pool.query(`
        UPDATE email_campaigns 
        SET opened_count = opened_count + 1
        WHERE id = (
          SELECT ec.id FROM email_campaigns ec
          JOIN email_logs el ON ec.user_id = el.user_id
          WHERE el.message_id = $1
        )
      `, [messageId]);
    } catch (error) {
      console.error('Email open tracking error:', error);
    }
  }

  // Track Email Click
  async trackEmailClick(messageId, url, userId) {
    try {
      await this.pool.query(`
        INSERT INTO email_clicks (message_id, url, user_id, clicked_at, ip_address, user_agent)
        VALUES ($1, $2, CURRENT_TIMESTAMP, $3, $4, $5)
      `, [messageId, url, userId, '192.168.1.1', 'Email Client']);

      // Update campaign click count
      await this.pool.query(`
        UPDATE email_campaigns 
        SET clicked_count = clicked_count + 1
        WHERE id = (
          SELECT ec.id FROM email_campaigns ec
          JOIN email_logs el ON ec.user_id = el.user_id
          WHERE el.message_id = $1
        )
      `, [messageId]);
    } catch (error) {
      console.error('Email click tracking error:', error);
    }
  }

  // Get Email Analytics
  async getEmailAnalytics(userId, campaignId = null, dateRange = '30') {
    try {
      let whereClause = 'WHERE el.user_id = $1';
      let queryParams = [userId];
      
      if (campaignId) {
        whereClause += ` AND el.campaign_id = $${queryParams.length + 1}`;
        queryParams.push(campaignId);
      }

      // Add date filter
      const days = parseInt(dateRange);
      if (days > 0) {
        whereClause += ` AND el.created_at >= CURRENT_DATE - INTERVAL '${days} days'`;
      }

      const analytics = await this.pool.query(`
        SELECT 
          COUNT(*) as total_sent,
          COUNT(CASE WHEN el.status = 'sent' THEN 1 END) as successfully_sent,
          COUNT(CASE WHEN el.status = 'failed' THEN 1 END) as failed,
          COUNT(DISTINCT CASE WHEN eo.message_id IS NOT NULL THEN eo.message_id END) as unique_opens,
          COUNT(DISTINCT CASE WHEN ec.message_id IS NOT NULL THEN ec.message_id END) as unique_clicks,
          ROUND(
            COUNT(DISTINCT CASE WHEN eo.message_id IS NOT NULL THEN eo.message_id END) * 100.0 / 
            NULLIF(COUNT(CASE WHEN el.status = 'sent' THEN 1 END), 0), 2
          ) as open_rate,
          ROUND(
            COUNT(DISTINCT CASE WHEN ec.message_id IS NOT NULL THEN ec.message_id END) * 100.0 / 
            NULLIF(COUNT(DISTINCT CASE WHEN eo.message_id IS NOT NULL THEN eo.message_id END), 0), 2
          ) as click_rate
        FROM email_logs el
        LEFT JOIN email_opens eo ON el.message_id = eo.message_id
        LEFT JOIN email_clicks ec ON el.message_id = ec.message_id
        ${whereClause}
      `, queryParams);

      return analytics.rows[0];
    } catch (error) {
      console.error('Email analytics error:', error);
      throw error;
    }
  }

  // Schedule Campaign
  async scheduleCampaign(campaignId, scheduledAt) {
    try {
      await this.pool.query(`
        UPDATE email_campaigns 
        SET status = 'scheduled', scheduled_at = $1
        WHERE id = $2
      `, [scheduledAt, campaignId]);

      // Schedule with cron (this would be integrated with a job scheduler)
      const jobName = `campaign_${campaignId}`;
      cron.schedule(new Date(scheduledAt), async () => {
        await this.sendCampaign(campaignId);
      }, {
        scheduled: true,
        name: jobName
      });

      return { success: true, scheduled_at: scheduledAt };
    } catch (error) {
      console.error('Campaign scheduling error:', error);
      throw error;
    }
  }

  // Start Automation Engine
  startAutomationEngine() {
    // Check for date-based triggers every hour
    cron.schedule('0 * * * *', async () => {
      await this.processDateTriggers();
    });

    // Check for automations every 5 minutes
    cron.schedule('*/5 * * * *', async () => {
      await this.processPendingActions();
    });

    console.log('Email automation engine started');
  }

  // Process Date-based Triggers
  async processDateTriggers() {
    try {
      const automations = await this.pool.query(`
        SELECT * FROM email_automations 
        WHERE trigger_type = 'date' AND is_active = true
      `);

      for (const automation of automations.rows) {
        if (this.shouldExecuteDateTrigger(automation.trigger_config)) {
          await this.executeAutomationActions(automation, {
            type: 'date_trigger',
            date: new Date()
          });
        }
      }
    } catch (error) {
      console.error('Date trigger processing error:', error);
    }
  }

  // Process Pending Actions
  async processPendingActions() {
    // This would check for any pending actions that need to be executed
    // Implementation depends on your queuing system
  }

  // Should Execute Date Trigger
  shouldExecuteDateTrigger(triggerConfig) {
    const now = new Date();
    const triggerDate = new Date(triggerConfig.date);
    
    switch (triggerConfig.recurring) {
      case 'daily':
        return now.toDateString() === triggerDate.toDateString();
      case 'weekly':
        return now.getDay() === triggerDate.getDay();
      case 'monthly':
        return now.getDate() === triggerDate.getDate();
      case 'yearly':
        return now.getMonth() === triggerDate.getMonth() && 
               now.getDate() === triggerDate.getDate();
      default:
        return false;
    }
  }
}

module.exports = EmailMarketingService;