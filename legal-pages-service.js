// Legal Pages Generator Service
// BusinessHub Pro - Complete Legal Documents Generator (T&C, Privacy Policy, Refund Policy)

const { Pool } = require('pg');

class LegalPagesService {
  constructor(databasePool) {
    this.pool = databasePool;
    this.legalTemplates = new Map();
    this.initializeTemplates();
  }

  // Initialize Legal Templates
  initializeTemplates() {
    // Terms & Conditions Template
    this.legalTemplates.set('terms', {
      title: 'Terms & Conditions',
      sections: [
        'introduction',
        'services',
        'user_responsibilities',
        'payment_terms',
        'cancellation_policy',
        'intellectual_property',
        'limitation_of_liability',
        'dispute_resolution',
        'governing_law',
        'changes_to_terms'
      ]
    });

    // Privacy Policy Template
    this.legalTemplates.set('privacy', {
      title: 'Privacy Policy',
      sections: [
        'introduction',
        'information_collection',
        'use_of_information',
        'data_sharing',
        'data_security',
        'user_rights',
        'cookies',
        'third_party_services',
        'data_retention',
        'international_transfers',
        'policy_changes'
      ]
    });

    // Refund Policy Template
    this.legalTemplates.set('refund', {
      title: 'Refund Policy',
      sections: [
        'introduction',
        'refund_eligibility',
        'refund_process',
        'refund_amount',
        'non_refundable_items',
        'processing_time',
        'method_of_refund',
        'exceptions',
        'contact_information'
      ]
    });
  }

  // Generate Legal Page
  async generateLegalPage(userId, pageType, customizationData = {}) {
    try {
      const template = this.legalTemplates.get(pageType);
      if (!template) {
        throw new Error('Invalid page type');
      }

      // Get user/company information
      const userInfo = await this.getUserCompanyInfo(userId);
      
      // Generate content based on template
      const content = await this.generateContent(pageType, template, userInfo, customizationData);
      
      // Save generated page
      const result = await this.pool.query(`
        INSERT INTO legal_pages 
        (user_id, page_type, title, content, company_name, company_address, company_email, is_active, created_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, true, CURRENT_TIMESTAMP)
        RETURNING *
      `, [
        userId,
        pageType,
        template.title,
        content,
        userInfo.company_name,
        userInfo.company_address,
        userInfo.company_email
      ]);

      return result.rows[0];
    } catch (error) {
      console.error('Legal page generation error:', error);
      throw error;
    }
  }

  // Generate Content Based on Template
  async generateContent(pageType, template, userInfo, customization) {
    try {
      let content = '';
      
      // Add company header
      content += this.generateHeader(userInfo);

      switch (pageType) {
        case 'terms':
          content += this.generateTermsContent(template, userInfo, customization);
          break;
        case 'privacy':
          content += this.generatePrivacyContent(template, userInfo, customization);
          break;
        case 'refund':
          content += this.generateRefundContent(template, userInfo, customization);
          break;
      }

      // Add footer
      content += this.generateFooter(userInfo, customization);

      return content;
    } catch (error) {
      console.error('Content generation error:', error);
      throw error;
    }
  }

