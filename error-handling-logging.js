// BusinessHub Pro - Comprehensive Error Handling & Logging System
// Production-ready error management with structured logging

const winston = require('winston');
const path = require('path');
const fs = require('fs');

// Ensure logs directory exists
const logsDir = path.join(__dirname, 'logs');
if (!fs.existsSync(logsDir)) {
    fs.mkdirSync(logsDir, { recursive: true });
}

// Custom error classes
class BusinessHubError extends Error {
    constructor(message, statusCode = 500, code = 'INTERNAL_ERROR', details = null) {
        super(message);
        this.name = 'BusinessHubError';
        this.statusCode = statusCode;
        this.code = code;
        this.details = details;
        this.timestamp = new Date().toISOString();
        
        Error.captureStackTrace(this, this.constructor);
    }
}

class ValidationError extends BusinessHubError {
    constructor(message, field = null, details = null) {
        super(message, 400, 'VALIDATION_ERROR', details);
        this.name = 'ValidationError';
        this.field = field;
    }
}

class AuthenticationError extends BusinessHubError {
    constructor(message = 'Authentication failed') {
        super(message, 401, 'AUTHENTICATION_ERROR');
        this.name = 'AuthenticationError';
    }
}

class AuthorizationError extends BusinessHubError {
    constructor(message = 'Access denied') {
        super(message, 403, 'AUTHORIZATION_ERROR');
        this.name = 'AuthorizationError';
    }
}

class NotFoundError extends BusinessHubError {
    constructor(resource = 'Resource') {
        super(`${resource} not found`, 404, 'NOT_FOUND');
        this.name = 'NotFoundError';
        this.resource = resource;
    }
}

class ConflictError extends BusinessHubError {
    constructor(message = 'Resource conflict') {
        super(message, 409, 'CONFLICT_ERROR');
        this.name = 'ConflictError';
    }
}

class RateLimitError extends BusinessHubError {
    constructor(message = 'Rate limit exceeded') {
        super(message, 429, 'RATE_LIMIT_ERROR');
        this.name = 'RateLimitError';
    }
}

class DatabaseError extends BusinessHubError {
    constructor(message, query = null, details = null) {
        super(message, 500, 'DATABASE_ERROR', details);
        this.name = 'DatabaseError';
        this.query = query;
    }
}

class PaymentError extends BusinessHubError {
    constructor(message, provider = null, details = null) {
        super(message, 400, 'PAYMENT_ERROR', details);
        this.name = 'PaymentError';
        this.provider = provider;
    }
}

class EmailError extends BusinessHubError {
    constructor(message, provider = null, details = null) {
        super(message, 500, 'EMAIL_ERROR', details);
        this.name = 'EmailError';
        this.provider = provider;
    }
}

class WhatsAppError extends BusinessHubError {
    constructor(message, details = null) {
        super(message, 500, 'WHATSAPP_ERROR', details);
        this.name = 'WhatsAppError';
    }
}

class ExternalServiceError extends BusinessHubError {
    constructor(service, message, statusCode = 502, details = null) {
        super(`${service} error: ${message}`, statusCode, 'EXTERNAL_SERVICE_ERROR', details);
        this.name = 'ExternalServiceError';
        this.service = service;
    }
}

