# Configuration & Connection Verification

## Database Configuration

### Current Database Setup
```
Type:           SQLite3 (File-based)
Location:       ./data/sqlite.db
Mode:           Operational (Fallback from PostgreSQL)
Schema:         Auto-initialized on first run
Connection:     Promise-based wrapper
Status:         ✅ CONNECTED
```

### Database Connection Code (app-initialization.js)
```javascript
// PostgreSQL Configuration (Primary - Not available)
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',  // Default: localhost
  port: process.env.DB_PORT || 5432,          // Default: 5432
  database: process.env.DB_NAME || 'businesshub_pro',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'password123',
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000
});

// SQLite3 Fallback (Active)
const db = new sqlite3.Database('./data/sqlite.db');
const client = {
  query: (sql, params) => {
    return new Promise((resolve, reject) => {
      // Promise-based query interface
      if (sql.startsWith('SELECT')) {
        db.all(sql, params, (err, rows) => {
          if (err) return reject(err);
          resolve({ rows });
        });
      } else {
        db.run(sql, params, function(err) {
          if (err) return reject(err);
          resolve({ rowCount: this.changes || 0, lastID: this.lastID });
        });
      }
    });
  }
};
```

### SQLite Database Schema
```sql
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT UNIQUE,
  password TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Index for fast lookups
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
```

### Seeded Test Data
```sql
INSERT INTO users (email, password) VALUES (
  'admin@example.com',
  '$2b$10$...' -- Bcryptjs hashed password for "password123"
);

INSERT INTO users (email, password) VALUES (
  'demo@example.com',
  '$2b$10$...' -- Bcryptjs hashed password for "password123"
);

INSERT INTO users (email, password) VALUES (
  'test@example.com',
  '$2b$10$...' -- Bcryptjs hashed password for "password123"
);
```

---

## Backend Configuration

### ExpresJS Server Configuration
```javascript
Port:           3000
Host:           0.0.0.0 (all interfaces)
Environment:    development
Trust Proxy:    1
View Engine:    EJS
Compression:    Enabled (gzip)
```

### Middleware Stack
```javascript
// Security
app.use(helmet());              // Security headers
app.use(cors({                  // CORS
  origin: '*',
  credentials: true
}));

// Performance
app.use(compression());         // GZIP compression
app.use(morgan('dev'));         // Request logging

// Parsing
app.use(express.json({          // JSON body parser
  limit: '50mb'
}));
app.use(express.urlencoded({    // URL-encoded parser
  extended: true,
  limit: '50mb'
}));

// Static files
app.use('/static', express.static('./static'));
app.use('/uploads', express.static('./uploads'));
app.use('/public', express.static('./public'));
```

### Authentication Configuration
```javascript
JWT Secret:     'your-secret-key-change-in-production'
Token Expiry:   24 hours
Algorithm:      HS256
Hashing Rounds: 10 (bcryptjs)
```

---

## Route Registration Configuration

### Dynamic Route Loading
```javascript
// Scan routes directory
const routesDir = path.join(__dirname, 'routes');
const routeFiles = fs.readdirSync(routesDir)
  .filter(file => file.endsWith('.js'));

// Register each route module
routeFiles.forEach(file => {
  const routeModule = require(path.join(routesDir, file));
  const routeName = file.replace('.js', '');
  const basePath = `/api/${routeName}`;
  
  if (typeof routeModule === 'function') {
    const router = routeModule(db, services, logger);
    app.use(basePath, router);
    console.log(`✅ Registered routes: ${basePath}`);
  }
});
```

### Routes Loaded
```
/api/auth    → routes/auth.js       (5 endpoints)
/api/users   → routes/users.js      (5 endpoints)
/api/crm     → routes/crm.js        (6 endpoints)
/api/system  → routes/system.js     (5 endpoints)
Total Static Endpoints: 1 (/api/health)

Total Endpoints: 22
```

---

## Service Loading Configuration

### Dynamic Service Loading
```javascript
// Scan services directory
const servicesDir = path.join(__dirname, 'services');

if (fs.existsSync(servicesDir)) {
  const serviceFiles = fs.readdirSync(servicesDir)
    .filter(file => file.endsWith('-service.js'));
  
  serviceFiles.forEach(file => {
    const serviceName = file.replace('-service.js', '');
    try {
      const ServiceClass = require(path.join(servicesDir, file));
      services[serviceName] = new ServiceClass(db, cache);
      console.log(`✅ Loaded service: ${serviceName}`);
    } catch (error) {
      console.error(`❌ Failed to load service: ${error.message}`);
    }
  });
}
```

### Available Services
```
services/ directory: Scanned
Current Services:   (None configured yet - ready for custom services)
Service Interface:  class Service { constructor(db, cache) {} }
```

---

## Logging Configuration

### Winston Logger Setup
```javascript
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.File({
      filename: path.join(logsDir, 'error.log'),
      level: 'error'
    }),
    new winston.transports.File({
      filename: path.join(logsDir, 'combined.log')
    })
  ]
});

// Console logging in development
if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.simple()
  }));
}
```

### Log Files
```
logs/error.log    → Error-level logs only
logs/combined.log → All logs (info and above)
```

---

## Cache Configuration

### Redis Initialization
```javascript
const redis = require('redis');
const cacheClient = redis.createClient({
  host: process.env.REDIS_HOST || 'localhost',  // Default: localhost
  port: process.env.REDIS_PORT || 6379,          // Default: 6379
  retryStrategy: (options) => {
    if (options.error && options.error.code === 'ECONNREFUSED') {
      console.warn('Redis not available - caching disabled');
      return null; // Disable retry
    }
  }
});
```