  // Generate Terms & Conditions Content
  generateTermsContent(template, userInfo, customization) {
    const companyName = customization.company_name || userInfo.company_name || 'Company Name';
    const website = customization.website || userInfo.website || 'www.companywebsite.com';
    const email = customization.support_email || userInfo.company_email || 'support@company.com';
    const effectiveDate = customization.effective_date || new Date().toISOString().split('T')[0];

    return `
      <div class="legal-content">
        <h1>Terms & Conditions</h1>
        <p><strong>Last Updated:</strong> ${effectiveDate}</p>
        
        <h2>1. Introduction</h2>
        <p>These Terms and Conditions ("Terms") govern your use of the services provided by ${companyName} ("we", "us", or "our") operating the website ${website}. By accessing or using our services, you agree to be bound by these Terms.</p>
        
        <h2>2. Services</h2>
        <p>${companyName} provides website building, digital marketing, CRM, email marketing, e-commerce, and learning management system services ("Services"). Specific features and functionalities are described in our service documentation.</p>
        
        <h2>3. User Responsibilities</h2>
        <p>As a user of our Services, you agree to:</p>
        <ul>
          <li>Provide accurate and complete information when registering</li>
          <li>Maintain the security of your account credentials</li>
          <li>Use our Services in compliance with applicable laws</li>
          <li>Not engage in any activity that interferes with or disrupts our Services</li>
          <li>Not attempt to gain unauthorized access to our systems</li>
        </ul>
        
        <h2>4. Payment Terms</h2>
        <p>Our Services are offered on a subscription basis with the following payment terms:</p>
        <ul>
          <li>Payments are processed on a monthly or annual basis as selected</li>
          <li>All fees are non-refundable except as specified in our Refund Policy</li>
          <li>We reserve the right to change pricing with 30 days notice</li>
          <li>Failure to pay fees may result in service suspension</li>
        </ul>
        
        <h2>5. Cancellation Policy</h2>
        <p>You may cancel your subscription at any time:</p>
        <ul>
          <li>Cancellations take effect at the end of the current billing period</li>
          <li>No refunds for partial months of service</li>
          <li>You retain access until the end of the paid period</li>
          <li>Data may be deleted upon cancellation as per our Privacy Policy</li>
        </ul>
        
        <h2>6. Intellectual Property</h2>
        <p>All content, features, and functionality of our Services are owned by ${companyName} and protected by intellectual property laws. You retain ownership of content you create using our Services.</p>
        
        <h2>7. Limitation of Liability</h2>
        <p>To the maximum extent permitted by law, ${companyName} shall not be liable for any indirect, incidental, or consequential damages arising from your use of our Services.</p>
        
        <h2>8. Dispute Resolution</h2>
        <p>Any disputes arising from these Terms shall be resolved through binding arbitration in accordance with the rules of the American Arbitration Association.</p>
        
        <h2>9. Governing Law</h2>
        <p>These Terms shall be governed by and construed in accordance with the laws of ${customization.jurisdiction || 'your state/country'}.</p>
        
        <h2>10. Changes to Terms</h2>
        <p>We reserve the right to modify these Terms at any time. Changes will be effective upon posting to our website. Continued use of our Services constitutes acceptance of any changes.</p>
        
        <h2>11. Contact Information</h2>
        <p>Questions about these Terms can be directed to: ${email}</p>
      </div>
    `;
  }

