/**
 * BusinessHub Pro - Unified API Routes
 * Aggregates all service routes and provides central API endpoints
 */

const express = require('express');

/**
 * Create unified API routes
 */
function createUnifiedRoutes(db, services, logger) {
  const router = express.Router();

  // Authentication Endpoints
  router.post('/auth/register', async (req, res, next) => {
    try {
      const { email, password, name, phone, company } = req.body;
      
      if (!email || !password || !name) {
        return res.status(400).json({ error: 'Missing required fields' });
      }

      // Call auth service if available
      if (services.auth) {
        const user = await services.auth.register({ email, password, name, phone, company });
        return res.status(201).json({ success: true, user });
      }

      res.status(400).json({ error: 'Auth service not available' });
    } catch (error) {
      next(error);
    }
  });

  router.post('/auth/login', async (req, res, next) => {
    try {
      const { email, password } = req.body;
      
      if (!email || !password) {
        return res.status(400).json({ error: 'Email and password required' });
      }

      if (services.auth) {
        const result = await services.auth.login(email, password);
        return res.json(result);
      }

      res.status(400).json({ error: 'Auth service not available' });
    } catch (error) {
      next(error);
    }
  });

  // User Endpoints
  router.get('/users/profile/:id', async (req, res, next) => {
    try {
      if (services.users) {
        const user = await services.users.getProfile(req.params.id);
        return res.json(user);
      }
      res.status(400).json({ error: 'Users service not available' });
    } catch (error) {
      next(error);
    }
  });

  router.put('/users/profile/:id', async (req, res, next) => {
    try {
      if (services.users) {
        const user = await services.users.updateProfile(req.params.id, req.body);
        return res.json(user);
      }
      res.status(400).json({ error: 'Users service not available' });
    } catch (error) {
      next(error);
    }
  });

  // CRM Endpoints
  router.get('/crm/contacts/:id', async (req, res, next) => {
    try {
      if (services.crm) {
        const contact = await services.crm.getContact(req.params.id);
        return res.json(contact);
      }
      res.status(400).json({ error: 'CRM service not available' });
    } catch (error) {
      next(error);
    }
  });

  router.post('/crm/contacts', async (req, res, next) => {
    try {
      if (services.crm) {
        const contact = await services.crm.createContact(req.body);
        return res.status(201).json(contact);
      }
      res.status(400).json({ error: 'CRM service not available' });
    } catch (error) {
      next(error);
    }
  });

  router.get('/crm/contacts', async (req, res, next) => {
    try {
      if (services.crm) {
        const contacts = await services.crm.listContacts(req.query);
        return res.json(contacts);
      }
      res.status(400).json({ error: 'CRM service not available' });
    } catch (error) {
      next(error);
    }
  });

  // Email Marketing Endpoints
  router.post('/email-marketing/campaigns', async (req, res, next) => {
    try {
      if (services['email-marketing']) {
        const campaign = await services['email-marketing'].createCampaign(req.body);
        return res.status(201).json(campaign);
      }
      res.status(400).json({ error: 'Email Marketing service not available' });
    } catch (error) {
      next(error);
    }
  });

  router.get('/email-marketing/campaigns/:id', async (req, res, next) => {
    try {
      if (services['email-marketing']) {
        const campaign = await services['email-marketing'].getCampaign(req.params.id);
        return res.json(campaign);
      }
      res.status(400).json({ error: 'Email Marketing service not available' });
    } catch (error) {
      next(error);
    }
  });

  router.get('/email-marketing/campaigns', async (req, res, next) => {
    try {
      if (services['email-marketing']) {
        const campaigns = await services['email-marketing'].listCampaigns(req.query);
        return res.json(campaigns);
      }
      res.status(400).json({ error: 'Email Marketing service not available' });
    } catch (error) {
      next(error);
    }
  });

  // Payment Gateway Endpoints
  router.post('/payments/process', async (req, res, next) => {
    try {
      if (services['payment-gateway']) {
        const payment = await services['payment-gateway'].processPayment(req.body);
        return res.json(payment);
      }
      res.status(400).json({ error: 'Payment Gateway service not available' });
    } catch (error) {
      next(error);
    }
  });

  router.get('/payments/:id', async (req, res, next) => {
    try {
      if (services['payment-gateway']) {
        const payment = await services['payment-gateway'].getPayment(req.params.id);
        return res.json(payment);
      }
      res.status(400).json({ error: 'Payment Gateway service not available' });
    } catch (error) {
      next(error);
    }
  });

  // WhatsApp Endpoints
  router.post('/whatsapp/messages', async (req, res, next) => {
    try {
      if (services.whatsapp) {
        const message = await services.whatsapp.sendMessage(req.body);
        return res.json(message);
      }
      res.status(400).json({ error: 'WhatsApp service not available' });
    } catch (error) {
      next(error);
    }
  });

  router.post('/whatsapp/campaigns', async (req, res, next) => {
    try {
      if (services.whatsapp) {
        const campaign = await services.whatsapp.createCampaign(req.body);
        return res.status(201).json(campaign);
      }
      res.status(400).json({ error: 'WhatsApp service not available' });
    } catch (error) {
      next(error);
    }
  });

  // LMS Endpoints
  router.post('/lms/courses', async (req, res, next) => {
    try {
      if (services.lms) {
        const course = await services.lms.createCourse(req.body);
        return res.status(201).json(course);
      }
      res.status(400).json({ error: 'LMS service not available' });
    } catch (error) {
      next(error);
    }
  });

  router.get('/lms/courses/:id', async (req, res, next) => {
    try {
      if (services.lms) {
        const course = await services.lms.getCourse(req.params.id);
        return res.json(course);
      }
      res.status(400).json({ error: 'LMS service not available' });
    } catch (error) {
      next(error);
    }
  });

  router.post('/lms/enroll', async (req, res, next) => {
    try {
      if (services.lms) {
        const enrollment = await services.lms.enrollStudent(req.body);
        return res.status(201).json(enrollment);
      }
      res.status(400).json({ error: 'LMS service not available' });
    } catch (error) {
      next(error);
    }
  });

  // ERP Endpoints
  router.post('/erp/orders', async (req, res, next) => {
    try {
      if (services.erp) {
        const order = await services.erp.createOrder(req.body);
        return res.status(201).json(order);
      }
      res.status(400).json({ error: 'ERP service not available' });
    } catch (error) {
      next(error);
    }
  });

  router.get('/erp/orders/:id', async (req, res, next) => {
    try {
      if (services.erp) {
        const order = await services.erp.getOrder(req.params.id);
        return res.json(order);
      }
      res.status(400).json({ error: 'ERP service not available' });
    } catch (error) {
      next(error);
    }
  });

  // Analytics Endpoints
  router.get('/analytics/dashboard', async (req, res, next) => {
    try {
      if (services.analytics) {
        const data = await services.analytics.getDashboardData(req.query);
        return res.json(data);
      }
      res.status(400).json({ error: 'Analytics service not available' });
    } catch (error) {
      next(error);
    }
  });

  router.get('/analytics/metrics/:metric', async (req, res, next) => {
    try {
      if (services.analytics) {
        const metrics = await services.analytics.getMetric(req.params.metric, req.query);
        return res.json(metrics);
      }
      res.status(400).json({ error: 'Analytics service not available' });
    } catch (error) {
      next(error);
    }
  });

  // Affiliate Endpoints
  router.post('/affiliate/register', async (req, res, next) => {
    try {
      if (services.affiliate) {
        const affiliate = await services.affiliate.registerAffiliate(req.body);
        return res.status(201).json(affiliate);
      }
      res.status(400).json({ error: 'Affiliate service not available' });
    } catch (error) {
      next(error);
    }
  });

  router.get('/affiliate/links/:id', async (req, res, next) => {
    try {
      if (services.affiliate) {
        const links = await services.affiliate.getLinks(req.params.id);
        return res.json(links);
      }
      res.status(400).json({ error: 'Affiliate service not available' });
    } catch (error) {
      next(error);
    }
  });

  // Social Media Endpoints
  router.post('/social-media/publish', async (req, res, next) => {
    try {
      if (services['social-media']) {
        const result = await services['social-media'].publishContent(req.body);
        return res.json(result);
      }
      res.status(400).json({ error: 'Social Media service not available' });
    } catch (error) {
      next(error);
    }
  });

  // System Endpoints
  router.get('/system/status', async (req, res, next) => {
    try {
      const status = {
        server: {
          uptime: process.uptime(),
          timestamp: new Date().toISOString(),
          nodeVersion: process.version,
          environment: process.env.NODE_ENV || 'development'
        },
        services: Object.keys(services).reduce((acc, key) => {
          acc[key] = { loaded: !!services[key] };
          return acc;
        }, {})
      };
      res.json(status);
    } catch (error) {
      next(error);
    }
  });

  return router;
}

module.exports = createUnifiedRoutes;
