// CRM Pipeline & Lead Management System
// BusinessHub Pro - Complete Customer Relationship Management

const { Pool } = require('pg');
const cron = require('node-cron');

class CRMService {
  constructor(databasePool) {
    this.pool = databasePool;
    this.leadScoringRules = new Map();
    this.initializeLeadScoring();
    this.startAutomationEngine();
  }

  // Initialize Lead Scoring Rules
  initializeLeadScoring() {
    this.leadScoringRules.set('email_opened', 5);
    this.leadScoringRules.set('link_clicked', 10);
    this.leadScoringRules.set('form_submitted', 20);
    this.leadScoringRules.set('website_visited', 3);
    this.leadScoringRules.set('demo_requested', 30);
    this.leadScoringRules.set('pricing_viewed', 15);
    this.leadScoringRules.set('support_contacted', 25);
  }

  // Create CRM Pipeline
  async createPipeline(userId, pipelineData) {
    try {
      const { name, description, stages, is_default } = pipelineData;
      
      // If setting as default, unset other default pipelines
      if (is_default) {
        await this.pool.query(`
          UPDATE crm_pipelines 
          SET is_default = false 
          WHERE user_id = $1
        `, [userId]);
      }

      const result = await this.pool.query(`
        INSERT INTO crm_pipelines 
        (user_id, name, description, stages, is_default)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING *
      `, [userId, name, description, JSON.stringify(stages), is_default || false]);

      return result.rows[0];
    } catch (error) {
      console.error('Pipeline creation error:', error);
      throw error;
    }
  }

  // Create Contact
  async createContact(userId, contactData) {
    try {
      const { email, first_name, last_name, phone, company, position, tags, source, custom_fields } = contactData;
      
      // Check if contact already exists
      const existing = await this.pool.query(`
        SELECT id FROM crm_contacts WHERE user_id = $1 AND email = $2
      `, [userId, email]);

      if (existing.rows.length > 0) {
        throw new Error('Contact with this email already exists');
      }

      const result = await this.pool.query(`
        INSERT INTO crm_contacts 
        (user_id, email, first_name, last_name, phone, company, position, tags, source, lead_score, status, custom_fields)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 0, 'new', $10)
        RETURNING *
      `, [userId, email, first_name, last_name, phone, company, position, tags, source, JSON.stringify(custom_fields || {})]);

      // Trigger automation for new contact
      await this.processContactAutomation('contact_created', result.rows[0], userId);

      return result.rows[0];
    } catch (error) {
      console.error('Contact creation error:', error);
      throw error;
    }
  }

  // Update Contact
  async updateContact(contactId, userId, contactData) {
    try {
      // Check ownership
      const ownership = await this.pool.query(`
        SELECT user_id FROM crm_contacts WHERE id = $1
      `, [contactId]);

      if (ownership.rows.length === 0 || ownership.rows[0].user_id !== userId) {
        throw new Error('Contact not found or access denied');
      }

      const { first_name, last_name, phone, company, position, tags, custom_fields } = contactData;
      
      const result = await this.pool.query(`
        UPDATE crm_contacts 
        SET first_name = COALESCE($1, first_name),
            last_name = COALESCE($2, last_name),
            phone = COALESCE($3, phone),
            company = COALESCE($4, company),
            position = COALESCE($5, position),
            tags = COALESCE($6, tags),
            custom_fields = COALESCE($7, custom_fields),
            updated_at = CURRENT_TIMESTAMP
        WHERE id = $8 AND user_id = $9
        RETURNING *
      `, [first_name, last_name, phone, company, position, tags, JSON.stringify(custom_fields || {}), contactId, userId]);

      return result.rows[0];
    } catch (error) {
      console.error('Contact update error:', error);
      throw error;
    }
  }

