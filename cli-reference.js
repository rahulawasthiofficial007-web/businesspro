#!/usr/bin/env node

/**
 * BusinessHub Pro - CLI Commands
 * Quick reference for common development and deployment tasks
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

/**
 * Print help menu
 */
function printHelp() {
  console.log(`
╔════════════════════════════════════════════════════════════════╗
║           BusinessHub Pro - Command Reference                 ║
║                Complete SaaS Platform CLI                     ║
╚════════════════════════════════════════════════════════════════╝

📦 INSTALLATION & SETUP
  npm install                   Install all dependencies
  npm run db:migrate            Run database migrations
  npm run db:seed               Seed database with sample data
  npm run db:reset              Reset database (dev only)

🚀 DEVELOPMENT
  npm start                     Start server (production mode)
  npm run dev                   Start with auto-reload (development)
  npm run dev -- --port 3001    Start on custom port

🧪 TESTING
  npm test                      Run all tests
  npm run test:unit             Run unit tests only
  npm run test:integration      Run integration tests
  npm run test:e2e              Run end-to-end tests
  npm run test:coverage         Generate coverage report
  npm run test:watch            Watch mode (re-run on change)

🔍 CODE QUALITY
  npm run lint                  Check code for issues
  npm run lint:fix              Auto-fix linting issues
  npm run format                Format code with Prettier
  npm run typecheck             Run type checking

📚 DOCUMENTATION
  npm run docs                  Generate JSDoc documentation
  npm run docs:serve            Serve documentation locally

🏥 MONITORING & HEALTH
  npm run health-check          Check all services health
  npm run logs:view             Tail all application logs
  npm run logs:error            Tail error logs only

🐳 DOCKER
  npm run docker:build          Build Docker image
  npm run docker:run            Run Docker container
  npm run docker:compose        Start with Docker Compose

🚚 DEPLOYMENT
  npm run build                 Build for production
  npm run security:audit        Run security audit
  npm run deploy:staging        Deploy to staging
  npm run deploy:production     Deploy to production

📦 DEPENDENCIES
  npm run dependencies:check    Check for outdated packages
  npm run dependencies:update   Update all packages
  npm audit                     Check for vulnerabilities

💾 DATABASE OPERATIONS
  npm run db:backup             Backup database
  npm run db:restore            Restore from backup
  npm run db:migrate            Run pending migrations

🔧 UTILITIES
  node scripts/health-check.js  Run health check script
  node scripts/cleanup.js       Cleanup temporary files
  node scripts/performance-test.js  Run performance tests

================================================================

🌐 ACCESS POINTS (when running locally)
  Homepage:             http://localhost:3000
  Client Dashboard:     http://localhost:3000/dashboard
  Admin Dashboard:      http://localhost:3000/admin
  API Health:           http://localhost:3000/api/health
  System Status:        http://localhost:3000/api/system/status
  API Docs:             http://localhost:3000/api-docs

================================================================

📋 ENVIRONMENT CONFIGURATION (.env)

Core Settings:
  NODE_ENV                Node environment (development/production)
  PORT                    Server port (default: 3000)

Database:
  DB_HOST                PostgreSQL host
  DB_PORT                PostgreSQL port (default: 5432)
  DB_NAME                Database name
  DB_USER                Database user
  DB_PASSWORD            Database password

Cache:
  REDIS_HOST             Redis host (default: localhost)
  REDIS_PORT             Redis port (default: 6379)
  REDIS_PASSWORD         Redis password

Security:
  JWT_SECRET             JWT signing secret (change in production!)
  JWT_EXPIRES_IN         Token expiration time (default: 7d)

Email:
  EMAIL_PROVIDER         Email service (sendgrid or smtp)
  SENDGRID_API_KEY       SendGrid API key (if using SendGrid)
  SMTP_HOST              SMTP server host (if using SMTP)

Payments:
  STRIPE_SECRET_KEY      Stripe secret key
  PAYPAL_CLIENT_ID       PayPal client ID
  RAZORPAY_KEY_ID        Razorpay key ID

Messaging:
  WHATSAPP_PHONE_NUMBER_ID    WhatsApp phone number ID
  WHATSAPP_ACCESS_TOKEN       WhatsApp access token

================================================================

🔌 API ENDPOINTS REFERENCE

Authentication:
  POST   /api/auth/register              Register user
  POST   /api/auth/login                 Login user
  POST   /api/auth/refresh               Refresh token
  POST   /api/auth/logout                Logout

User Management:
  GET    /api/users/profile/:id          Get user profile
  PUT    /api/users/profile/:id          Update profile
  DELETE /api/users/:id                  Delete user

CRM:
  GET    /api/crm/contacts               List all contacts
  GET    /api/crm/contacts/:id           Get contact
  POST   /api/crm/contacts               Create contact
  PUT    /api/crm/contacts/:id           Update contact
  DELETE /api/crm/contacts/:id           Delete contact
  GET    /api/crm/contacts/search        Search contacts
  GET    /api/crm/contacts/tag/:tag      Contacts by tag

Email Marketing:
  GET    /api/email-marketing/campaigns  List campaigns
  GET    /api/email-marketing/campaigns/:id  Get campaign
  POST   /api/email-marketing/campaigns  Create campaign
  PUT    /api/email-marketing/campaigns/:id  Update campaign
  POST   /api/email-marketing/campaigns/:id/send  Send campaign
  GET    /api/email-marketing/lists      Get subscriber lists
  POST   /api/email-marketing/lists      Create list

Payments:
  POST   /api/payments/process           Process payment
  GET    /api/payments                   List payments
  GET    /api/payments/:id               Get payment details
  GET    /api/payments/refund/:id        Refund payment

WhatsApp:
  POST   /api/whatsapp/messages          Send WhatsApp message
  POST   /api/whatsapp/campaigns         Create campaign
  GET    /api/whatsapp/campaigns/:id     Get campaign
  POST   /api/whatsapp/webhook           Webhook endpoint

LMS:
  GET    /api/lms/courses                List courses
  GET    /api/lms/courses/:id            Get course
  POST   /api/lms/courses                Create course
  POST   /api/lms/enroll                 Enroll student
  GET    /api/lms/progress/:student_id   Get progress

ERP:
  GET    /api/erp/orders                 List orders
  GET    /api/erp/orders/:id             Get order
  POST   /api/erp/orders                 Create order
  POST   /api/erp/invoices               Create invoice
  GET    /api/erp/invoices/:id           Get invoice

Analytics:
  GET    /api/analytics/dashboard        Get dashboard data
  GET    /api/analytics/metrics/:metric  Get specific metric
  GET    /api/analytics/export           Export analytics

Affiliate:
  POST   /api/affiliate/register         Register affiliate
  GET    /api/affiliate/links/:id        Get affiliate links
  GET    /api/affiliate/earnings/:id     Get earnings
  GET    /api/affiliate/payouts/:id      Get payouts

System:
  GET    /api/health                     Health check
  GET    /api/system/status              System status
  GET    /api/system/services            List services
  GET    /api/system/metrics             Get metrics

================================================================

🎯 CURL EXAMPLES

Register User:
  curl -X POST http://localhost:3000/api/auth/register \\
    -H "Content-Type: application/json" \\
    -d '{"email":"user@example.com","password":"pass123"}'

Get Bearer Token:
  TOKEN=\$(curl -X POST http://localhost:3000/api/auth/login \\
    -H "Content-Type: application/json" \\
    -d '{"email":"user@example.com","password":"pass123"}' \\
    | jq '.token')

Create CRM Contact:
  curl -X POST http://localhost:3000/api/crm/contacts \\
    -H "Content-Type: application/json" \\
    -H "Authorization: Bearer \$TOKEN" \\
    -d '{"name":"John Doe","email":"john@example.com"}'

List All Campaigns:
  curl http://localhost:3000/api/email-marketing/campaigns \\
    -H "Authorization: Bearer \$TOKEN"

Get Analytics Dashboard:
  curl http://localhost:3000/api/analytics/dashboard?range=30d \\
    -H "Authorization: Bearer \$TOKEN"

================================================================

📂 PROJECT STRUCTURE

businesshub-pro/
├── app-initialization.js       # Main app initializer
├── backend-api.js             # Express server
├── service-orchestrator.js    # Service coordination
├── unified-routes.js          # API routes
├── config-manager.js          # Configuration
├── auth-middleware.js         # Authentication
├── utils-helpers.js           # Utilities
│
├── Services/
│   ├── crm-service.js
│   ├── email-marketing-service.js
│   ├── payment-gateway-service.js
│   ├── whatsapp-service.js
│   └── ... (10+ more services)
│
├── UI/
│   ├── index.html             # Homepage
│   ├── client-dashboard.html
│   ├── admin-dashboard.html
│   └── static/                # CSS, JS, images
│
├── Database/
│   ├── database-schema.sql
│   └── templates-data.sql
│
├── Docker/
│   ├── Dockerfile
│   └── docker-compose.yml
│
├── Scripts/
│   ├── start.sh
│   ├── start.bat
│   ├── deploy.sh
│   └── health-check.sh
│
├── Tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
│
├── Logs/
│   ├── combined.log
│   └── error.log
│
├── .env                       # Environment variables
├── .env.example               # Example env file
├── package.json               # Dependencies
├── README.md                  # Project README
└── INTEGRATION-GUIDE.md       # Deployment guide

================================================================

🚨 TROUBLESHOOTING

Port already in use:
  lsof -i :3000                (macOS/Linux)
  netstat -ano | findstr :3000  (Windows)
  kill -9 <PID>                (macOS/Linux)

Database connection failed:
  • Check PostgreSQL is running
  • Verify DB credentials in .env
  • Check database exists: psql -l

Redis connection failed:
  • Check Redis is running
  • It's optional - works without it

Module not found:
  npm install
  rm -rf node_modules
  npm install

Out of memory:
  NODE_OPTIONS=--max-old-space-size=2048 npm start

Port binding error:
  PORT=3001 npm start

================================================================

💡 TIPS & BEST PRACTICES

1. Always update .env before deployment
2. Keep JWT_SECRET safe in production
3. Use environment-specific configurations
4. Monitor logs regularly
5. Run health checks before deployment
6. Keep dependencies updated
7. Use Docker for consistent environments
8. Enable database backups
9. Test on staging before production
10. Document any custom modifications

================================================================

Need help? Check these files:
  • INTEGRATION-GUIDE.md - Complete setup guide
  • INTEGRATION-COMPLETE.md - Integration summary
  • README.md - Project overview
  • API Documentation - http://localhost:3000/api-docs

Happy coding! 🚀
  `);
}

// Print help if requested
if (process.argv[2] === 'help' || process.argv[2] === '--help' || process.argv[2] === '-h') {
  printHelp();
} else {
  console.log('Use: node cli-reference.js help');
  console.log('Or visit http://localhost:3000 for the interactive guide');
}