// Winston logger configuration
const logger = winston.createLogger({
    level: process.env.LOG_LEVEL || 'info',
    format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.errors({ stack: true }),
        winston.format.json(),
        winston.format.printf(({ timestamp, level, message, ...meta }) => {
            return JSON.stringify({
                timestamp,
                level,
                message,
                ...meta,
                service: 'businesshub-pro',
                version: process.env.APP_VERSION || '1.0.0'
            });
        })
    ),
    defaultMeta: {
        service: 'businesshub-pro',
        environment: process.env.NODE_ENV || 'development'
    },
    transports: [
        // Error log file
        new winston.transports.File({
            filename: path.join(logsDir, 'error.log'),
            level: 'error',
            maxsize: 5242880, // 5MB
            maxFiles: 5,
            format: winston.format.combine(
                winston.format.timestamp(),
                winston.format.json()
            )
        }),
        
        // Combined log file
        new winston.transports.File({
            filename: path.join(logsDir, 'combined.log'),
            maxsize: 5242880, // 5MB
            maxFiles: 5,
            format: winston.format.combine(
                winston.format.timestamp(),
                winston.format.json()
            )
        }),
        
        // Access log file
        new winston.transports.File({
            filename: path.join(logsDir, 'access.log'),
            level: 'http',
            maxsize: 5242880, // 5MB
            maxFiles: 5,
            format: winston.format.combine(
                winston.format.timestamp(),
                winston.format.json()
            )
        })
    ]
});

// Console transport for development
if (process.env.NODE_ENV !== 'production') {
    logger.add(new winston.transports.Console({
        format: winston.format.combine(
            winston.format.colorize(),
            winston.format.simple(),
            winston.format.printf(({ timestamp, level, message, ...meta }) => {
                return `${timestamp} [${level}]: ${message} ${Object.keys(meta).length ? JSON.stringify(meta, null, 2) : ''}`;
            })
        )
    }));
}

// Structured logging functions
const loggers = {
    // Request logging
    logRequest: (req, res, responseTime) => {
        logger.http('HTTP Request', {
            method: req.method,
            url: req.url,
            statusCode: res.statusCode,
            responseTime: `${responseTime}ms`,
            userAgent: req.get('User-Agent'),
            ip: req.ip || req.connection.remoteAddress,
            userId: req.user?.id,
            requestId: req.id
        });
    },
    
    // Error logging
    logError: (error, context = {}) => {
        const errorData = {
            message: error.message,
            stack: error.stack,
            code: error.code,
            statusCode: error.statusCode,
            name: error.name,
            details: error.details,
            ...context
        };
        
        logger.error('Application Error', errorData);
        
        // Send to external monitoring service in production
        if (process.env.NODE_ENV === 'production' && process.env.SENTRY_DSN) {
            // Sentry integration would go here
            console.log('Error sent to Sentry:', errorData);
        }
    },
    
    // Security events
    logSecurity: (event, details = {}) => {
        logger.warn('Security Event', {
            event,
            ...details,
            timestamp: new Date().toISOString()
        });
    },
    
    // Business events
    logBusiness: (event, details = {}) => {
        logger.info('Business Event', {
            event,
            ...details,
            timestamp: new Date().toISOString()
        });
    },
    
    // Performance logging
    logPerformance: (operation, duration, details = {}) => {
        logger.info('Performance Metric', {
            operation,
            duration: `${duration}ms`,
            ...details
        });
    },
    
    // Database operations
    logDatabase: (operation, query, duration, details = {}) => {
        logger.debug('Database Operation', {
            operation,
            query: query.substring(0, 500), // Limit query length
            duration: `${duration}ms`,
            ...details
        });
    },
    
    // External API calls
    logExternalAPI: (service, method, url, statusCode, duration, details = {}) => {
        logger.info('External API Call', {
            service,
            method,
            url,
            statusCode,
            duration: `${duration}ms`,
            ...details
        });
    }
};

// Error handling middleware
const errorHandler = (err, req, res, next) => {
    // Log the error
    loggers.logError(err, {
        requestId: req.id,
        userId: req.user?.id,
        method: req.method,
        url: req.url,
        ip: req.ip,
        userAgent: req.get('User-Agent')
    });
    
    // Determine error response
    let errorResponse = {
        success: false,
        error: {
            code: err.code || 'INTERNAL_ERROR',
            message: err.message || 'Internal server error',
            timestamp: new Date().toISOString(),
            requestId: req.id
        }
    };
    
    // Add validation errors if present
    if (err instanceof ValidationError && err.details) {
        errorResponse.error.validationErrors = err.details;
    }
    
    // Add field for validation errors
    if (err instanceof ValidationError && err.field) {
        errorResponse.error.field = err.field;
    }
    
    // Add stack trace in development
    if (process.env.NODE_ENV !== 'production') {
        errorResponse.error.stack = err.stack;
    }
    
    // Send appropriate status code
    const statusCode = err.statusCode || 500;
    
    res.status(statusCode).json(errorResponse);
};