  // Create Deal
  async createDeal(userId, dealData) {
    try {
      const { pipeline_id, contact_id, title, description, value, currency, stage, probability, expected_closing_date } = dealData;
      
      // Verify pipeline ownership
      const pipeline = await this.pool.query(`
        SELECT user_id FROM crm_pipelines WHERE id = $1
      `, [pipeline_id]);

      if (pipeline.rows.length === 0 || pipeline.rows[0].user_id !== userId) {
        throw new Error('Pipeline not found or access denied');
      }

      const result = await this.pool.query(`
        INSERT INTO crm_deals 
        (pipeline_id, contact_id, user_id, title, description, value, currency, stage, probability, expected_closing_date, status)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'open')
        RETURNING *
      `, [pipeline_id, contact_id, userId, title, description, value, currency || 'USD', stage, probability || 0, expected_closing_date]);

      // Update contact status
      await this.pool.query(`
        UPDATE crm_contacts 
        SET status = 'qualified', last_activity = CURRENT_TIMESTAMP
        WHERE id = $1
      `, [contact_id]);

      return result.rows[0];
    } catch (error) {
      console.error('Deal creation error:', error);
      throw error;
    }
  }

  // Update Deal
  async updateDeal(dealId, userId, dealData) {
    try {
      // Check ownership
      const ownership = await this.pool.query(`
        SELECT cd.user_id FROM crm_deals cd
        JOIN crm_pipelines cp ON cd.pipeline_id = cp.id
        WHERE cd.id = $1
      `, [dealId]);

      if (ownership.rows.length === 0 || ownership.rows[0].user_id !== userId) {
        throw new Error('Deal not found or access denied');
      }

      const { title, description, value, currency, stage, probability, expected_closing_date, status } = dealData;
      
      const result = await this.pool.query(`
        UPDATE crm_deals 
        SET title = COALESCE($1, title),
            description = COALESCE($2, description),
            value = COALESCE($3, value),
            currency = COALESCE($4, currency),
            stage = COALESCE($5, stage),
            probability = COALESCE($6, probability),
            expected_closing_date = COALESCE($7, expected_closing_date),
            status = COALESCE($8, status),
            updated_at = CURRENT_TIMESTAMP
        WHERE id = $9
        RETURNING *
      `, [title, description, value, currency, stage, probability, expected_closing_date, status, dealId]);

      // If deal is won or lost, update contact
      if (status === 'won' || status === 'lost') {
        const deal = result.rows[0];
        await this.pool.query(`
          UPDATE crm_contacts 
          SET status = $1, last_activity = CURRENT_TIMESTAMP
          WHERE id = $2
        `, [status === 'won' ? 'converted' : 'lost', deal.contact_id]);
      }

      return result.rows[0];
    } catch (error) {
      console.error('Deal update error:', error);
      throw error;
    }
  }

  // Get Pipeline with Deals
  async getPipeline(pipelineId, userId) {
    try {
      // Get pipeline details
      const pipeline = await this.pool.query(`
        SELECT * FROM crm_pipelines 
        WHERE id = $1 AND user_id = $2
      `, [pipelineId, userId]);

      if (pipeline.rows.length === 0) {
        throw new Error('Pipeline not found');
      }

      // Get deals in pipeline
      const deals = await this.pool.query(`
        SELECT cd.*, cc.first_name, cc.last_name, cc.email, cc.company
        FROM crm_deals cd
        JOIN crm_contacts cc ON cd.contact_id = cc.id
        WHERE cd.pipeline_id = $1
        ORDER BY cd.created_at DESC
      `, [pipelineId]);

      // Group deals by stage
      const stages = JSON.parse(pipeline.rows[0].stages);
      const dealsByStage = {};

      stages.forEach(stage => {
        dealsByStage[stage] = [];
      });

      deals.rows.forEach(deal => {
        if (dealsByStage[deal.stage]) {
          dealsByStage[deal.stage].push(deal);
        }
      });

      return {
        ...pipeline.rows[0],
        stages: stages,
        deals: dealsByStage
      };
    } catch (error) {
      console.error('Get pipeline error:', error);
      throw error;
    }
  }

  // Get All Pipelines
  async getPipelines(userId) {
    try {
      const result = await this.pool.query(`
        SELECT cp.*, 
               COUNT(cd.id) as deal_count,
               SUM(CASE WHEN cd.status = 'won' THEN cd.value ELSE 0 END) as total_value
        FROM crm_pipelines cp
        LEFT JOIN crm_deals cd ON cp.id = cd.pipeline_id
        WHERE cp.user_id = $1
        GROUP BY cp.id
        ORDER BY cp.is_default DESC, cp.created_at DESC
      `, [userId]);

      return result.rows;
    } catch (error) {
      console.error('Get pipelines error:', error);
      throw error;
    }
  }

