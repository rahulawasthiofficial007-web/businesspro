/**
 * BusinessHub Pro - Configuration Manager
 * Centralized configuration for all services and modules
 */

const dotenv = require('dotenv');
const path = require('path');
const fs = require('fs');

// Load environment variables
dotenv.config();

/**
 * Configuration object
 */
const config = {
  // Environment
  env: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  isDevelopment: process.env.NODE_ENV === 'development',

  // Server
  server: {
    port: process.env.PORT || 3000,
    host: process.env.HOST || '0.0.0.0',
    apiUrl: process.env.API_URL || 'http://localhost:3000',
    corsOrigin: process.env.CORS_ORIGIN || '*'
  },

  // Database
  database: {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    database: process.env.DB_NAME || 'businesshub_pro',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'password123',
    max: process.env.DB_POOL_SIZE || 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
    ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false
  },

  // Redis Cache
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: process.env.REDIS_PORT || 6379,
    password: process.env.REDIS_PASSWORD || undefined,
    db: process.env.REDIS_DB || 0,
    retryStrategy: (times) => Math.min(times * 50, 2000)
  },

  // JWT
  jwt: {
    secret: process.env.JWT_SECRET || 'your-secret-key-change-in-production',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    algorithm: 'HS256'
  },

  // Email Configuration
  email: {
    provider: process.env.EMAIL_PROVIDER || 'sendgrid',
    sendgrid: {
      apiKey: process.env.SENDGRID_API_KEY || ''
    },
    smtp: {
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: process.env.SMTP_PORT || 587,
      secure: process.env.SMTP_SECURE === 'true',
      user: process.env.SMTP_USER || '',
      password: process.env.SMTP_PASSWORD || ''
    },
    from: process.env.EMAIL_FROM || 'noreply@businesshubpro.com',
    fromName: process.env.EMAIL_FROM_NAME || 'BusinessHub Pro'
  },

  // Payment Gateways
  payments: {
    stripe: {
      secretKey: process.env.STRIPE_SECRET_KEY || '',
      publicKey: process.env.STRIPE_PUBLIC_KEY || '',
      webhookSecret: process.env.STRIPE_WEBHOOK_SECRET || ''
    },
    paypal: {
      clientId: process.env.PAYPAL_CLIENT_ID || '',
      clientSecret: process.env.PAYPAL_CLIENT_SECRET || '',
      mode: process.env.PAYPAL_MODE || 'sandbox'
    },
    razorpay: {
      keyId: process.env.RAZORPAY_KEY_ID || '',
      keySecret: process.env.RAZORPAY_KEY_SECRET || ''
    }
  },

  // WhatsApp
  whatsapp: {
    apiUrl: process.env.WHATSAPP_API_URL || 'https://graph.instagram.com/v18.0',
    phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID || '',
    accessToken: process.env.WHATSAPP_ACCESS_TOKEN || '',
    businessAccountId: process.env.WHATSAPP_BUSINESS_ACCOUNT_ID || '',
    verifyToken: process.env.WHATSAPP_VERIFY_TOKEN || 'businesshub_pro_webhook'
  },

  // Social Media
  socialMedia: {
    facebook: {
      appId: process.env.FACEBOOK_APP_ID || '',
      appSecret: process.env.FACEBOOK_APP_SECRET || ''
    },
    instagram: {
      accessToken: process.env.INSTAGRAM_ACCESS_TOKEN || '',
      businessAccountId: process.env.INSTAGRAM_BUSINESS_ACCOUNT_ID || ''
    },
    google: {
      apiKey: process.env.GOOGLE_API_KEY || '',
      clientId: process.env.GOOGLE_CLIENT_ID || '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || ''
    }
  },

  // File Upload
  upload: {
    path: process.env.UPLOAD_PATH || 'uploads',
    maxFileSize: process.env.MAX_FILE_SIZE || 10 * 1024 * 1024, // 10MB
    allowedTypes: ['image/jpeg', 'image/png', 'image/gif', 'application/pdf', 'application/msword'],
    allowedExtensions: ['.jpg', '.jpeg', '.png', '.gif', '.pdf', '.doc', '.docx']
  },

  // Logging
  logging: {
    level: process.env.LOG_LEVEL || 'info',
    format: process.env.LOG_FORMAT || 'json',
    dir: process.env.LOG_DIR || 'logs'
  },

  // Security
  security: {
    saltRounds: 10,
    rateLimitWindowMs: 15 * 60 * 1000, // 15 minutes
    rateLimitMaxRequests: 100,
    requestTimeoutMs: 30000
  },

  // Services Configuration
  services: {
    crm: {
      enabled: true,
      timeout: 5000
    },
    emailMarketing: {
      enabled: true,
      timeout: 10000,
      batchSize: 100
    },
    paymentGateway: {
      enabled: true,
      timeout: 15000
    },
    whatsapp: {
      enabled: true,
      timeout: 10000
    },
    lms: {
      enabled: true,
      timeout: 5000
    },
    erp: {
      enabled: true,
      timeout: 5000
    },
    analytics: {
      enabled: true,
      timeout: 10000,
      batchSize: 1000
    },
    affiliate: {
      enabled: true,
      timeout: 5000
    },
    socialMedia: {
      enabled: true,
      timeout: 10000
    }
  },

  // Feature Flags
  features: {
    multiTenancy: process.env.MULTI_TENANCY === 'true',
    apiRateLimit: process.env.API_RATE_LIMIT !== 'false',
    advancedAnalytics: process.env.ADVANCED_ANALYTICS !== 'false',
    webhookSupport: process.env.WEBHOOK_SUPPORT !== 'false',
    backgroundJobs: process.env.BACKGROUND_JOBS !== 'false'
  }
};

/**
 * Validate critical configuration
 */
function validateConfig() {
  const errors = [];

  if (config.isProduction) {
    if (config.jwt.secret === 'your-secret-key-change-in-production') {
      errors.push('JWT_SECRET must be changed in production');
    }
    if (!config.database.password) {
      errors.push('Database password is required in production');
    }
    if (!config.email.sendgrid.apiKey && !config.email.smtp.host) {
      errors.push('Email configuration is required in production');
    }
  }

  if (errors.length > 0) {
    console.error('❌ Configuration validation failed:');
    errors.forEach(err => console.error(`  - ${err}`));
    if (config.isProduction) {
      process.exit(1);
    }
  }

  console.log('✅ Configuration validated');
}

/**
 * Get configuration value with fallback
 */
function get(key, defaultValue) {
  const keys = key.split('.');
  let value = config;

  for (const k of keys) {
    value = value?.[k];
  }

  return value ?? defaultValue;
}

/**
 * Set configuration value
 */
function set(key, value) {
  const keys = key.split('.');
  let obj = config;

  for (let i = 0; i < keys.length - 1; i++) {
    obj = obj[keys[i]];
  }

  obj[keys[keys.length - 1]] = value;
}

/**
 * Get all configuration
 */
function getAll() {
  return { ...config };
}

/**
 * Get service configuration
 */
function getServiceConfig(serviceName) {
  return config.services[serviceName] || { enabled: false };
}

/**
 * Check if service is enabled
 */
function isServiceEnabled(serviceName) {
  return config.services[serviceName]?.enabled ?? false;
}

/**
 * Check if feature is enabled
 */
function isFeatureEnabled(featureName) {
  return config.features[featureName] ?? false;
}

// Validate on load
validateConfig();

// Export functions
module.exports = {
  config,
  get,
  set,
  getAll,
  getServiceConfig,
  isServiceEnabled,
  isFeatureEnabled,
  validateConfig
};
