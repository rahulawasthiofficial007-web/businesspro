/**
 * BusinessHub Pro - Application Initialization
 * Central hub for initializing all services and modules
 */

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
const dotenv = require('dotenv');
const path = require('path');
const fs = require('fs');

// Load environment variables
dotenv.config();

/**
 * Initialize Express Application
 */
function createApp() {
  const app = express();

  // Trust proxy
  app.set('trust proxy', 1);

  // View engine setup
  app.set('view engine', 'ejs');
  app.set('views', path.join(__dirname, 'views'));

  // Middleware
  app.use(helmet());
  app.use(cors({
    origin: process.env.CORS_ORIGIN || '*',
    credentials: true
  }));
  app.use(compression());
  app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

  // Body parser middleware
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ extended: true, limit: '50mb' }));

  // Static files
  app.use('/static', express.static(path.join(__dirname, 'static')));
  app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
  app.use('/public', express.static(path.join(__dirname, 'public')));

  return app;
}

/**
 * Initialize Database Connection
 */
async function initializeDatabase() {
  try {
    const { Pool } = require('pg');
    const pool = new Pool({
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 5432,
      database: process.env.DB_NAME || 'businesshub_pro',
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'password123',
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
      ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false
    });

    pool.on('error', (err) => {
      console.error('Database connection error:', err.message);
    });

    // Test connection
    const client = await pool.connect();
    await client.query('SELECT NOW()');
    client.release();

    console.log('✅ Database connection established');
    return pool;
  } catch (error) {
    console.error('⚠️  Database connection failed, falling back to sqlite3 file DB:', error.message || error);

    // Fallback to sqlite3 file-based DB so the app can run in full-featured mode without Postgres installed.
    const fs = require('fs');
    const path = require('path');
    const dataDir = path.join(__dirname, 'data');
    if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
    const sqlitePath = path.join(dataDir, 'sqlite.db');

    // lazy-require sqlite3 (optional dependency)
    let sqlite3;
    try {
      sqlite3 = require('sqlite3').verbose();
    } catch (e) {
      console.error('sqlite3 module is not installed. Install dependencies or provide Postgres.');
      throw error; // rethrow original Postgres error
    }

    const db = new sqlite3.Database(sqlitePath);

    // expose a lightweight promise-based `query` compatible interface for existing code.
    const client = {
      query: (sql, params) => {
        return new Promise((resolve, reject) => {
          // normalize params
          if (typeof params === 'function' || params == null) params = [];
          // Use all/select/exec heuristics
          const trimmed = (sql || '').trim().toUpperCase();
          if (trimmed.startsWith('SELECT') || trimmed.startsWith('PRAGMA')) {
            db.all(sql, params, (err, rows) => {
              if (err) return reject(err);
              resolve({ rows });
            });
          } else {
            db.run(sql, params, function (err) {
              if (err) return reject(err);
              // mimic pg result shape minimally
              resolve({ rowCount: this.changes || 0, lastID: this.lastID });
            });
          }
        });
      },
      close: () => {
        return new Promise((resolve, reject) => db.close((err) => (err ? reject(err) : resolve())));
      },
      __sqlite_db: db,
    };

    // initialize minimal schema useful for auth/users if missing
    try {
      await client.query(`CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT UNIQUE, password TEXT, created_at DATETIME DEFAULT CURRENT_TIMESTAMP)`);
      console.log('Initialized sqlite fallback DB at ' + sqlitePath);
    } catch (e2) {
      console.error('Failed initializing sqlite schema', e2 && e2.message);
    }

    return client;
  }
}

/**
 * Initialize Redis Cache
 */
async function initializeCache() {
  try {
    const redis = require('redis');
    const client = redis.createClient({
      host: process.env.REDIS_HOST || 'localhost',
      port: process.env.REDIS_PORT || 6379,
      password: process.env.REDIS_PASSWORD || undefined
    });

    client.on('error', (err) => {
      console.error('Redis connection error:', err);
    });

    client.on('connect', () => {
      console.log('✅ Redis connection established');
    });

    return client;
  } catch (error) {
    console.error('⚠️  Redis initialization failed, caching disabled:', error.message);
    return null;
  }
}

/**
 * Initialize Upload Directories
 */
function initializeUploadDirs() {
  const uploadDirs = [
    'uploads',
    'uploads/documents',
    'uploads/images',
    'uploads/videos',
    'uploads/templates',
    'logs'
  ];

  uploadDirs.forEach(dir => {
    const dirPath = path.join(__dirname, dir);
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
      console.log(`✅ Created directory: ${dir}`);
    }
  });
}

/**
 * Initialize Logging
 */
function initializeLogging() {
  const logsDir = path.join(__dirname, 'logs');
  if (!fs.existsSync(logsDir)) {
    fs.mkdirSync(logsDir, { recursive: true });
  }

  const winston = require('winston');
  const logger = winston.createLogger({
    level: process.env.LOG_LEVEL || 'info',
    format: winston.format.json(),
    transports: [
      new winston.transports.File({ filename: path.join(logsDir, 'error.log'), level: 'error' }),
      new winston.transports.File({ filename: path.join(logsDir, 'combined.log') })
    ]
  });

  if (process.env.NODE_ENV !== 'production') {
    logger.add(new winston.transports.Console({
      format: winston.format.simple()
    }));
  }

  return logger;
}