  // Get Contacts with Filters
  async getContacts(userId, filters = {}) {
    try {
      let whereClause = 'WHERE cc.user_id = $1';
      let queryParams = [userId];
      let paramIndex = 2;

      // Apply filters
      if (filters.search) {
        whereClause += ` AND (cc.first_name ILIKE $${paramIndex} OR cc.last_name ILIKE $${paramIndex} OR cc.email ILIKE $${paramIndex} OR cc.company ILIKE $${paramIndex})`;
        queryParams.push(`%${filters.search}%`);
        paramIndex++;
      }

      if (filters.status) {
        whereClause += ` AND cc.status = $${paramIndex}`;
        queryParams.push(filters.status);
        paramIndex++;
      }

      if (filters.tags && filters.tags.length > 0) {
        whereClause += ` AND cc.tags && $${paramIndex}`;
        queryParams.push(filters.tags);
        paramIndex++;
      }

      if (filters.lead_score_min) {
        whereClause += ` AND cc.lead_score >= $${paramIndex}`;
        queryParams.push(filters.lead_score_min);
        paramIndex++;
      }

      if (filters.lead_score_max) {
        whereClause += ` AND cc.lead_score <= $${paramIndex}`;
        queryParams.push(filters.lead_score_max);
        paramIndex++;
      }

      // Add pagination
      const page = filters.page || 1;
      const limit = filters.limit || 20;
      const offset = (page - 1) * limit;

      const result = await this.pool.query(`
        SELECT cc.*, 
               COUNT(cd.id) as deal_count,
               MAX(cd.created_at) as last_deal_date
        FROM crm_contacts cc
        LEFT JOIN crm_deals cd ON cc.id = cd.contact_id
        ${whereClause}
        GROUP BY cc.id
        ORDER BY cc.last_activity DESC NULLS LAST, cc.created_at DESC
        LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
      `, [...queryParams, limit, offset]);

      // Get total count
      const countResult = await this.pool.query(`
        SELECT COUNT(DISTINCT cc.id) as total
        FROM crm_contacts cc
        LEFT JOIN crm_deals cd ON cc.id = cd.contact_id
        ${whereClause}
      `, queryParams);

      return {
        contacts: result.rows,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: parseInt(countResult.rows[0].total),
          totalPages: Math.ceil(countResult.rows[0].total / limit)
        }
      };
    } catch (error) {
      console.error('Get contacts error:', error);
      throw error;
    }
  }

  // Update Lead Score
  async updateLeadScore(contactId, action, userId) {
    try {
      // Get scoring rule
      const scorePoints = this.leadScoringRules.get(action) || 0;
      
      if (scorePoints === 0) {
        return; // No scoring rule for this action
      }

      // Update contact lead score
      const result = await this.pool.query(`
        UPDATE crm_contacts 
        SET lead_score = lead_score + $1,
            last_activity = CURRENT_TIMESTAMP
        WHERE id = $2 AND user_id = $3
        RETURNING lead_score
      `, [scorePoints, contactId, userId]);

      const newScore = result.rows[0].lead_score;

      // Check if contact should be moved to qualified status
      if (newScore >= 50) {
        await this.pool.query(`
          UPDATE crm_contacts 
          SET status = 'qualified'
          WHERE id = $1 AND user_id = $2 AND status != 'qualified'
        `, [contactId, userId]);
      }

      // Log scoring activity
      await this.logActivity(contactId, userId, 'lead_score_updated', {
        action: action,
        points_added: scorePoints,
        new_score: newScore
      });

      return newScore;
    } catch (error) {
      console.error('Lead score update error:', error);
      throw error;
    }
  }

  // Track Contact Activity
  async trackActivity(contactId, userId, activityData) {
    try {
      const { activity_type, description, metadata } = activityData;
      
      // Log activity
      await this.logActivity(contactId, userId, activity_type, {
        description: description,
        metadata: metadata || {}
      });

      // Update lead score based on activity
      await this.updateLeadScore(contactId, activity_type, userId);

      // Update last activity
      await this.pool.query(`
        UPDATE crm_contacts 
        SET last_activity = CURRENT_TIMESTAMP
        WHERE id = $1 AND user_id = $2
      `, [contactId, userId]);

      // Process automation
      await this.processContactAutomation(activity_type, { id: contactId }, userId);

      return { success: true };
    } catch (error) {
      console.error('Activity tracking error:', error);
      throw error;
    }
  }

  // Log Activity
  async logActivity(contactId, userId, activityType, data) {
    try {
      await this.pool.query(`
        INSERT INTO crm_activities 
        (contact_id, user_id, activity_type, description, metadata, created_at)
        VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP)
      `, [contactId, userId, activityType, data.description, JSON.stringify(data.metadata || {})]);
    } catch (error) {
      console.error('Activity logging error:', error);
    }
  }

  // Get Contact Activities
  async getContactActivities(contactId, userId, limit = 50) {
    try {
      // Verify ownership
      const ownership = await this.pool.query(`
        SELECT user_id FROM crm_contacts WHERE id = $1
      `, [contactId]);

      if (ownership.rows.length === 0 || ownership.rows[0].user_id !== userId) {
        throw new Error('Contact not found or access denied');
      }

      const result = await this.pool.query(`
        SELECT * FROM crm_activities 
        WHERE contact_id = $1 AND user_id = $2
        ORDER BY created_at DESC
        LIMIT $3
      `, [contactId, userId, limit]);

      return result.rows;
    } catch (error) {
      console.error('Get activities error:', error);
      throw error;
    }
  }

  // Get CRM Analytics
  async getCRMAnalytics(userId, dateRange = '30') {
    try {
      const days = parseInt(dateRange);
      
      // Contact statistics
      const contactStats = await this.pool.query(`
        SELECT 
          COUNT(*) as total_contacts,
          COUNT(CASE WHEN status = 'new' THEN 1 END) as new_contacts,
          COUNT(CASE WHEN status = 'contacted' THEN 1 END) as contacted_contacts,
          COUNT(CASE WHEN status = 'qualified' THEN 1 END) as qualified_contacts,
          COUNT(CASE WHEN status = 'converted' THEN 1 END) as converted_contacts,
          COUNT(CASE WHEN status = 'lost' THEN 1 END) as lost_contacts,
          AVG(lead_score) as average_lead_score
        FROM crm_contacts 
        WHERE user_id = $1 AND created_at >= CURRENT_DATE - INTERVAL '${days} days'
      `, [userId]);

      // Deal statistics
      const dealStats = await this.pool.query(`
        SELECT 
          COUNT(*) as total_deals,
          COUNT(CASE WHEN status = 'open' THEN 1 END) as open_deals,
          COUNT(CASE WHEN status = 'won' THEN 1 END) as won_deals,
          COUNT(CASE WHEN status = 'lost' THEN 1 END) as lost_deals,
          SUM(CASE WHEN status = 'won' THEN value ELSE 0 END) as total_revenue,
          AVG(CASE WHEN status = 'open' THEN probability ELSE 0 END) as average_probability
        FROM crm_deals cd
        JOIN crm_pipelines cp ON cd.pipeline_id = cp.id
        WHERE cp.user_id = $1 AND cd.created_at >= CURRENT_DATE - INTERVAL '${days} days'
      `, [userId]);

      // Conversion funnel
      const funnelStats = await this.pool.query(`
        SELECT 
          COUNT(*) as stage_count,
          stage
        FROM crm_contacts cc
        WHERE cc.user_id = $1 AND cc.created_at >= CURRENT_DATE - INTERVAL '${days} days'
        GROUP BY cc.status
        ORDER BY 
          CASE cc.status 
            WHEN 'new' THEN 1
            WHEN 'contacted' THEN 2
            WHEN 'qualified' THEN 3
            WHEN 'converted' THEN 4
            WHEN 'lost' THEN 5
          END
      `, [userId]);

      // Top sources
      const sourceStats = await this.pool.query(`
        SELECT 
          source,
          COUNT(*) as contact_count,
          COUNT(CASE WHEN status = 'converted' THEN 1 END) as converted_count
        FROM crm_contacts 
        WHERE user_id = $1 AND created_at >= CURRENT_DATE - INTERVAL '${days} days'
        GROUP BY source
        ORDER BY contact_count DESC
        LIMIT 10
      `, [userId]);

      return {
        contact_stats: contactStats.rows[0],
        deal_stats: dealStats.rows[0],
        funnel_stats: funnelStats.rows,
        source_stats: sourceStats.rows
      };
    } catch (error) {
      console.error('CRM analytics error:', error);
      throw error;
    }
  }

  // Import Contacts
  async importContacts(userId, contactsData) {
    try {
      const results = {
        imported: 0,
        skipped: 0,
        errors: []
      };

      for (const contactData of contactsData) {
        try {
          // Check if contact already exists
          const existing = await this.pool.query(`
            SELECT id FROM crm_contacts WHERE user_id = $1 AND email = $2
          `, [userId, contactData.email]);

          if (existing.rows.length > 0) {
            results.skipped++;
            continue;
          }

          // Create contact
          await this.createContact(userId, {
            email: contactData.email,
            first_name: contactData.first_name || '',
            last_name: contactData.last_name || '',
            phone: contactData.phone || '',
            company: contactData.company || '',
            position: contactData.position || '',
            tags: contactData.tags || [],
            source: 'import',
            custom_fields: contactData.custom_fields || {}
          });

          results.imported++;
        } catch (error) {
          results.errors.push({
            email: contactData.email,
            error: error.message
          });
        }
      }

      return results;
    } catch (error) {
      console.error('Contact import error:', error);
      throw error;
    }
  }

  // Export Contacts
  async exportContacts(userId, format = 'csv', filters = {}) {
    try {
      // Get contacts with filters
      const contacts = await this.getContacts(userId, filters);
      
      if (format === 'csv') {
        return this.generateCSV(contacts.contacts);
      } else if (format === 'json') {
        return JSON.stringify(contacts.contacts, null, 2);
      } else {
        throw new Error('Unsupported export format');
      }
    } catch (error) {
      console.error('Contact export error:', error);
      throw error;
    }
  }

  // Generate CSV
  generateCSV(contacts) {
    const headers = ['Email', 'First Name', 'Last Name', 'Phone', 'Company', 'Position', 'Status', 'Lead Score', 'Source', 'Created At'];
    const rows = contacts.map(contact => [
      contact.email,
      contact.first_name,
      contact.last_name,
      contact.phone,
      contact.company,
      contact.position,
      contact.status,
      contact.lead_score,
      contact.source,
      contact.created_at
    ]);

    return [headers, ...rows].map(row => row.join(',')).join('\n');
  }

  // Process Contact Automation
  async processContactAutomation(trigger, contactData, userId) {
    try {
      // This would integrate with your automation system
      // For now, just logging the trigger
      console.log(`Processing automation trigger: ${trigger} for contact: ${contactData.id}`);
      
      // Implementation would check for automation rules and execute them
      // Examples: send welcome email, assign to sales rep, create follow-up task, etc.
    } catch (error) {
      console.error('Contact automation error:', error);
    }
  }

  // Start Automation Engine
  startAutomationEngine() {
    // Check for lead scoring updates every hour
    cron.schedule('0 * * * *', async () => {
      await this.processLeadScoringUpdates();
    });

    // Check for stale leads daily
    cron.schedule('0 9 * * *', async () => {
      await this.processStaleLeads();
    });

    console.log('CRM automation engine started');
  }

  // Process Lead Scoring Updates
  async processLeadScoringUpdates() {
    try {
      // This would process any pending lead scoring updates
      console.log('Processing lead scoring updates');
    } catch (error) {
      console.error('Lead scoring updates error:', error);
    }
  }

  // Process Stale Leads
  async processStaleLeads() {
    try {
      // Find contacts that haven't been active in 30 days
      const staleLeads = await this.pool.query(`
        SELECT * FROM crm_contacts 
        WHERE last_activity < CURRENT_DATE - INTERVAL '30 days' 
        AND status IN ('new', 'contacted', 'qualified')
      `);

      // Process each stale lead (e.g., send re-engagement email)
      for (const lead of staleLeads.rows) {
        await this.processStaleLead(lead);
      }
    } catch (error) {
      console.error('Stale leads processing error:', error);
    }
  }

  // Process Stale Lead
  async processStaleLead(lead) {
    try {
      // This would implement re-engagement strategies
      console.log(`Processing stale lead: ${lead.email}`);
      
      // Examples: send re-engagement email, create follow-up task, update status, etc.
    } catch (error) {
      console.error('Stale lead processing error:', error);
    }
  }

  // Get Deal Forecast
  async getDealForecast(userId, months = 3) {
    try {
      const result = await this.pool.query(`
        SELECT 
          cd.title,
          cd.value,
          cd.currency,
          cd.probability,
          cd.expected_closing_date,
          cd.stage,
          cc.first_name,
          cc.last_name,
          cc.company,
          cp.name as pipeline_name
        FROM crm_deals cd
        JOIN crm_contacts cc ON cd.contact_id = cc.id
        JOIN crm_pipelines cp ON cd.pipeline_id = cp.id
        WHERE cd.user_id = $1 
        AND cd.status = 'open'
        AND cd.expected_closing_date <= CURRENT_DATE + INTERVAL '${months} months'
        ORDER BY cd.expected_closing_date ASC
      `, [userId]);

      // Calculate weighted forecast
      const totalValue = result.rows.reduce((sum, deal) => {
        return sum + (deal.value * (deal.probability / 100));
      }, 0);

      return {
        deals: result.rows,
        total_weighted_value: totalValue,
        total_unweighted_value: result.rows.reduce((sum, deal) => sum + deal.value, 0)
      };
    } catch (error) {
      console.error('Deal forecast error:', error);
      throw error;
    }
  }

  // Merge Contacts
  async mergeContacts(userId, primaryContactId, secondaryContactId) {
    try {
      // Verify ownership of both contacts
      const ownership = await this.pool.query(`
        SELECT id, user_id FROM crm_contacts 
        WHERE id IN ($1, $2) AND user_id = $3
      `, [primaryContactId, secondaryContactId, userId]);

      if (ownership.rows.length !== 2) {
        throw new Error('One or both contacts not found or access denied');
      }

      // Update all references from secondary to primary
      await this.pool.query(`
        UPDATE crm_deals SET contact_id = $1 WHERE contact_id = $2
      `, [primaryContactId, secondaryContactId]);

      await this.pool.query(`
        UPDATE crm_activities SET contact_id = $1 WHERE contact_id = $2
      `, [primaryContactId, secondaryContactId]);

      // Merge contact data (keep most recent)
      const primary = await this.pool.query(`
        SELECT * FROM crm_contacts WHERE id = $1
      `, [primaryContactId]);

      const secondary = await this.pool.query(`
        SELECT * FROM crm_contacts WHERE id = $1
      `, [secondaryContactId]);

      const mergedData = this.mergeContactData(primary.rows[0], secondary.rows[0]);

      await this.pool.query(`
        UPDATE crm_contacts 
        SET first_name = $1, last_name = $2, phone = COALESCE($3, phone), 
            company = COALESCE($4, company), position = COALESCE($5, position),
            tags = $6, custom_fields = $7, updated_at = CURRENT_TIMESTAMP
        WHERE id = $8
      `, [
        mergedData.first_name,
        mergedData.last_name,
        mergedData.phone,
        mergedData.company,
        mergedData.position,
        mergedData.tags,
        JSON.stringify(mergedData.custom_fields),
        primaryContactId
      ]);

      // Delete secondary contact
      await this.pool.query(`
        DELETE FROM crm_contacts WHERE id = $1
      `, [secondaryContactId]);

      return { success: true, merged_contact_id: primaryContactId };
    } catch (error) {
      console.error('Contact merge error:', error);
      throw error;
    }
  }

  // Merge Contact Data
  mergeContactData(primary, secondary) {
    return {
      first_name: primary.first_name || secondary.first_name,
      last_name: primary.last_name || secondary.last_name,
      phone: primary.phone || secondary.phone,
      company: primary.company || secondary.company,
      position: primary.position || secondary.position,
      tags: [...new Set([...(primary.tags || []), ...(secondary.tags || [])])],
      custom_fields: { ...primary.custom_fields, ...secondary.custom_fields }
    };
  }
}

module.exports = CRMService;