  // Generate Privacy Policy Content
  generatePrivacyContent(template, userInfo, customization) {
    const companyName = customization.company_name || userInfo.company_name || 'Company Name';
    const website = customization.website || userInfo.website || 'www.companywebsite.com';
    const email = customization.privacy_email || userInfo.company_email || 'privacy@company.com';
    const effectiveDate = customization.effective_date || new Date().toISOString().split('T')[0];

    return `
      <div class="legal-content">
        <h1>Privacy Policy</h1>
        <p><strong>Last Updated:</strong> ${effectiveDate}</p>
        
        <h2>1. Introduction</h2>
        <p>${companyName} ("we", "us", "our") is committed to protecting your privacy. This Privacy Policy explains how we collect, use, and protect your information when you use our website ${website} and services.</p>
        
        <h2>2. Information Collection</h2>
        <p>We collect the following types of information:</p>
        <h3>Personal Information</h3>
        <ul>
          <li>Name, email address, phone number</li>
          <li>Billing information</li>
          <li>Company information</li>
          <li>Account credentials</li>
        </ul>
        
        <h3>Usage Information</h3>
        <ul>
          <li>Website activity and interactions</li>
          <li>Service usage patterns</li>
          <li>IP address and device information</li>
          <li>Cookies and similar technologies</li>
        </ul>
        
        <h2>3. Use of Information</h2>
        <p>We use your information to:</p>
        <ul>
          <li>Provide and maintain our Services</li>
          <li>Process transactions and send related information</li>
          <li>Communicate with you about your account</li>
          <li>Send marketing communications (with consent)</li>
          <li>Improve and personalize our Services</li>
          <li>Analyze usage patterns and optimize performance</li>
          <li>Prevent fraud and protect security</li>
        </ul>
        
        <h2>4. Data Sharing</h2>
        <p>We may share your information in the following circumstances:</p>
        <ul>
          <li>With service providers who assist in operating our Services</li>
          <li>With payment processors for transaction processing</li>
          <li>When required by law or to protect our rights</li>
          <li>In connection with business transfers or mergers</li>
          <li>With your explicit consent</li>
        </ul>
        
        <h2>5. Data Security</h2>
        <p>We implement appropriate technical and organizational measures to protect your information, including:</p>
        <ul>
          <li>SSL encryption for data transmission</li>
          <li>Secure data storage and processing</li>
          <li>Regular security audits and updates</li>
          <li>Access controls and authentication</li>
        </ul>
        
        <h2>6. User Rights</h2>
        <p>You have the right to:</p>
        <ul>
          <li>Access and update your personal information</li>
          <li>Request deletion of your account and data</li>
          <li>Opt-out of marketing communications</li>
          <li>Request a copy of your data</li>
          <li>Object to processing of your information</li>
        </ul>
        
        <h2>7. Cookies</h2>
        <p>We use cookies and similar technologies to:</p>
        <ul>
          <li>Remember your preferences</li>
          <li>Understand usage patterns</li>
          <li>Provide personalized content</li>
          <li>Analyze website performance</li>
        </ul>
        
        <h2>8. Third-Party Services</h2>
        <p>Our Services may integrate with third-party services, including:</p>
        <ul>
          <li>Payment processors</li>
          <li>Social media platforms</li>
          <li>Email marketing services</li>
          <li>Analytics providers</li>
        </ul>
        
        <h2>9. Data Retention</h2>
        <p>We retain your information for as long as necessary to:</p>
        <ul>
          <li>Fulfill the purposes for which it was collected</li>
          <li>Comply with legal obligations</li>
          <li>Resolve disputes and enforce our agreements</li>
        </ul>
        
        <h2>10. Policy Changes</h2>
        <p>We may update this Privacy Policy from time to time. We will notify you of any material changes by email or prominent notice on our website.</p>
        
        <h2>11. Contact Information</h2>
        <p>Privacy-related questions can be directed to: ${email}</p>
      </div>
    `;
  }