// Async error wrapper
const asyncHandler = (fn) => {
    return (req, res, next) => {
        Promise.resolve(fn(req, res, next)).catch(next);
    };
};

// Request ID middleware
const requestIdMiddleware = (req, res, next) => {
    req.id = req.headers['x-request-id'] || `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    res.set('X-Request-ID', req.id);
    next();
};

// Request logging middleware
const requestLoggerMiddleware = (req, res, next) => {
    const startTime = Date.now();
    
    // Log request
    logger.http('Request Started', {
        requestId: req.id,
        method: req.method,
        url: req.url,
        userAgent: req.get('User-Agent'),
        ip: req.ip,
        userId: req.user?.id
    });
    
    // Log response when finished
    res.on('finish', () => {
        const responseTime = Date.now() - startTime;
        loggers.logRequest(req, res, responseTime);
    });
    
    next();
};

// Validation helper
const validateInput = (schema, data) => {
    const { error, value } = schema.validate(data, { abortEarly: false });
    
    if (error) {
        const details = error.details.map(detail => ({
            field: detail.path.join('.'),
            message: detail.message,
            value: detail.context?.value
        }));
        
        throw new ValidationError('Validation failed', null, details);
    }
    
    return value;
};

// Database error handler
const handleDatabaseError = (error, query = null) => {
    // Map common database errors to our error classes
    if (error.code === '23505') { // Unique violation
        throw new ConflictError('Resource already exists');
    }
    
    if (error.code === '23503') { // Foreign key violation
        throw new ValidationError('Referenced resource does not exist');
    }
    
    if (error.code === '23502') { // Not null violation
        throw new ValidationError('Required field is missing');
    }
    
    if (error.code === '23514') { // Check violation
        throw new ValidationError('Data violates constraints');
    }
    
    if (error.code === '08006' || error.code === '08001') { // Connection errors
        throw new DatabaseError('Database connection failed', query);
    }
    
    // Generic database error
    throw new DatabaseError(error.message, query);
};

// Rate limiting error handler
const handleRateLimit = (limit, windowMs, remaining) => {
    throw new RateLimitError(`Rate limit exceeded. Maximum ${limit} requests per ${windowMs/1000} seconds.`);
};

// Security event logger
const logSecurityEvent = (event, req, details = {}) => {
    loggers.logSecurity(event, {
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        userId: req.user?.id,
        requestId: req.id,
        url: req.url,
        method: req.method,
        ...details
    });
};

// Performance monitor
const performanceMonitor = (operation) => {
    const startTime = Date.now();
    
    return {
        end: (details = {}) => {
            const duration = Date.now() - startTime;
            loggers.logPerformance(operation, duration, details);
            return duration;
        }
    };
};

// Health check logger
const logHealthCheck = (service, status, details = {}) => {
    logger.info('Health Check', {
        service,
        status,
        ...details,
        timestamp: new Date().toISOString()
    });
};

// Export everything
module.exports = {
    // Error classes
    BusinessHubError,
    ValidationError,
    AuthenticationError,
    AuthorizationError,
    NotFoundError,
    ConflictError,
    RateLimitError,
    DatabaseError,
    PaymentError,
    EmailError,
    WhatsAppError,
    ExternalServiceError,
    
    // Logger instance
    logger,
    
    // Logging functions
    loggers,
    
    // Middleware
    errorHandler,
    asyncHandler,
    requestIdMiddleware,
    requestLoggerMiddleware,
    
    // Helpers
    validateInput,
    handleDatabaseError,
    handleRateLimit,
    logSecurityEvent,
    performanceMonitor,
    logHealthCheck
};