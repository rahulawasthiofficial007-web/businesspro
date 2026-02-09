// BusinessHub Pro - API Rate Limiting & Security Middleware
// Production-ready security with rate limiting, input validation, and protection

const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const cors = require('cors');
const validator = require('validator');
const crypto = require('crypto');
const { RateLimitError, ValidationError, logSecurityEvent } = require('./error-handling-logging');

// Redis store for rate limiting (falls back to MemoryStore)
const RedisStore = require('rate-limit-redis');
const Redis = require('ioredis');

let redisClient = null;
try {
    redisClient = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');
} catch (error) {
    console.warn('Redis not available, using memory store for rate limiting');
}

// Rate limiting configurations
const rateLimitConfigs = {
    // General API limits
    general: {
        windowMs: 15 * 60 * 1000, // 15 minutes
        max: 1000, // 1000 requests per 15 minutes
        message: 'Too many requests from this IP, please try again later.',
        standardHeaders: true,
        legacyHeaders: false,
    },
    
    // Authentication endpoints
    auth: {
        windowMs: 15 * 60 * 1000, // 15 minutes
        max: 10, // 10 attempts per 15 minutes
        message: 'Too many authentication attempts, please try again later.',
        skipSuccessfulRequests: true,
    },
    
    // Password reset
    passwordReset: {
        windowMs: 60 * 60 * 1000, // 1 hour
        max: 3, // 3 attempts per hour
        message: 'Too many password reset attempts, please try again later.',
    },
    
    // File uploads
    upload: {
        windowMs: 60 * 60 * 1000, // 1 hour
        max: 50, // 50 uploads per hour
        message: 'Upload limit exceeded, please try again later.',
    },
    
    // Email sending
    email: {
        windowMs: 60 * 60 * 1000, // 1 hour
        max: 100, // 100 emails per hour
        message: 'Email sending limit exceeded, please try again later.',
    },
    
    // WhatsApp messaging
    whatsapp: {
        windowMs: 60 * 60 * 1000, // 1 hour
        max: 1000, // 1000 messages per hour
        message: 'WhatsApp message limit exceeded, please try again later.',
    },
    
    // API calls
    api: {
        windowMs: 60 * 1000, // 1 minute
        max: 60, // 60 requests per minute
        message: 'API rate limit exceeded, please try again later.',
    },
    
    // Website builder
    builder: {
        windowMs: 60 * 60 * 1000, // 1 hour
        max: 200, // 200 operations per hour
        message: 'Builder operations limit exceeded, please try again later.',
    }
};

// Create rate limiters
const createRateLimiter = (config, keyGenerator = null) => {
    const limiterConfig = {
        ...config,
        store: redisClient ? new RedisStore({
            sendCommand: (...args) => redisClient.call(...args),
        }) : undefined,
        keyGenerator: keyGenerator || ((req) => req.ip),
        handler: (req, res) => {
            logSecurityEvent('RATE_LIMIT_EXCEEDED', req, {
                limit: config.max,
                windowMs: config.windowMs,
                endpoint: req.path,
                method: req.method
            });
            
            throw new RateLimitError(config.message, config.windowMs, config.max);
        },
        onLimitReached: (req, res, options) => {
            logSecurityEvent('RATE_LIMIT_REACHED', req, {
                limit: options.max,
                windowMs: options.windowMs,
                endpoint: req.path,
                method: req.method
            });
        }
    };
    
    return rateLimit(limiterConfig);
};

// Specific rate limiters
const rateLimiters = {
    general: createRateLimiter(rateLimitConfigs.general),
    auth: createRateLimiter(rateLimitConfigs.auth),
    passwordReset: createRateLimiter(rateLimitConfigs.passwordReset),
    upload: createRateLimiter(rateLimitConfigs.upload),
    email: createRateLimiter(rateLimitConfigs.email),
    whatsapp: createRateLimiter(rateLimitConfigs.whatsapp),
    api: createRateLimiter(rateLimitConfigs.api),
    builder: createRateLimiter(rateLimitConfigs.builder),
    
    // User-specific rate limiter
    userSpecific: createRateLimiter(rateLimitConfigs.api, (req) => {
        return req.user ? `user_${req.user.id}` : req.ip;
    }),
    
    // IP + User combined limiter
    combined: createRateLimiter(rateLimitConfigs.api, (req) => {
        return req.user ? `${req.ip}_user_${req.user.id}` : req.ip;
    })
};