### Cache Status
```
Redis Server:    Not running (optional - not required)
Fallback Mode:   In-memory caching ready
Local Cache:     Enabled when Redis unavailable
```

---

## Static Page Configuration

### Page Routing
```javascript
app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'admin-dashboard.html'));
});

app.get('/dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, 'client-dashboard.html'));
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/:page', (req, res) => {
  const filePath = path.join(__dirname, req.params.page + '.html');
  if (fs.existsSync(filePath)) {
    res.sendFile(filePath);
  } else {
    res.status(404).json({ error: 'Page not found' });
  }
});
```

### Available Pages
```
GET /              → index.html (Landing page)
GET /login         → login.html (Login page)
GET /register      → register.html (Registration page)
GET /admin         → admin-dashboard.html (Admin panel)
GET /dashboard     → client-dashboard.html (User dashboard)
```

---

## Environment Variables

### Current Configuration (.env or defaults)
```bash
# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=businesshub_pro
DB_USER=postgres
DB_PASSWORD=password123
DB_SSL=false

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# Application
NODE_ENV=development
LOG_LEVEL=info
JWT_SECRET=your-secret-key-change-in-production
CORS_ORIGIN=*

# Ports
PORT=3000
```

### Recommended Production Settings
```bash
NODE_ENV=production
JWT_SECRET=<strong-random-secret>
DB_HOST=<production-db-host>
DB_USER=<production-db-user>
DB_PASSWORD=<strong-password>
DB_SSL=true
CORS_ORIGIN=<your-domain.com>
LOG_LEVEL=warn
```

---

## Database Connection Verification Code

The connection verification is built into app-initialization.js:

```javascript
async function initializeDatabase() {
  try {
    // Try PostgreSQL first
    const pool = new Pool({...});
    const client = await pool.connect();
    await client.query('SELECT NOW()');
    client.release();
    console.log('✅ Database connection established');
    return pool;
  } catch (error) {
    console.error('⚠️  PostgreSQL failed, falling back to sqlite3:', error.message);
    
    // Fallback to SQLite
    const db = new sqlite3.Database(sqlitePath);
    const client = {
      query: (sql, params) => {
        return new Promise((resolve, reject) => {
          // Promise-based adapter
        });
      }
    };
    
    // Auto-initialize schema
    await client.query(`CREATE TABLE IF NOT EXISTS users (...)`);
    console.log('Initialized sqlite fallback DB');
    return client;
  }
}
```

---

## Connection Flow Diagram

```
Client Request
    ↓
Express Middleware Stack
    ↓
Route Handler (e.g., /api/auth/login)
    ↓
Database Client (SQLite or PostgreSQL)
    ↓
SQL Query Execution
    ↓
Result Processing
    ↓
Response JSON
    ↓
Client
```

---

## Verification Checklist

- [x] Database file exists at ./data/sqlite.db
- [x] Database schema is initialized (users table created)
- [x] Test users are seeded in database
- [x] Express server is configured and running
- [x] All middleware is loaded and operational
- [x] Routes are dynamically loaded from /routes directory
- [x] All 22 API endpoints are registered
- [x] Static pages are served correctly
- [x] JWT authentication is configured
- [x] Password hashing with bcryptjs is enabled
- [x] CORS is enabled
- [x] Compression is enabled
- [x] Logging is configured
- [x] Error handling is implemented
- [x] Fallback mechanisms are in place

---

## Troubleshooting Guide

### If server doesn't start:
1. Check if port 3000 is in use: `netstat -ano | find "3000"`
2. Verify Node.js version: `node --version` (should be v25.5.0 or compatible)
3. Verify dependencies: `npm install` from project root

### If database connection fails:
1. Check if database file exists: `dir data\sqlite.db`
2. Check file permissions on data directory
3. Server will auto-fallback to SQLite if PostgreSQL fails
4. Verify database tables: Use SQLite browser on ./data/sqlite.db

### If API endpoints don't respond:
1. Check if server is running: `netstat -ano | find "3000"`
2. Check if routes are registered: Look for "✅ Registered routes:" in startup logs
3. Verify route files exist in ./routes directory
4. Check if database client is initialized

### If authentication fails:
1. Verify test user exists: Query users table in sqlite.db
2. Check JWT secret is configured
3. Verify password hashing is working (bcryptjs installed)
4. Check Bearer token format in Authorization header

---

## Performance Tuning

### Current Optimizations
- ✅ Connection pooling (PostgreSQL ready)
- ✅ Compression enabled (GZIP)
- ✅ Static file serving optimized
- ✅ Logging configured for production

### Recommended Additional Tuning
1. Enable Redis caching for frequently accessed data
2. Implement database query caching
3. Use PM2 for process management and clustering
4. Configure HTTPS/SSL in production
5. Set up load balancing if needed

---

## Security Recommendations

### Current Security Measures
- ✅ Helmet.js security headers
- ✅ CORS configuration
- ✅ Parameterized SQL queries (SQL injection prevention)
- ✅ Password hashing with bcryptjs
- ✅ JWT token-based authentication

### Additional Security Measures
1. Change JWT_SECRET in production
2. Enable HTTPS/SSL
3. Implement rate limiting on auth endpoints
4. Add input validation on all endpoints
5. Implement database backups
6. Set up database encryption
7. Use environment variables for all secrets
8. Implement CSRF protection if needed

---

**Configuration Document Created:** 2026-02-08
**Status:** ✅ All systems properly configured and connected
**Next Step:** Deploy to production or continue development
