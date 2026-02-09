const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const compression = require('compression');
const morgan = require('morgan');
const dotenv = require('dotenv');
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Database Connection with Fallback
let pool = null;
let usingPostgres = false;
let usingSQLite = false;

// Initialize SQLite immediately as default
console.log('⏳ Initializing database connection...');
try {
  const sqlite3 = require('sqlite3').verbose();
  const dataDir = path.join(__dirname, 'data');
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  
  const db = new sqlite3.Database(path.join(dataDir, 'sqlite.db'));
  usingSQLite = true;
  
  // Create a pool-like interface for SQLite that returns promises
  pool = {
    query: (sql, params, callback) => {
      // Return promise for async/await support
      return new Promise((resolve, reject) => {
        // Check if RETURNING clause is present (handle it with SELECT)
        const hasReturning = sql.includes('RETURNING');
        
        let method = 'all';
        
        if ((sql.trim().toUpperCase().startsWith('INSERT') || 
             sql.trim().toUpperCase().startsWith('UPDATE') ||
             sql.trim().toUpperCase().startsWith('DELETE')) && !hasReturning) {
          method = 'run';
        }
        
        if (method === 'run') {
          db.run(sql, params || [], function(err) {
            if (err) {
              if (callback) callback(err);
              reject(err);
            } else {
              const result = {
                rows: [],
                rowCount: this.changes,
                lastID: this.lastID
              };
              if (callback) callback(null, result);
              resolve(result);
            }
          });
        } else {
          // Handle INSERT/UPDATE/DELETE with RETURNING or SELECT queries
          db.all(sql, params || [], (err, rows) => {
            if (err) {
              if (callback) callback(err);
              reject(err);
            } else {
              const result = {
                rows: rows || [],
                rowCount: rows ? rows.length : 0
              };
              if (callback) callback(null, result);
              resolve(result);
            }
          });
        }
      });
    },
    end: () => {
      return new Promise((resolve) => {
        db.close(() => resolve());
      });
    }
  };
  
  console.log('✅ SQLite database initialized');
  
  // Try to use PostgreSQL if available
  const PostgresPool = require('pg').Pool;
  const pgPool = new PostgresPool({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT ||5432,
    database: process.env.DB_NAME || 'businesshub_pro',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'password123',
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
    ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false
  });

  // Test connection
  pgPool.query('SELECT NOW()', (err, result) => {
    if (!err) {
      usingPostgres = true;
      pool = pgPool;
      console.log('✅ PostgreSQL database connected (switched from SQLite)');
    } else {
      console.error('❌ PostgreSQL connection failed, using SQLite fallback');
      pgPool.end();
    }
  });
} catch (error) {
  console.error('⚠️  Database initialization error:', error.message);
  throw error;
}

// Middleware
app.use(helmet());
app.use(cors());
app.use(compression());
app.use(morgan('combined'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Serve static files from public folder
const publicDir = path.join(__dirname, 'public');
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}
app.use(express.static(publicDir));

// SPA fallback - serve index.html for non-API routes
app.get('*', (req, res, next) => {
  if (!req.path.startsWith('/api')) {
    res.sendFile(path.join(publicDir, 'index.html'), (err) => {
      if (err) next();
    });
  } else {
    next();
  }
});

// Rate Limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});
app.use('/api/', limiter);

// File Upload Configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = process.env.UPLOAD_PATH || 'uploads/';
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    // Sanitize filename
    const sanitized = file.originalname.replace(/[^a-zA-Z0-9.]/g, '_');
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + sanitized);
  },
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|pdf|doc|docx/;
    const extname = path.extname(file.originalname).toLowerCase();
    const mimetype = file.mimetype;
    
    if (allowedTypes.test(extname) && allowedTypes.test(mimetype)) {
      return cb(null, true);
    } else {
      cb(new Error('Only images and documents are allowed'));
    }
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|pdf|doc|docx/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb('Error: Images and Documents Only!');
    }
  }
});

// JWT Middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key', (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid token' });
    }
    req.user = user;
    next();
  });
};

// Admin Middleware
const requireAdmin = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
};

// Helper Functions
const query = async (text, params) => {
  const start = Date.now();
  try {
    const res = await pool.query(text, params);
    const duration = Date.now() - start;
    console.log('✅ Query executed:', { text, duration: duration + 'ms', rows: res.rowCount });
    return res;
  } catch (error) {
    console.error('❌ Database query error:', { text, error: error.message, code: error.code });
    throw error;
  }
};