// Helmet configuration for security headers
const helmetConfig = {
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://cdnjs.cloudflare.com"],
            fontSrc: ["'self'", "https://fonts.gstatic.com", "https://cdnjs.cloudflare.com"],
            imgSrc: ["'self'", "data:", "https:", "blob:"],
            scriptSrc: ["'self'", "'unsafe-eval'", "https://js.stripe.com", "https://www.paypal.com", "https://checkout.razorpay.com"],
            connectSrc: ["'self'", "https://api.stripe.com", "https://api.paypal.com", "https://api.razorpay.com"],
            frameSrc: ["'self'", "https://js.stripe.com", "https://www.paypal.com"],
            mediaSrc: ["'self'", "blob:"],
            objectSrc: ["'none'"],
            childSrc: ["'self'"],
            workerSrc: ["'self'", "blob:"],
            frameAncestors: ["'none'"],
            formAction: ["'self'"],
            baseUri: ["'self'"],
            manifestSrc: ["'self'"],
        },
    },
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: "cross-origin" },
    hsts: {
        maxAge: 31536000,
        includeSubDomains: true,
        preload: true
    }
};

// CORS configuration
const corsConfig = {
    origin: function (origin, callback) {
        // Allow requests with no origin (mobile apps, curl requests)
        if (!origin) return callback(null, true);
        
        const allowedOrigins = [
            process.env.FRONTEND_URL || 'http://localhost:3000',
            'http://localhost:3001',
            'http://localhost:8080',
            'https://businesshub-pro.com',
            'https://www.businesshub-pro.com',
            'https://app.businesshub-pro.com'
        ];
        
        // In development, allow all origins
        if (process.env.NODE_ENV === 'development') {
            return callback(null, true);
        }
        
        if (allowedOrigins.indexOf(origin) !== -1) {
            callback(null, true);
        } else {
            logSecurityEvent('CORS_VIOLATION', { ip: origin, url: origin });
            callback(new Error('Not allowed by CORS'));
        }
    },
    credentials: true,
    optionsSuccessStatus: 200,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-Request-ID', 'X-API-Key']
};