  // Generate Refund Policy Content
  generateRefundContent(template, userInfo, customization) {
    const companyName = customization.company_name || userInfo.company_name || 'Company Name';
    const website = customization.website || userInfo.website || 'www.companywebsite.com';
    const email = customization.support_email || userInfo.company_email || 'support@company.com';
    const refundWindow = customization.refund_window || '30';
    const effectiveDate = customization.effective_date || new Date().toISOString().split('T')[0];

    return `
      <div class="legal-content">
        <h1>Refund Policy</h1>
        <p><strong>Last Updated:</strong> ${effectiveDate}</p>
        
        <h2>1. Introduction</h2>
        <p>This Refund Policy governs refunds for products and services purchased from ${companyName} through our website ${website}. By making a purchase, you agree to this policy.</p>
        
        <h2>2. Refund Eligibility</h2>
        <p>You may be eligible for a refund if:</p>
        <ul>
          <li>You request a refund within ${refundWindow} days of purchase</li>
          <li>The product or service is not functioning as described</li>
          <li>The service is interrupted due to our technical issues</li>
          <li>You experience billing errors that we cannot resolve</li>
        </ul>
        
        <h2>3. Refund Process</h2>
        <p>To request a refund:</p>
        <ol>
          <li>Contact our support team at ${email}</li>
          <li>Provide your order number and reason for refund</li>
          <li>Our team will review your request within 5 business days</li>
          <li>Approved refunds will be processed within 7-10 business days</li>
        </ol>
        
        <h2>4. Refund Amount</h2>
        <p>Refund amounts vary by service type:</p>
        <ul>
          <li><strong>Monthly Subscriptions:</strong> Prorated refund for unused days in current billing cycle</li>
          <li><strong>Annual Subscriptions:</strong> Full refund within 30 days, prorated after 30 days</li>
          <li><strong>Add-on Services:</strong> Prorated refund based on remaining service period</li>
        </ul>
        
        <h2>5. Non-Refundable Items</h2>
        <p>The following are generally non-refundable:</p>
        <ul>
          <li>Setup fees or one-time charges</li>
          <li>Custom development services</li>
          <li>Third-party integrations or plugins</li>
          <li>Services already rendered (consulting, support hours)</li>
        </ul>
        
        <h2>6. Processing Time</h2>
        <p>Refund processing times vary by payment method:</p>
        <ul>
          <li>Credit/Debit Cards: 5-7 business days</li>
          <li>PayPal: 3-5 business days</li>
          <li>Bank Transfers: 7-10 business days</li>
        </ul>
        
        <h2>7. Method of Refund</h2>
        <p>Refunds will be issued using the original payment method when possible. Alternative arrangements may be made if the original payment method is no longer available.</p>
        
        <h2>8. Exceptions</h2>
        <p>We reserve the right to deny refunds in cases of:</p>
        <ul>
          <li>Fraudulent activity</li>
          <li>Violation of our Terms & Conditions</li>
          <li>Excessive or unreasonable refund requests</li>
          <li>Digital goods that have been downloaded and used</li>
        </ul>
        
        <h2>9. Contact Information</h2>
        <p>For refund requests or questions, contact us at:</p>
        <ul>
          <li>Email: ${email}</li>
          <li>Phone: ${customization.phone || 'Customer Service Phone'}</li>
          <li>Website: ${website}/contact</li>
        </ul>
      </div>
    `;
  }

  // Generate Header
  generateHeader(userInfo) {
    const logo = userInfo.company_logo || '';
    const companyName = userInfo.company_name || 'Company Name';
    const address = userInfo.company_address || 'Company Address';
    const phone = userInfo.company_phone || 'Company Phone';
    const email = userInfo.company_email || 'contact@company.com';

    return `
      <header class="legal-header">
        ${logo ? `<img src="${logo}" alt="${companyName}" class="company-logo">` : `<h1 class="company-name">${companyName}</h1>`}
        <div class="company-info">
          <p><strong>Address:</strong> ${address}</p>
          <p><strong>Phone:</strong> ${phone}</p>
          <p><strong>Email:</strong> ${email}</p>
        </div>
      </header>
    `;
  }

  // Generate Footer
  generateFooter(userInfo, customization) {
    const companyName = userInfo.company_name || 'Company Name';
    const website = customization.website || userInfo.website || 'www.companywebsite.com';
    const effectiveDate = customization.effective_date || new Date().toISOString().split('T')[0];

    return `
      <footer class="legal-footer">
        <div class="legal-signature">
          <p>This document was generated on ${effectiveDate}</p>
          <p>For ${companyName}</p>
          <p>Website: ${website}</p>
        </div>
      </footer>
    `;
  }

  // Get User Company Information
  async getUserCompanyInfo(userId) {
    try {
      const result = await this.pool.query(`
        SELECT 
          u.first_name, u.last_name, u.email,
          COALESCE(ups.company_name, '') as company_name,
          COALESCE(ups.company_address, '') as company_address,
          COALESCE(ups.company_phone, '') as company_phone,
          COALESCE(ups.company_website, '') as website,
          COALESCE(ups.company_logo, '') as company_logo
        FROM users u
        LEFT JOIN user_settings ups ON u.id = ups.user_id 
          AND ups.setting_key = 'company_info'
        WHERE u.id = $1
      `, [userId]);

      return result.rows[0] || {};
    } catch (error) {
      console.error('Get user company info error:', error);
      return {};
    }
  }

