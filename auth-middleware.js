/**
 * BusinessHub Pro - Authentication Middleware
 * Handles JWT validation, user authentication, and authorization
 */

const jwt = require('jsonwebtoken');
const config = require('./config-manager');

/**
 * Verify JWT token
 */
function verifyToken(token) {
  try {
    return jwt.verify(token, config.get('jwt.secret'));
  } catch (error) {
    throw new Error(`Invalid token: ${error.message}`);
  }
}

/**
 * Generate JWT token
 */
function generateToken(payload, expiresIn = config.get('jwt.expiresIn')) {
  return jwt.sign(payload, config.get('jwt.secret'), {
    expiresIn,
    algorithm: config.get('jwt.algorithm')
  });
}

/**
 * Extract token from request
 */
function extractToken(req) {
  const authHeader = req.headers.authorization;
  
  if (!authHeader) {
    return null;
  }

  const parts = authHeader.split(' ');
  
  if (parts.length !== 2 || parts[0].toLowerCase() !== 'bearer') {
    throw new Error('Invalid authorization header format');
  }

  return parts[1];
}

/**
 * Authentication middleware
 */
function authenticate(req, res, next) {
  try {
    const token = extractToken(req);

    if (!token) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'No token provided'
      });
    }

    const decoded = verifyToken(token);
    req.user = decoded;
    next();
  } catch (error) {
    res.status(401).json({
      error: 'Unauthorized',
      message: error.message
    });
  }
}

/**
 * Optional authentication middleware (doesn't fail if no token)
 */
function optionalAuth(req, res, next) {
  try {
    const token = extractToken(req);

    if (token) {
      const decoded = verifyToken(token);
      req.user = decoded;
    }

    next();
  } catch (error) {
    console.warn('Optional auth error:', error.message);
    next();
  }
}

/**
 * Authorization middleware (check user roles)
 */
function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Authentication required'
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: 'Forbidden',
        message: `Required role: ${allowedRoles.join(' or ')}`
      });
    }

    next();
  };
}

/**
 * Owner verification middleware
 */
function verifyOwnership(req, res, next) {
  if (!req.user) {
    return res.status(401).json({
      error: 'Unauthorized',
      message: 'Authentication required'
    });
  }

  // Check if user owns the resource
  const resourceOwnerId = req.params.userId || req.params.id;
  
  if (resourceOwnerId && req.user.id !== resourceOwnerId && req.user.role !== 'admin') {
    return res.status(403).json({
      error: 'Forbidden',
      message: 'You do not have access to this resource'
    });
  }

  next();
}

/**
 * Admin only middleware
 */
const adminOnly = authorize('admin', 'super_admin');

/**
 * Tenant verification middleware (for multi-tenancy)
 */
function verifyTenant(req, res, next) {
  if (!req.user) {
    return res.status(401).json({
      error: 'Unauthorized',
      message: 'Authentication required'
    });
  }

  const requestedTenant = req.params.tenantId || req.body.tenant_id;
  
  if (requestedTenant && req.user.tenant_id !== requestedTenant && req.user.role !== 'super_admin') {
    return res.status(403).json({
      error: 'Forbidden',
      message: 'You do not have access to this tenant'
    });
  }

  req.tenant_id = requestedTenant || req.user.tenant_id;
  next();
}

/**
 * Request logging middleware
 */
function requestLogger(req, res, next) {
  const startTime = Date.now();
  
  // Log response when finished
  res.on('finish', () => {
    const duration = Date.now() - startTime;
    const logLevel = res.statusCode < 400 ? 'info' : 'warn';
    
    console.log(`[${logLevel.toUpperCase()}] ${req.method} ${req.path} ${res.statusCode} ${duration}ms`);
  });

  next();
}

/**
 * Error logging middleware
 */
function errorLogger(err, req, res, next) {
  console.error(`[ERROR] ${err.message}`, {
    path: req.path,
    method: req.method,
    stack: err.stack
  });

  next(err);
}

/**
 * Global error handler
 */
function errorHandler(err, req, res, next) {
  const status = err.status || err.statusCode || 500;
  const message = err.message || 'Internal Server Error';

  res.status(status).json({
    error: {
      status,
      message,
      ...(config.isDevelopment && { stack: err.stack })
    }
  });
}

/**
 * Create auth middleware chain
 */
function createAuthChain(...middlewares) {
  return (req, res, next) => {
    let index = 0;

    const go = (err) => {
      if (err) return next(err);
      if (index >= middlewares.length) return next();

      const middleware = middlewares[index++];
      middleware(req, res, go);
    };

    go();
  };
}

// Export middleware
module.exports = {
  verifyToken,
  generateToken,
  extractToken,
  authenticate,
  optionalAuth,
  authorize,
  adminOnly,
  verifyOwnership,
  verifyTenant,
  requestLogger,
  errorLogger,
  errorHandler,
  createAuthChain
};