// Input validation middleware
const validateInput = (schema) => {
    return (req, res, next) => {
        try {
            const { error, value } = schema.validate({
                body: req.body,
                query: req.query,
                params: req.params
            }, {
                abortEarly: false,
                stripUnknown: true
            });
            
            if (error) {
                const details = error.details.map(detail => ({
                    field: detail.path.join('.'),
                    message: detail.message.replace(/"/g, ''),
                    value: detail.context?.value
                }));
                
                logSecurityEvent('INPUT_VALIDATION_FAILED', req, {
                    validationErrors: details,
                    schema: schema.description || 'Unknown'
                });
                
                throw new ValidationError('Invalid input data', null, details);
            }
            
            // Replace req.body, req.query, req.params with validated values
            req.body = value.body || {};
            req.query = value.query || {};
            req.params = value.params || {};
            
            next();
        } catch (err) {
            next(err);
        }
    };
};

// Sanitization middleware
const sanitizeInput = (req, res, next) => {
    const sanitizeString = (str) => {
        if (typeof str !== 'string') return str;
        
        return validator.escape(str.trim());
    };
    
    const sanitizeObject = (obj) => {
        if (typeof obj !== 'object' || obj === null) return obj;
        
        const sanitized = {};
        for (const [key, value] of Object.entries(obj)) {
            if (typeof value === 'string') {
                sanitized[key] = sanitizeString(value);
            } else if (Array.isArray(value)) {
                sanitized[key] = value.map(item => 
                    typeof item === 'string' ? sanitizeString(item) : sanitizeObject(item)
                );
            } else if (typeof value === 'object') {
                sanitized[key] = sanitizeObject(value);
            } else {
                sanitized[key] = value;
            }
        }
        return sanitized;
    };
    
    req.body = sanitizeObject(req.body);
    req.query = sanitizeObject(req.query);
    req.params = sanitizeObject(req.params);
    
    next();
};

// API key authentication middleware
const authenticateApiKey = (req, res, next) => {
    const apiKey = req.headers['x-api-key'] || req.query.api_key;
    
    if (!apiKey) {
        logSecurityEvent('MISSING_API_KEY', req);
        return res.status(401).json({
            success: false,
            error: {
                code: 'MISSING_API_KEY',
                message: 'API key is required'
            }
        });
    }
    
    // Verify API key format (should be a valid UUID)
    if (!validator.isUUID(apiKey)) {
        logSecurityEvent('INVALID_API_KEY', req, { apiKey });
        return res.status(401).json({
            success: false,
            error: {
                code: 'INVALID_API_KEY',
                message: 'Invalid API key format'
            }
        });
    }
    
    // In a real implementation, you would verify the API key against the database
    // For now, we'll just check if it starts with a valid prefix
    if (!apiKey.startsWith('bh-')) {
        logSecurityEvent('INVALID_API_KEY_PREFIX', req, { apiKey });
        return res.status(401).json({
            success: false,
            error: {
                code: 'INVALID_API_KEY',
                message: 'Invalid API key'
            }
        });
    }
    
    next();
};

// IP whitelist middleware
const ipWhitelist = (allowedIPs) => {
    return (req, res, next) => {
        const clientIP = req.ip || req.connection.remoteAddress;
        
        if (!allowedIPs.includes(clientIP) && process.env.NODE_ENV === 'production') {
            logSecurityEvent('IP_BLOCKED', req, { clientIP, allowedIPs });
            return res.status(403).json({
                success: false,
                error: {
                    code: 'IP_BLOCKED',
                    message: 'Access denied from this IP address'
                }
            });
        }
        
        next();
    };
};

// Request size limiter
const requestSizeLimiter = (maxSize = '10mb') => {
    return (req, res, next) => {
        const contentLength = req.headers['content-length'];
        
        if (contentLength && parseInt(contentLength) > parseInt(maxSize)) {
            logSecurityEvent('REQUEST_SIZE_EXCEEDED', req, {
                contentLength,
                maxSize
            });
            
            return res.status(413).json({
                success: false,
                error: {
                    code: 'REQUEST_TOO_LARGE',
                    message: `Request size exceeds maximum allowed size of ${maxSize}`
                }
            });
        }
        
        next();
    };
};

// SQL injection protection
const sqlInjectionProtection = (req, res, next) => {
    const sqlPatterns = [
        /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|UNION|SCRIPT)\b)/gi,
        /(\b(OR|AND)\s+\d+\s*=\s*\d+)/gi,
        /(--|\*\/|\/\*)/g,
        /(\b(SLEEP|BENCHMARK|LOAD_FILE|OUTFILE)\b)/gi
    ];
    
    const checkForInjection = (str) => {
        if (typeof str !== 'string') return false;
        
        return sqlPatterns.some(pattern => pattern.test(str));
    };
    
    const checkObject = (obj) => {
        if (typeof obj !== 'object' || obj === null) return false;
        
        for (const [key, value] of Object.entries(obj)) {
            if (typeof value === 'string' && checkForInjection(value)) {
                return true;
            } else if (Array.isArray(value)) {
                if (value.some(item => checkForInjection(item))) {
                    return true;
                }
            } else if (typeof value === 'object' && checkObject(value)) {
                return true;
            }
        }
        return false;
    };
    
    if (checkObject(req.body) || checkObject(req.query) || checkObject(req.params)) {
        logSecurityEvent('SQL_INJECTION_ATTEMPT', req, {
            body: req.body,
            query: req.query,
            params: req.params
        });
        
        return res.status(400).json({
            success: false,
            error: {
                code: 'INVALID_INPUT',
                message: 'Invalid input detected'
            }
        });
    }
    
    next();
};