  // Update Company Information
  async updateCompanyInfo(userId, companyData) {
    try {
      const { company_name, company_address, company_phone, company_website, company_logo } = companyData;
      
      await this.pool.query(`
        INSERT INTO user_settings (user_id, setting_key, setting_value)
        VALUES ($1, 'company_info', $2)
        ON CONFLICT (user_id, setting_key) 
        DO UPDATE SET setting_value = $2, updated_at = CURRENT_TIMESTAMP
      `, [userId, JSON.stringify({
        company_name, company_address, company_phone, company_website, company_logo
      })]);

      return { success: true };
    } catch (error) {
      console.error('Update company info error:', error);
      throw error;
    }
  }

  // Get Legal Pages
  async getLegalPages(userId) {
    try {
      const result = await this.pool.query(`
        SELECT * FROM legal_pages 
        WHERE user_id = $1 
        ORDER BY created_at DESC
      `, [userId]);

      return result.rows;
    } catch (error) {
      console.error('Get legal pages error:', error);
      throw error;
    }
  }

  // Get Legal Page by ID
  async getLegalPage(pageId, userId) {
    try {
      const result = await this.pool.query(`
        SELECT * FROM legal_pages 
        WHERE id = $1 AND user_id = $2
      `, [pageId, userId]);

      if (result.rows.length === 0) {
        throw new Error('Legal page not found');
      }

      return result.rows[0];
    } catch (error) {
      console.error('Get legal page error:', error);
      throw error;
    }
  }

  // Update Legal Page
  async updateLegalPage(pageId, userId, updateData) {
    try {
      const { title, content, is_active } = updateData;
      
      const result = await this.pool.query(`
        UPDATE legal_pages 
        SET title = COALESCE($1, title),
            content = COALESCE($2, content),
            is_active = COALESCE($3, is_active),
            updated_at = CURRENT_TIMESTAMP
        WHERE id = $4 AND user_id = $5
        RETURNING *
      `, [title, content, is_active, pageId, userId]);

      return result.rows[0];
    } catch (error) {
      console.error('Update legal page error:', error);
      throw error;
    }
  }

  // Delete Legal Page
  async deleteLegalPage(pageId, userId) {
    try {
      await this.pool.query(`
        DELETE FROM legal_pages 
        WHERE id = $1 AND user_id = $2
      `, [pageId, userId]);

      return { success: true };
    } catch (error) {
      console.error('Delete legal page error:', error);
      throw error;
    }
  }

  // Get Legal Page HTML
  async getLegalPageHTML(pageId, userId) {
    try {
      const page = await this.getLegalPage(pageId, userId);
      
      // Generate complete HTML with styling
      const html = `
        <!DOCTYPE html>
        <html lang="en">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>${page.title}</title>
          <style>
            body {
              font-family: Arial, sans-serif;
              line-height: 1.6;
              max-width: 800px;
              margin: 0 auto;
              padding: 20px;
              color: #333;
            }
            .legal-header {
              border-bottom: 2px solid #007bff;
              padding-bottom: 20px;
              margin-bottom: 30px;
              text-align: center;
            }
            .company-logo {
              max-width: 200px;
              margin-bottom: 10px;
            }
            .company-name {
              color: #007bff;
              margin: 0;
            }
            .company-info {
              margin-top: 15px;
              font-size: 14px;
              color: #666;
            }
            .legal-content h1 {
              color: #007bff;
              text-align: center;
              margin-bottom: 30px;
            }
            .legal-content h2 {
              color: #333;
              border-bottom: 1px solid #eee;
              padding-bottom: 5px;
              margin-top: 30px;
            }
            .legal-content h3 {
              color: #555;
              margin-top: 25px;
            }
            .legal-content ul, .legal-content ol {
              margin: 15px 0;
            }
            .legal-content li {
              margin: 8px 0;
            }
            .legal-footer {
              border-top: 2px solid #007bff;
              padding-top: 20px;
              margin-top: 40px;
              text-align: center;
              font-size: 14px;
              color: #666;
            }
            .legal-signature {
              margin-top: 20px;
            }
            @media print {
              body { padding: 0; }
              .legal-header { page-break-after: always; }
            }
          </style>
        </head>
        <body>
          ${page.content}
        </body>
        </html>
      `;

      return html;
    } catch (error) {
      console.error('Get legal page HTML error:', error);
      throw error;
    }
  }