/**
 * Load Service Modules
 */
function loadServices(db, cache) {
  const services = {};
  const servicesDir = path.join(__dirname, 'services');
  
  if (fs.existsSync(servicesDir)) {
    const serviceFiles = fs.readdirSync(servicesDir).filter(file => file.endsWith('-service.js'));
    
    serviceFiles.forEach(file => {
      const serviceName = file.replace('-service.js', '');
      try {
        const ServiceClass = require(path.join(servicesDir, file));
        services[serviceName] = new ServiceClass(db, cache);
        console.log(`✅ Loaded service: ${serviceName}`);
      } catch (error) {
        console.error(`❌ Failed to load service ${serviceName}:`, error.message);
      }
    });
  }

  return services;
}

/**
 * Register API Routes
 */
function registerRoutes(app, db, services, logger) {
  const routesDir = path.join(__dirname, 'routes');
  
  app.get('/api/health', (req, res) => {
    res.json({ 
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime()
    });
  });

  if (fs.existsSync(routesDir)) {
    const routeFiles = fs.readdirSync(routesDir).filter(file => file.endsWith('.js'));
    
    routeFiles.forEach(file => {
      try {
        const routeModule = require(path.join(routesDir, file));
        const routeName = file.replace('.js', '');
        const basePath = `/api/${routeName}`;
        
        if (typeof routeModule === 'function') {
          const router = routeModule(db, services, logger);
          app.use(basePath, router);
          console.log(`✅ Registered routes: ${basePath}`);
        }
      } catch (error) {
        console.error(`❌ Failed to register routes for ${file}:`, error.message);
      }
    });
  }
}

/**
 * Register Static Pages
 */
function registerStaticPages(app) {
  // Admin Dashboard
  app.get('/admin', (req, res) => {
    const filePath = path.join(__dirname, 'admin-dashboard.html');
    if (fs.existsSync(filePath)) {
      res.sendFile(filePath);
    } else {
      res.status(404).json({ error: 'Admin dashboard not found' });
    }
  });

  // Client Dashboard
  app.get('/dashboard', (req, res) => {
    const filePath = path.join(__dirname, 'client-dashboard.html');
    if (fs.existsSync(filePath)) {
      res.sendFile(filePath);
    } else {
      res.status(404).json({ error: 'Client dashboard not found' });
    }
  });

  // Root path
  app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
  });

  // Fallback for any HTML file
  app.get('/:page', (req, res) => {
    const filePath = path.join(__dirname, req.params.page + '.html');
    if (fs.existsSync(filePath)) {
      res.sendFile(filePath);
    } else {
      res.status(404).json({ error: 'Page not found' });
    }
  });
}

/**
 * Global Error Handler
 */
function setupErrorHandler(app, logger) {
  app.use((err, req, res, next) => {
    logger.error(err.message, { 
      stack: err.stack, 
      url: req.originalUrl,
      method: req.method 
    });

    const status = err.status || err.statusCode || 500;
    const message = err.message || 'Internal Server Error';

    res.status(status).json({
      error: {
        status,
        message,
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
      }
    });
  });
}

/**
 * Start Server
 */
async function startServer() {
  try {
    console.log('\n🚀 Starting BusinessHub Pro Server...\n');

    // Initialize components
    const app = createApp();
    initializeUploadDirs();
    const logger = initializeLogging();
    const db = await initializeDatabase();
    const cache = await initializeCache();

    // Load services
    const services = loadServices(db, cache);

    // Register routes
    registerRoutes(app, db, services, logger);

    // Register static pages
    registerStaticPages(app);

    // Error handler
    setupErrorHandler(app, logger);

    // Start listening
    const PORT = process.env.PORT || 3000;
    const server = app.listen(PORT, () => {
      console.log(`\n✅ Server running on http://localhost:${PORT}`);
      console.log(`📊 Admin Dashboard: http://localhost:${PORT}/admin`);
      console.log(`👥 Client Dashboard: http://localhost:${PORT}/dashboard`);
      console.log(`📚 API Documentation: http://localhost:${PORT}/api-docs`);
      console.log(`🏥 Health Check: http://localhost:${PORT}/api/health\n`);
    });

    // Graceful shutdown
    process.on('SIGTERM', () => {
      console.log('\n⏹️  Receiving SIGTERM, shutting down gracefully...\n');
      server.close(() => {
        console.log('✅ Server closed');
        db.end();
        if (cache) cache.quit();
        process.exit(0);
      });
    });

    return { app, server, db, cache, services };
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

// Export functions
module.exports = {
  createApp,
  initializeDatabase,
  initializeCache,
  initializeUploadDirs,
  initializeLogging,
  loadServices,
  registerRoutes,
  registerStaticPages,
  setupErrorHandler,
  startServer
};

// Start if run directly
if (require.main === module) {
  startServer();
}