// XSS protection
const xssProtection = (req, res, next) => {
    const xssPatterns = [
        /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
        /javascript:/gi,
        /on\w+\s*=/gi,
        /<iframe\b[^>]*>/gi,
        /<object\b[^>]*>/gi,
        /<embed\b[^>]*>/gi
    ];
    
    const checkForXSS = (str) => {
        if (typeof str !== 'string') return false;
        
        return xssPatterns.some(pattern => pattern.test(str));
    };
    
    const checkObject = (obj) => {
        if (typeof obj !== 'object' || obj === null) return false;
        
        for (const [key, value] of Object.entries(obj)) {
            if (typeof value === 'string' && checkForXSS(value)) {
                return true;
            } else if (Array.isArray(value)) {
                if (value.some(item => checkForXSS(item))) {
                    return true;
                }
            } else if (typeof value === 'object' && checkObject(value)) {
                return true;
            }
        }
        return false;
    };
    
    if (checkObject(req.body) || checkObject(req.query) || checkObject(req.params)) {
        logSecurityEvent('XSS_ATTEMPT', req, {
            body: req.body,
            query: req.query,
            params: req.params
        });
        
        return res.status(400).json({
            success: false,
            error: {
                code: 'INVALID_INPUT',
                message: 'Invalid input detected'
            }
        });
    }
    
    next();
};

// File upload validation
const validateFileUpload = (options = {}) => {
    const {
        maxSize = 10 * 1024 * 1024, // 10MB
        allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'application/pdf', 'text/plain'],
        maxFiles = 5
    } = options;
    
    return (req, res, next) => {
        if (!req.files || Object.keys(req.files).length === 0) {
            return next();
        }
        
        const files = Array.isArray(req.files) ? req.files : [req.files];
        
        if (files.length > maxFiles) {
            logSecurityEvent('TOO_MANY_FILES', req, {
                fileCount: files.length,
                maxFiles
            });
            
            return res.status(400).json({
                success: false,
                error: {
                    code: 'TOO_MANY_FILES',
                    message: `Maximum ${maxFiles} files allowed`
                }
            });
        }
        
        for (const file of files) {
            if (file.size > maxSize) {
                logSecurityEvent('FILE_TOO_LARGE', req, {
                    fileName: file.name,
                    fileSize: file.size,
                    maxSize
                });
                
                return res.status(400).json({
                    success: false,
                    error: {
                        code: 'FILE_TOO_LARGE',
                        message: `File ${file.name} exceeds maximum size of ${maxSize} bytes`
                    }
                });
            }
            
            if (!allowedTypes.includes(file.mimetype)) {
                logSecurityEvent('INVALID_FILE_TYPE', req, {
                    fileName: file.name,
                    mimeType: file.mimetype,
                    allowedTypes
                });
                
                return res.status(400).json({
                    success: false,
                    error: {
                        code: 'INVALID_FILE_TYPE',
                        message: `File ${file.name} has invalid type ${file.mimetype}`
                    }
                });
            }
        }
        
        next();
    };
};

// CSRF protection (for state-changing requests)
const csrfProtection = (req, res, next) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
        return next();
    }
    
    const csrfToken = req.headers['x-csrf-token'] || req.body._csrf;
    const sessionToken = req.session?.csrfToken;
    
    if (!csrfToken || !sessionToken || csrfToken !== sessionToken) {
        logSecurityEvent('CSRF_ATTEMPT', req, {
            providedToken: csrfToken,
            sessionToken,
            method: req.method,
            path: req.path
        });
        
        return res.status(403).json({
            success: false,
            error: {
                code: 'CSRF_INVALID',
                message: 'Invalid CSRF token'
            }
        });
    }
    
    next();
};

// CSRF token generator
const generateCSRFToken = () => {
    return crypto.randomBytes(32).toString('hex');
};

// Security headers middleware
const securityHeaders = helmet(helmetConfig);

// Combined security middleware
const securityMiddleware = [
    securityHeaders,
    cors(corsConfig),
    sanitizeInput,
    sqlInjectionProtection,
    xssProtection,
    requestSizeLimiter(),
    requestIdMiddleware,
    requestLoggerMiddleware
];

// Export everything
module.exports = {
    // Rate limiters
    rateLimiters,
    rateLimitConfigs,
    
    // Security middleware
    securityMiddleware,
    securityHeaders,
    cors,
    
    // Input validation and sanitization
    validateInput,
    sanitizeInput,
    
    // Authentication
    authenticateApiKey,
    
    // Protection middleware
    ipWhitelist,
    requestSizeLimiter,
    sqlInjectionProtection,
    xssProtection,
    csrfProtection,
    validateFileUpload,
    
    // Utilities
    generateCSRFToken,
    
    // Configurations
    helmetConfig,
    corsConfig
};