  // Clone Legal Page Template
  async cloneTemplate(userId, pageType, customizationData = {}) {
    try {
      const template = this.legalTemplates.get(pageType);
      if (!template) {
        throw new Error('Invalid page type');
      }

      // Create a copy of the template for the user
      const result = await this.pool.query(`
        INSERT INTO legal_pages 
        (user_id, page_type, title, content, is_template, is_active, created_at)
        VALUES ($1, $2, $3, $4, true, false, CURRENT_TIMESTAMP)
        RETURNING *
      `, [userId, pageType, template.title, null]);

      // Apply customization if provided
      if (Object.keys(customizationData).length > 0) {
        const userInfo = await this.getUserCompanyInfo(userId);
        const content = await this.generateContent(pageType, template, userInfo, customizationData);
        
        await this.pool.query(`
          UPDATE legal_pages 
          SET content = $1, is_template = false
          WHERE id = $2
        `, [content, result.rows[0].id]);
        
        return { ...result.rows[0], content };
      }

      return result.rows[0];
    } catch (error) {
      console.error('Clone template error:', error);
      throw error;
    }
  }

  // Get Legal Page Analytics
  async getLegalPageAnalytics(userId, pageId = null) {
    try {
      let whereClause = 'WHERE lp.user_id = $1';
      let params = [userId];

      if (pageId) {
        whereClause += ' AND lp.id = $2';
        params.push(pageId);
      }

      const result = await this.pool.query(`
        SELECT 
          lp.id,
          lp.title,
          lp.page_type,
          lp.is_active,
          lp.created_at,
          lp.updated_at,
          COALESCE(lpa.view_count, 0) as view_count,
          COALESCE(lpa.last_viewed, NULL) as last_viewed
        FROM legal_pages lp
        LEFT JOIN legal_page_analytics lpa ON lp.id = lpa.page_id
        ${whereClause}
        ORDER BY lp.created_at DESC
      `, params);

      return result.rows;
    } catch (error) {
      console.error('Legal page analytics error:', error);
      throw error;
    }
  }

  // Track Legal Page View
  async trackPageView(pageId, userId, viewData = {}) {
    try {
      const { ip_address, user_agent, referrer } = viewData;
      
      await this.pool.query(`
        INSERT INTO legal_page_analytics 
        (page_id, user_id, ip_address, user_agent, referrer, viewed_at)
        VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP)
        ON CONFLICT (page_id, user_id) 
        DO UPDATE SET 
          view_count = view_count + 1,
          last_viewed = CURRENT_TIMESTAMP,
          ip_address = $3,
          user_agent = $4,
          referrer = $5
      `, [pageId, userId, ip_address, user_agent, referrer]);

      return { success: true };
    } catch (error) {
      console.error('Track page view error:', error);
      throw error;
    }
  }

  // Export Legal Page
  async exportLegalPage(pageId, userId, format = 'pdf') {
    try {
      const html = await this.getLegalPageHTML(pageId, userId);
      
      if (format === 'html') {
        return { content: html, format: 'html' };
      } else if (format === 'pdf') {
        // This would integrate with a PDF generation library like Puppeteer
        // For now, returning the HTML that can be converted to PDF
        return { 
          content: html, 
          format: 'pdf',
          note: 'PDF generation requires Puppeteer or similar library'
        };
      } else if (format === 'word') {
        // This would convert HTML to Word format
        return { 
          content: html, 
          format: 'docx',
          note: 'Word conversion requires additional library'
        };
      } else {
        throw new Error('Unsupported export format');
      }
    } catch (error) {
      console.error('Export legal page error:', error);
      throw error;
    }
  }
}

module.exports = LegalPagesService;