// Health check function
const checkDatabaseHealth = async () => {
  try {
    let result;
    if (usingSQLite) {
      result = await pool.query("SELECT datetime('now') as now");
    } else {
      result = await pool.query('SELECT NOW()');
    }
    console.log('✅ Database health check passed:', result.rows[0]);
    return { status: 'healthy', timestamp: result.rows[0].now };
  } catch (error) {
    console.error('❌ Database health check failed:', error.message);
    return { status: 'unhealthy', error: error.message };
  }
};

// ================ AUTH ROUTES ================

// Register User
app.post('/api/auth/register', async (req, res) => {
  try {
    const { email, password, first_name, last_name, phone } = req.body;
    
    // Check if user exists
    const existingUser = await query('SELECT id FROM users WHERE email = $1', [email]);
    if (existingUser.rows.length > 0) {
      return res.status(400).json({ error: 'User already exists' });
    }

    // Hash password
    const saltRounds = 12;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Create user
    const insertResult = await query(
      `INSERT INTO users (email, password_hash, first_name, last_name, phone, role) 
       VALUES ($1, $2, $3, $4, $5, 'user')`,
      [email, hashedPassword, first_name, last_name, phone]
    );

    // Fetch the created user (handle both PostgreSQL RETURNING and SQLite)
    let user;
    if (insertResult.rows && insertResult.rows.length > 0) {
      // PostgreSQL with RETURNING
      user = insertResult.rows[0];
    } else {
      // SQLite - fetch the user by email
      const userResult = await query(
        'SELECT id, email, first_name, last_name, role, created_at FROM users WHERE email = $1',
        [email]
      );
      if (userResult.rows.length === 0) {
        return res.status(500).json({ error: 'Failed to create user' });
      }
      user = userResult.rows[0];
    }
    
    // Create JWT token
    const token = jwt.sign(
      { userId: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '7d' }
    );

    res.status(201).json({
      message: 'User registered successfully',
      user: {
        id: user.id,
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name,
        role: user.role,
        created_at: user.created_at
      },
      token
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Login User
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Find user
    const result = await query(
      'SELECT id, email, password_hash, first_name, last_name, role FROM users WHERE email = $1',
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = result.rows[0];

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Update last login
    await query('UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = $1', [user.id]);

    // Create JWT token
    const token = jwt.sign(
      { userId: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '7d' }
    );

    res.json({
      message: 'Login successful',
      user: {
        id: user.id,
        email: user.email,
        first_name: user.first_name,
        last_name: user.last_name,
        role: user.role
      },
      token
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ================ USER ROUTES ================

// Get User Profile
app.get('/api/users/profile', authenticateToken, async (req, res) => {
  try {
    const result = await query(
      `SELECT id, email, first_name, last_name, phone, avatar_url, role, status, 
              email_verified, phone_verified, last_login, created_at 
       FROM users WHERE id = $1`,
      [req.user.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ user: result.rows[0] });
  } catch (error) {
    console.error('Profile fetch error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update User Profile
app.put('/api/users/profile', authenticateToken, upload.single('avatar'), async (req, res) => {
  try {
    const { first_name, last_name, phone } = req.body;
    const avatar_url = req.file ? `/uploads/${req.file.filename}` : null;

    const result = await query(
      `UPDATE users 
       SET first_name = COALESCE($1, first_name),
           last_name = COALESCE($2, last_name),
           phone = COALESCE($3, phone),
           avatar_url = COALESCE($4, avatar_url),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $5
       RETURNING id, email, first_name, last_name, phone, avatar_url`,
      [first_name, last_name, phone, avatar_url, req.user.userId]
    );

    res.json({
      message: 'Profile updated successfully',
      user: result.rows[0]
    });
  } catch (error) {
    console.error('Profile update error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ================ WEBSITE ROUTES ================

// Get User Websites
app.get('/api/websites', authenticateToken, async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = 'WHERE w.user_id = $1';
    const params = [req.user.userId];

    if (status) {
      whereClause += ` AND w.status = $${params.length + 1}`;
      params.push(status);
    }

    const result = await query(
      `SELECT w.* 
       FROM websites w 
       ${whereClause} 
       ORDER BY w.created_at DESC 
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset]
    );

    const countResult = await query(
      `SELECT COUNT(*) as count FROM websites w ${whereClause}`,
      params
    );

    res.json({
      websites: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: parseInt(countResult.rows[0].count),
        totalPages: Math.ceil(parseInt(countResult.rows[0].count) / limit)
      }
    });
  } catch (error) {
    console.error('Websites fetch error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create Website
app.post('/api/websites', authenticateToken, async (req, res) => {
  try {
    const { name, domain, template_id } = req.body;

    // Generate unique subdomain
    const subdomain = name.toLowerCase().replace(/\s+/g, '-') + '-' + Date.now();

    const result = await query(
      `INSERT INTO websites (user_id, name, domain, subdomain, template_id, status) 
       VALUES ($1, $2, $3, $4, $5, 'draft') 
       RETURNING *`,
      [req.user.userId, name, domain, subdomain, template_id]
    );

    res.status(201).json({
      message: 'Website created successfully',
      website: result.rows[0]
    });
  } catch (error) {
    console.error('Website creation error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update Website
app.put('/api/websites/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, domain, meta_title, meta_description, custom_css, custom_js } = req.body;

    // Check ownership
    const ownershipCheck = await query(
      'SELECT user_id FROM websites WHERE id = $1',
      [id]
    );

    if (ownershipCheck.rows.length === 0 || ownershipCheck.rows[0].user_id !== req.user.userId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const result = await query(
      `UPDATE websites 
       SET name = COALESCE($1, name),
           domain = COALESCE($2, domain),
           meta_title = COALESCE($3, meta_title),
           meta_description = COALESCE($4, meta_description),
           custom_css = COALESCE($5, custom_css),
           custom_js = COALESCE($6, custom_js),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $7 AND user_id = $8
       RETURNING *`,
      [name, domain, meta_title, meta_description, custom_css, custom_js, id, req.user.userId]
    );

    res.json({
      message: 'Website updated successfully',
      website: result.rows[0]
    });
  } catch (error) {
    console.error('Website update error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ================ TEMPLATES ROUTES ================

// Get Website Templates
app.get('/api/templates', async (req, res) => {
  try {
    const { category, plan_required, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = 'WHERE 1=1';
    const params = [];

    if (category) {
      whereClause += ` AND category = $${params.length + 1}`;
      params.push(category);
    }

    if (plan_required) {
      whereClause += ` AND plan_required = $${params.length + 1}`;
      params.push(plan_required);
    }

    const result = await query(
      `SELECT * FROM website_templates 
       ${whereClause} 
       ORDER BY usage_count DESC, created_at DESC 
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset]
    );

    const countResult = await query(
      `SELECT COUNT(*) FROM website_templates ${whereClause}`,
      params
    );

    res.json({
      templates: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: parseInt(countResult.rows[0].count),
        totalPages: Math.ceil(countResult.rows[0].count / limit)
      }
    });
  } catch (error) {
    console.error('Templates fetch error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ================ CRM ROUTES ================

// Get CRM Contacts
app.get('/api/crm/contacts', authenticateToken, async (req, res) => {
  try {
    const { page = 1, limit = 20, search, status, tags } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = 'WHERE user_id = $1';
    const params = [req.user.userId];

    if (search) {
      whereClause += ` AND (first_name LIKE $${params.length + 1} OR last_name LIKE $${params.length + 1} OR email LIKE $${params.length + 1} OR company LIKE $${params.length + 1})`;
      params.push(`%${search}%`);
    }

    if (status) {
      whereClause += ` AND status = $${params.length + 1}`;
      params.push(status);
    }

    const result = await query(
      `SELECT * FROM crm_contacts 
       ${whereClause} 
       ORDER BY created_at DESC 
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset]
    );

    const countResult = await query(
      `SELECT COUNT(*) as count FROM crm_contacts ${whereClause}`,
      params
    );

    res.json({
      success: true,
      contacts: result.rows,
      count: parseInt(countResult.rows[0].count),
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: parseInt(countResult.rows[0].count),
        totalPages: Math.ceil(parseInt(countResult.rows[0].count) / limit)
      }
    });
  } catch (error) {
    console.error('CRM contacts fetch error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create CRM Contact
app.post('/api/crm/contacts', authenticateToken, async (req, res) => {
  try {
    const { email, first_name, last_name, phone, company, source, status, notes } = req.body;

    // Validate required fields
    if (!email || !first_name) {
      return res.status(400).json({ error: 'Email and first name are required' });
    }

    const result = await query(
      `INSERT INTO crm_contacts 
       (user_id, email, first_name, last_name, phone, company, source, status, notes) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [req.user.userId, email, first_name, last_name || null, phone || null, company || null, source || null, status || 'lead', notes || null]
    );

    // Fetch created contact
    const contactResult = await query(
      'SELECT * FROM crm_contacts WHERE email = $1 AND user_id = $2 ORDER BY created_at DESC LIMIT 1',
      [email, req.user.userId]
    );

    res.status(201).json({
      message: 'Contact created successfully',
      contact: contactResult.rows[0]
    });
  } catch (error) {
    console.error('CRM contact creation error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get CRM Stats
app.get('/api/crm/stats', authenticateToken, async (req, res) => {
  try {
    const statsResult = await query(
      `SELECT 
        COUNT(*) as totalContacts,
        SUM(CASE WHEN status = 'lead' THEN 1 ELSE 0 END) as leads,
        SUM(CASE WHEN status = 'contacted' THEN 1 ELSE 0 END) as contacted,
        SUM(CASE WHEN status = 'prospect' THEN 1 ELSE 0 END) as prospects,
        SUM(CASE WHEN status = 'customer' THEN 1 ELSE 0 END) as customers
       FROM crm_contacts 
       WHERE user_id = $1`,
      [req.user.userId]
    );

    const stats = statsResult.rows[0] || {
      totalContacts: 0,
      leads: 0,
      contacted: 0,
      prospects: 0,
      customers: 0
    };

    res.json(stats);
  } catch (error) {
    console.error('CRM stats fetch error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ================ ANALYTICS ROUTES ================

// Get Analytics Data
app.get('/api/analytics/dashboard', authenticateToken, async (req, res) => {
  try {
    const { period = '30' } = req.query; // days

    // Get website visits
    const visitsResult = await query(
      `SELECT date(created_at) as date, COUNT(*) as visits
       FROM analytics_events 
       WHERE user_id = $1 AND event_type = 'page_view' 
       AND created_at >= datetime('now', '-${period} days')
       GROUP BY date(created_at)
       ORDER BY date`,
      [req.user.userId]
    );

    // Get conversions
    const conversionsResult = await query(
      `SELECT date(created_at) as date, COUNT(*) as conversions
       FROM analytics_events 
       WHERE user_id = $1 AND event_type = 'conversion' 
       AND created_at >= datetime('now', '-${period} days')
       GROUP BY date(created_at)
       ORDER BY date`,
      [req.user.userId]
    );

    // Get summary stats
    const summaryResult = await query(
      `SELECT 
        COUNT(DISTINCT CASE WHEN event_type = 'page_view' THEN session_id END) as unique_visitors,
        COUNT(CASE WHEN event_type = 'page_view' THEN 1 END) as total_page_views,
        COUNT(CASE WHEN event_type = 'conversion' THEN 1 END) as total_conversions,
        COUNT(CASE WHEN event_type = 'form_submission' THEN 1 END) as total_leads
       FROM analytics_events 
       WHERE user_id = $1 AND created_at >= datetime('now', '-${period} days')`,
      [req.user.userId]
    );

    res.json({
      visits: visitsResult.rows,
      conversions: conversionsResult.rows,
      summary: summaryResult.rows[0] || {
        unique_visitors: 0,
        total_page_views: 0,
        total_conversions: 0,
        total_leads: 0
      }
    });
  } catch (error) {
    console.error('Analytics fetch error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Track Analytics Event
app.post('/api/analytics/track', async (req, res) => {
  try {
    const { event_type, event_data, session_id, user_id } = req.body;
    const ip_address = req.ip;
    const user_agent = req.get('User-Agent');
    const referrer = req.get('Referer');

    await query(
      `INSERT INTO analytics_events 
       (user_id, event_type, event_data, session_id, ip_address, user_agent, referrer) 
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [user_id, event_type, event_data, session_id, ip_address, user_agent, referrer]
    );

    res.json({ message: 'Event tracked successfully' });
  } catch (error) {
    console.error('Analytics tracking error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ================ ADMIN ROUTES ================

// Get All Users (Admin Only)
app.get('/api/admin/users', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { page = 1, limit = 20, search, role, status } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = 'WHERE 1=1';
    const params = [];

    if (search) {
      whereClause += ` AND (first_name ILIKE $${params.length + 1} OR last_name ILIKE $${params.length + 1} OR email ILIKE $${params.length + 1})`;
      params.push(`%${search}%`);
    }

    if (role) {
      whereClause += ` AND role = $${params.length + 1}`;
      params.push(role);
    }

    if (status) {
      whereClause += ` AND status = $${params.length + 1}`;
      params.push(status);
    }

    const result = await query(
      `SELECT id, email, first_name, last_name, phone, role, status, email_verified, last_login, created_at 
       FROM users 
       ${whereClause} 
       ORDER BY created_at DESC 
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset]
    );

    const countResult = await query(
      `SELECT COUNT(*) FROM users ${whereClause}`,
      params
    );

    res.json({
      users: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: parseInt(countResult.rows[0].count),
        totalPages: Math.ceil(countResult.rows[0].count / limit)
      }
    });
  } catch (error) {
    console.error('Admin users fetch error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get System Stats (Admin Only)
app.get('/api/admin/stats', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const stats = await query(
      `SELECT 
        (SELECT COUNT(*) FROM users) as total_users,
        (SELECT COUNT(*) FROM users WHERE role = 'user') as active_users,
        (SELECT COUNT(*) FROM websites) as total_websites,
        (SELECT COUNT(*) FROM websites WHERE status = 'published') as published_websites,
        (SELECT COUNT(*) FROM crm_contacts) as total_contacts,
        (SELECT COUNT(*) FROM email_campaigns WHERE status = 'sent') as sent_campaigns,
        (SELECT COUNT(*) FROM orders) as total_orders,
        (SELECT COUNT(*) FROM lms_courses) as total_courses`
    );

    res.json({ stats: stats.rows[0] });
  } catch (error) {
    console.error('Admin stats fetch error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ================ CONTROL PANEL ROUTES ================

// Dashboard Stats
app.get('/api/dashboard/stats', authenticateToken, async (req, res) => {
  try {
    const clientCount = await query('SELECT COUNT(*) as count FROM crm_contacts WHERE user_id = $1', [req.user.userId]);
    const salesCount = await query('SELECT COUNT(*) as count FROM orders WHERE user_id = $1', [req.user.userId]);
    const salesTotal = await query('SELECT SUM(amount) as total FROM orders WHERE user_id = $1', [req.user.userId]);
    const plansCount = await query('SELECT COUNT(*) as count FROM subscription_plans WHERE user_id = $1', [req.user.userId]);
    
    res.json({
      totalClients: clientCount.rows[0]?.count || 0,
      totalSales: parseFloat(salesTotal.rows[0]?.total || 0),
      activePlans: plansCount.rows[0]?.count || 0,
      socialIntegrations: 0
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get Recent Activity
app.get('/api/activity/recent', authenticateToken, async (req, res) => {
  try {
    const activities = await query(
      `SELECT 
        'Client added' as title,
        CONCAT(first_name, ' ', last_name) as description,
        created_at as date
       FROM crm_contacts WHERE user_id = $1
       UNION ALL
       SELECT 
        'Sale recorded' as title,
        CONCAT('Order #', id) as description,
        created_at as date
       FROM orders WHERE user_id = $1
       ORDER BY date DESC LIMIT 10`,
      [req.user.userId]
    );
    
    res.json({ activities: activities.rows || [] });
  } catch (error) {
    console.error('Recent activity error:', error);
    res.json({ activities: [] });
  }
});

// ================ CLIENTS MANAGEMENT ================

// Get All Clients
app.get('/api/clients', authenticateToken, async (req, res) => {
  try {
    const clients = await query(
      `SELECT id, first_name as name, email, phone, 
        COALESCE((SELECT plan_name FROM subscription_plans LIMIT 1), 'Basic') as plan,
        'active' as status, created_at as joinDate 
       FROM crm_contacts WHERE user_id = $1
       ORDER BY created_at DESC`,
      [req.user.userId]
    );
    
    res.json({ clients: clients.rows || [] });
  } catch (error) {
    console.error('Get clients error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get Single Client
app.get('/api/clients/:id', authenticateToken, async (req, res) => {
  try {
    const client = await query(
      `SELECT id, first_name as name, email, phone, created_at as joinDate 
       FROM crm_contacts WHERE id = $1 AND user_id = $2`,
      [req.params.id, req.user.userId]
    );
    
    if (client.rows.length === 0) {
      return res.status(404).json({ error: 'Client not found' });
    }
    
    res.json({ client: client.rows[0] });
  } catch (error) {
    console.error('Get client error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Add New Client
app.post('/api/clients', authenticateToken, async (req, res) => {
  try {
    const { name, email, phone, plan } = req.body;
    
    if (!name || !email || !phone) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    
    const result = await query(
      `INSERT INTO crm_contacts (user_id, first_name, email, phone, status, created_at)
       VALUES ($1, $2, $3, $4, 'active', NOW())
       RETURNING id, first_name, email, phone`,
      [req.user.userId, name, email, phone]
    );
    
    res.status(201).json({ client: result.rows[0] });
  } catch (error) {
    console.error('Add client error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete Client
app.delete('/api/clients/:id', authenticateToken, async (req, res) => {
  try {
    const result = await query(
      'DELETE FROM crm_contacts WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user.userId]
    );
    
    res.json({ message: 'Client deleted successfully' });
  } catch (error) {
    console.error('Delete client error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ================ SALES RECORDS ================

// Get All Sales
app.get('/api/sales', authenticateToken, async (req, res) => {
  try {
    const sales = await query(
      `SELECT 
        o.id, o.id as clientName, o.amount, 
        COALESCE((SELECT plan_name FROM subscription_plans LIMIT 1), 'Standard') as plan,
        o.created_at as date, o.status
       FROM orders o WHERE o.user_id = $1
       ORDER BY o.created_at DESC`,
      [req.user.userId]
    );
    
    res.json({ sales: sales.rows || [] });
  } catch (error) {
    console.error('Get sales error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Add Sale Record
app.post('/api/sales', authenticateToken, async (req, res) => {
  try {
    const { clientId, amount, plan, status } = req.body;
    
    if (!clientId || !amount || !plan) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    
    const result = await query(
      `INSERT INTO orders (user_id, customer_id, amount, status, created_at)
       VALUES ($1, $2, $3, $4, NOW())
       RETURNING id, amount`,
      [req.user.userId, clientId, amount, status || 'completed']
    );
    
    res.status(201).json({ sale: result.rows[0] });
  } catch (error) {
    console.error('Add sale error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete Sale
app.delete('/api/sales/:id', authenticateToken, async (req, res) => {
  try {
    await query(
      'DELETE FROM orders WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user.userId]
    );
    
    res.json({ message: 'Sale record deleted successfully' });
  } catch (error) {
    console.error('Delete sale error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ================ PRICING & PLANS ================

// Get All Plans
app.get('/api/plans', authenticateToken, async (req, res) => {
  try {
    const plans = await query(
      `SELECT id, plan_name as name, price, billing_cycle as billingCycle, 
        COALESCE(plan_description, '') as features
       FROM subscription_plans WHERE user_id = $1
       ORDER BY price ASC`,
      [req.user.userId]
    );
    
    res.json({ plans: plans.rows || [] });
  } catch (error) {
    console.error('Get plans error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create New Plan
app.post('/api/plans', authenticateToken, async (req, res) => {
  try {
    const { name, price, features, billingCycle } = req.body;
    
    if (!name || price === undefined || !billingCycle) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    
    const result = await query(
      `INSERT INTO subscription_plans (user_id, plan_name, price, plan_description, billing_cycle, created_at)
       VALUES ($1, $2, $3, $4, $5, NOW())
       RETURNING id, plan_name, price, billing_cycle`,
      [req.user.userId, name, price, features || '', billingCycle]
    );
    
    res.status(201).json({ plan: result.rows[0] });
  } catch (error) {
    console.error('Create plan error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete Plan
app.delete('/api/plans/:id', authenticateToken, async (req, res) => {
  try {
    await query(
      'DELETE FROM subscription_plans WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user.userId]
    );
    
    res.json({ message: 'Plan deleted successfully' });
  } catch (error) {
    console.error('Delete plan error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ================ SOCIAL MEDIA INTEGRATION ================

// Get Social Media Integrations
app.get('/api/social/integrations', authenticateToken, async (req, res) => {
  try {
    const integrations = await query(
      `SELECT id, integration_type as platform, integration_account as account, 
        CASE WHEN status = 'connected' THEN 'connected' ELSE 'disconnected' END as status
       FROM user_integrations WHERE user_id = $1 AND integration_type IN ('facebook', 'instagram', 'twitter', 'linkedin', 'youtube', 'tiktok')
       ORDER BY created_at DESC`,
      [req.user.userId]
    );
    
    res.json({ integrations: integrations.rows || [] });
  } catch (error) {
    console.error('Get integrations error:', error);
    res.json({ integrations: [] });
  }
});

// Connect Social Media
app.post('/api/social/connect', authenticateToken, async (req, res) => {
  try {
    const { platform } = req.body;
    
    if (!platform) {
      return res.status(400).json({ error: 'Platform required' });
    }
    
    const result = await query(
      `INSERT INTO user_integrations (user_id, integration_type, status, created_at)
       VALUES ($1, $2, 'connected', NOW())
       RETURNING id, integration_type`,
      [req.user.userId, platform]
    );
    
    res.status(201).json({ 
      integration: result.rows[0],
      message: `${platform} connected successfully`
    });
  } catch (error) {
    console.error('Connect social error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Disconnect Social Media
app.delete('/api/social/disconnect/:id', authenticateToken, async (req, res) => {
  try {
    await query(
      'DELETE FROM user_integrations WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user.userId]
    );
    
    res.json({ message: 'Integration disconnected successfully' });
  } catch (error) {
    console.error('Disconnect social error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ================ ANALYTICS DATA ================

// Get Analytics Data
app.get('/api/analytics/data', authenticateToken, async (req, res) => {
  try {
    // Sales data
    const salesData = await query(
      `SELECT COUNT(*) as count, DATE_TRUNC('day', created_at) as date
       FROM orders WHERE user_id = $1 AND created_at >= NOW() - INTERVAL '30 days'
       GROUP BY DATE_TRUNC('day', created_at)
       ORDER BY date`,
      [req.user.userId]
    );
    
    // Plan distribution
    const planData = await query(
      `SELECT plan_name, COUNT(*) as count FROM subscription_plans WHERE user_id = $1
       GROUP BY plan_name`,
      [req.user.userId]
    );
    
    res.json({
      salesLabels: salesData.rows?.map(r => new Date(r.date).toLocaleDateString()) || [],
      salesData: salesData.rows?.map(r => r.count) || [],
      planLabels: planData.rows?.map(r => r.plan_name) || [],
      planData: planData.rows?.map(r => r.count) || []
    });
  } catch (error) {
    console.error('Analytics data error:', error);
    res.json({
      salesLabels: [],
      salesData: [],
      planLabels: [],
      planData: []
    });
  }
});

// Error handling middleware
app.use((error, req, res, next) => {
  console.error('❌ Unhandled error:', error);
  res.status(500).json({ 
    error: 'Internal server error', 
    message: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong',
    stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
  });
});

// Dynamic Route Loading for AI Agent and WhatsApp
function loadDynamicRoutes() {
  const routesDir = path.join(__dirname, 'routes');
  if (fs.existsSync(routesDir)) {
    const routeFiles = fs.readdirSync(routesDir).filter(file => file.endsWith('.js') && !['auth.js', 'users.js', 'crm.js', 'system.js'].includes(file));
    
    routeFiles.forEach(file => {
      try {
        const routeModule = require(path.join(routesDir, file));
        const routeName = file.replace('.js', '');
        
        if (typeof routeModule === 'function') {
          const mockServices = {};
          const mockLogger = console;
          const router = routeModule(pool, mockServices, mockLogger);
          
          app.use(`/api/${routeName}`, router);
          console.log(`✅ Registered dynamic routes: /api/${routeName}`);
        }
      } catch (error) {
        console.error(`⚠️  Failed to load routes from ${file}:`, error.message);
      }
    });
  }
}

// Load dynamic routes AFTER all static routes but BEFORE 404 handler
loadDynamicRoutes();

// Root endpoint with API documentation
app.get('/', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>BusinessHub Pro - SaaS API</title>
      <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 40px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: #333; }
        .container { max-width: 900px; margin: 0 auto; background: white; padding: 40px; border-radius: 10px; box-shadow: 0 10px 25px rgba(0,0,0,0.2); }
        h1 { color: #667eea; margin-bottom: 10px; }
        .status { color: #27ae60; font-size: 18px; margin-bottom: 30px; }
        .section { margin: 25px 0; }
        .section h2 { color: #764ba2; border-bottom: 2px solid #667eea; padding-bottom: 10px; }
        .endpoint { background: #f8f9fa; padding: 12px; margin: 10px 0; border-left: 4px solid #667eea; border-radius: 4px; }
        code { background: #e8eef7; padding: 2px 6px; border-radius: 3px; font-family: 'Courier New'; }
        .method { display: inline-block; padding: 4px 8px; border-radius: 3px; font-weight: bold; margin-right: 10px; }
        .get { background: #61affe; color: white; }
        .post { background: #49cc90; color: white; }
        .put { background: #fca130; color: white; }
        .delete { background: #f93e3e; color: white; }
        a { color: #667eea; text-decoration: none; }
        a:hover { text-decoration: underline; }
        .footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #ddd; text-align: center; color: #666; }
      </style>
    </head>
    <body>
      <div class="container">
        <h1>🚀 BusinessHub Pro - SaaS Platform</h1>
        <div class="status">✅ Server is running and healthy</div>
        
        <div class="section">
          <h2>📊 Server Status</h2>
          <div class="endpoint">
            <span class="method get">GET</span>
            <code>/api/health</code> - Check server and database health
          </div>
        </div>

        <div class="section">
          <h2>🔐 Authentication</h2>
          <div class="endpoint">
            <span class="method post">POST</span>
            <code>/api/auth/register</code> - Register new user
          </div>
          <div class="endpoint">
            <span class="method post">POST</span>
            <code>/api/auth/login</code> - Login user (returns JWT token)
          </div>
        </div>

        <div class="section">
          <h2>👤 Users</h2>
          <div class="endpoint">
            <span class="method get">GET</span>
            <code>/api/users/profile</code> - Get current user profile (requires auth)
          </div>
        </div>

        <div class="section">
          <h2>📋 CRM</h2>
          <div class="endpoint">
            <span class="method get">GET</span>
            <code>/api/crm/contacts</code> - List all contacts (requires auth)
          </div>
          <div class="endpoint">
            <span class="method post">POST</span>
            <code>/api/crm/contacts</code> - Create new contact (requires auth)
          </div>
        </div>

        <div class="section">
          <h2>🌐 Websites</h2>
          <div class="endpoint">
            <span class="method get">GET</span>
            <code>/api/websites</code> - List user websites (requires auth)
          </div>
          <div class="endpoint">
            <span class="method post">POST</span>
            <code>/api/websites</code> - Create new website (requires auth)
          </div>
        </div>

        <div class="section">
          <h2>📈 Analytics</h2>
          <div class="endpoint">
            <span class="method get">GET</span>
            <code>/api/analytics/dashboard</code> - Get analytics dashboard (requires auth)
          </div>
          <div class="endpoint">
            <span class="method post">POST</span>
            <code>/api/analytics/track</code> - Track event
          </div>
        </div>

        <div class="section">
          <h2>🤖 AI & WhatsApp</h2>
          <div class="endpoint">
            <span class="method get">GET</span>
            <code>/api/ai/conversations</code> - AI conversations (requires auth)
          </div>
          <div class="endpoint">
            <span class="method get">GET</span>
            <code>/api/whatsapp/status</code> - WhatsApp integration status
          </div>
        </div>

        <div class="section">
          <h2>🛠️ Quick Test</h2>
          <p>Test the API with PowerShell:</p>
          <code>Invoke-WebRequest http://localhost:3000/api/health -UseBasicParsing | Select-Object StatusCode</code>
        </div>

        <div class="footer">
          <p>BusinessHub Pro &copy; 2026 | All modules active and functional</p>
        </div>
      </div>
    </body>
    </html>
  `);
});

// Health check endpoint (registered before 404 handler)
app.get('/api/health', async (req, res) => {
  try {
    const dbHealth = await checkDatabaseHealth();
    const memUsage = process.memoryUsage();
    const uptime = process.uptime();
    
    res.json({
      status: dbHealth.status,
      timestamp: new Date().toISOString(),
      uptime: Math.floor(uptime),
      memory: {
        used: Math.round(memUsage.heapUsed / 1024 / 1024) + ' MB',
        total: Math.round(memUsage.heapTotal / 1024 / 1024) + ' MB',
        percentage: Math.round((memUsage.heapUsed / memUsage.heapTotal) * 100) + '%'
      },
      database: dbHealth,
      environment: process.env.NODE_ENV || 'development',
      version: process.env.npm_package_version || '1.0.0'
    });
  } catch (error) {
    console.error('❌ Health check failed:', error);
    res.status(503).json({
      status: 'unhealthy',
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ 
    error: 'Route not found', 
    message: `Route ${req.method} ${req.originalUrl} not found`,
    availableEndpoints: [
      'POST /api/auth/register',
      'POST /api/auth/login',
      'GET /api/websites',
      'POST /api/websites',
      'GET /api/templates',
      'GET /api/crm/contacts',
      'POST /api/crm/contacts',
      'POST /api/email/send',
      'POST /api/whatsapp/send',
      'GET /api/analytics/dashboard'
    ]
  });
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('🛑 SIGTERM signal received: closing HTTP server');
  try {
    await pool.end();
    console.log('✅ Database connections closed');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error closing database:', error.message);
    process.exit(1);
  }
});

process.on('SIGINT', async () => {
  console.log('🛑 SIGINT signal received: closing HTTP server');
  try {
    await pool.end();
    console.log('✅ Database connections closed');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error closing database:', error.message);
    process.exit(1);
  }
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('💥 Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('💥 Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});



// Start server
app.listen(PORT, () => {
  console.log(`🚀 BusinessHub Pro API Server running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/api/health`);
});

module.exports = app;