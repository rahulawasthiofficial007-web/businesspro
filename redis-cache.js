// BusinessHub Pro - Redis Caching Layer
// Advanced caching system with Redis for performance optimization

const Redis = require('ioredis');
const { logger } = require('./error-handling-logging');

// Redis configuration
const redisConfig = {
    host: process.env.REDIS_HOST || 'localhost',
    port: process.env.REDIS_PORT || 6379,
    password: process.env.REDIS_PASSWORD,
    db: process.env.REDIS_DB || 0,
    retryDelayOnFailover: 100,
    maxRetriesPerRequest: 3,
    lazyConnect: true,
    keepAlive: 30000,
    family: 4,
    keyPrefix: 'businesshub:',
    connectTimeout: 10000,
    commandTimeout: 5000,
    enableReadyCheck: true,
    maxMemoryPolicy: 'allkeys-lru',
    // Clustering configuration
    cluster: [
        {
            host: process.env.REDIS_CLUSTER_HOST_1 || 'localhost',
            port: process.env.REDIS_CLUSTER_PORT_1 || 7000
        },
        {
            host: process.env.REDIS_CLUSTER_HOST_2 || 'localhost',
            port: process.env.REDIS_CLUSTER_PORT_2 || 7001
        },
        {
            host: process.env.REDIS_CLUSTER_HOST_3 || 'localhost',
            port: process.env.REDIS_CLUSTER_PORT_3 || 7002
        }
    ]
};

// Create Redis client
let redisClient;

if (process.env.REDIS_MODE === 'cluster') {
    redisClient = new Redis.Cluster(redisConfig.cluster, {
        redisOptions: {
            password: redisConfig.password,
            keyPrefix: redisConfig.keyPrefix
        }
    });
} else {
    redisClient = new Redis({
        host: redisConfig.host,
        port: redisConfig.port,
        password: redisConfig.password,
        db: redisConfig.db,
        keyPrefix: redisConfig.keyPrefix,
        retryDelayOnFailover: redisConfig.retryDelayOnFailover,
        maxRetriesPerRequest: redisConfig.maxRetriesPerRequest,
        lazyConnect: redisConfig.lazyConnect,
        keepAlive: redisConfig.keepAlive,
        family: redisConfig.family,
        connectTimeout: redisConfig.connectTimeout,
        commandTimeout: redisConfig.commandTimeout,
        enableReadyCheck: redisConfig.enableReadyCheck
    });
}

// Cache configuration
const CACHE_CONFIG = {
    // Default TTL in seconds
    defaultTTL: 3600, // 1 hour
    
    // Module-specific TTL
    user: 1800, // 30 minutes
    websites: 900, // 15 minutes
    crm: 600, // 10 minutes
    email: 1800, // 30 minutes
    payments: 300, // 5 minutes
    whatsapp: 600, // 10 minutes
    lms: 1200, // 20 minutes
    analytics: 300, // 5 minutes
    templates: 7200, // 2 hours
    settings: 3600, // 1 hour
    sessions: 86400, // 24 hours
    
    // Cache key patterns
    patterns: {
        user: 'user:{userId}',
        userByEmail: 'user:email:{email}',
        userWebsites: 'user:{userId}:websites',
        website: 'website:{websiteId}',
        websiteByDomain: 'website:domain:{domain}',
        crmContacts: 'crm:{userId}:contacts',
        crmContact: 'crm:contact:{contactId}',
        emailCampaigns: 'email:{userId}:campaigns',
        emailCampaign: 'email:campaign:{campaignId}',
        paymentIntents: 'payments:{userId}:intents',
        whatsappMessages: 'whatsapp:{userId}:messages',
        lmsCourses: 'lms:{userId}:courses',
        lmsCourse: 'lms:course:{courseId}',
        analyticsEvents: 'analytics:{userId}:events',
        analyticsDashboard: 'analytics:{userId}:dashboard',
        template: 'template:{templateId}',
        templatesByCategory: 'templates:category:{category}',
        userSettings: 'settings:{userId}',
        userPlan: 'plan:{userId}',
        apiKeys: 'api:{userId}:keys',
        rateLimit: 'ratelimit:{identifier}',
        session: 'session:{sessionId}'
    }
};

// Cache management class
class CacheManager {
    constructor(client, config) {
        this.client = client;
        this.config = config;
        this.hitCount = 0;
        this.missCount = 0;
        this.errorCount = 0;
        
        // Setup event listeners
        this.setupEventListeners();
    }
    
    setupEventListeners() {
        this.client.on('connect', () => {
            logger.info('Redis client connected');
        });
        
        this.client.on('ready', () => {
            logger.info('Redis client ready');
        });
        
        this.client.on('error', (error) => {
            this.errorCount++;
            logger.error('Redis client error:', error);
        });
        
        this.client.on('close', () => {
            logger.warn('Redis client connection closed');
        });
        
        this.client.on('reconnecting', () => {
            logger.info('Redis client reconnecting');
        });
    }
    
    // Generate cache key
    generateKey(pattern, params) {
        let key = this.config.patterns[pattern];
        
        if (!key) {
            throw new Error(`Unknown cache pattern: ${pattern}`);
        }
        
        // Replace placeholders with actual values
        for (const [param, value] of Object.entries(params)) {
            key = key.replace(`{${param}}`, value);
        }
        
        return key;
    }
    
    // Set cache value
    async set(pattern, params, value, customTTL = null) {
        const key = this.generateKey(pattern, params);
        const ttl = customTTL || this.config[pattern] || this.config.defaultTTL;
        
        try {
            const serializedValue = JSON.stringify({
                data: value,
                timestamp: Date.now(),
                ttl
            });
            
            await this.client.setex(key, ttl, serializedValue);
            return true;
        } catch (error) {
            this.errorCount++;
            logger.error('Cache set error:', { key, error: error.message });
            return false;
        }
    }
    
    // Get cache value
    async get(pattern, params) {
        const key = this.generateKey(pattern, params);
        
        try {
            const cached = await this.client.get(key);
            
            if (cached) {
                const { data, timestamp, ttl } = JSON.parse(cached);
                
                // Check if cache is still valid
                if (Date.now() - timestamp < (ttl * 1000)) {
                    this.hitCount++;
                    return data;
                } else {
                    // Cache expired, delete it
                    await this.client.del(key);
                }
            }
            
            this.missCount++;
            return null;
        } catch (error) {
            this.errorCount++;
            logger.error('Cache get error:', { key, error: error.message });
            return null;
        }
    }
    
    // Delete cache value
    async delete(pattern, params) {
        const key = this.generateKey(pattern, params);
        
        try {
            await this.client.del(key);
            return true;
        } catch (error) {
            this.errorCount++;
            logger.error('Cache delete error:', { key, error: error.message });
            return false;
        }
    }
    
    // Clear cache by pattern
    async clearPattern(pattern) {
        try {
            const keys = await this.client.keys(`${this.config.keyPrefix}*${pattern}*`);
            if (keys.length > 0) {
                await this.client.del(...keys);
            }
            return keys.length;
        } catch (error) {
            this.errorCount++;
            logger.error('Cache clear pattern error:', { pattern, error: error.message });
            return 0;
        }
    }
    
    // Set multiple values (mset)
    async mset(keyValues, ttl = null) {
        try {
            const pipeline = this.client.pipeline();
            
            for (const { pattern, params, value, customTTL } of keyValues) {
                const key = this.generateKey(pattern, params);
                const finalTTL = customTTL || ttl || this.config[pattern] || this.config.defaultTTL;
                const serializedValue = JSON.stringify({
                    data: value,
                    timestamp: Date.now(),
                    ttl: finalTTL
                });
                
                pipeline.setex(key, finalTTL, serializedValue);
            }
            
            await pipeline.exec();
            return true;
        } catch (error) {
            this.errorCount++;
            logger.error('Cache mset error:', error);
            return false;
        }
    }
    
    // Get multiple values (mget)
    async mget(patternsAndParams) {
        try {
            const keys = patternsAndParams.map(({ pattern, params }) => 
                this.generateKey(pattern, params)
            );
            
            const values = await this.client.mget(...keys);
            const results = [];
            
            for (let i = 0; i < values.length; i++) {
                const cached = values[i];
                
                if (cached) {
                    const { data, timestamp, ttl } = JSON.parse(cached);
                    
                    if (Date.now() - timestamp < (ttl * 1000)) {
                        this.hitCount++;
                        results.push(data);
                    } else {
                        await this.client.del(keys[i]);
                        results.push(null);
                    }
                } else {
                    this.missCount++;
                    results.push(null);
                }
            }
            
            return results;
        } catch (error) {
            this.errorCount++;
            logger.error('Cache mget error:', error);
            return new Array(patternsAndParams.length).fill(null);
        }
    }
    
    // Increment counter
    async increment(pattern, params, amount = 1) {
        const key = this.generateKey(pattern, params);
        
        try {
            return await this.client.incrby(key, amount);
        } catch (error) {
            this.errorCount++;
            logger.error('Cache increment error:', { key, error: error.message });
            return null;
        }
    }
    
    // Decrement counter
    async decrement(pattern, params, amount = 1) {
        const key = this.generateKey(pattern, params);
        
        try {
            return await this.client.decrby(key, amount);
        } catch (error) {
            this.errorCount++;
            logger.error('Cache decrement error:', { key, error: error.message });
            return null;
        }
    }
    
    // Check if key exists
    async exists(pattern, params) {
        const key = this.generateKey(pattern, params);
        
        try {
            return await this.client.exists(key);
        } catch (error) {
            this.errorCount++;
            logger.error('Cache exists error:', { key, error: error.message });
            return false;
        }
    }
    
    // Set key with expiration
    async expire(pattern, params, ttl) {
        const key = this.generateKey(pattern, params);
        
        try {
            return await this.client.expire(key, ttl);
        } catch (error) {
            this.errorCount++;
            logger.error('Cache expire error:', { key, error: error.message });
            return false;
        }
    }
    
    // Get key TTL
    async ttl(pattern, params) {
        const key = this.generateKey(pattern, params);
        
        try {
            return await this.client.ttl(key);
        } catch (error) {
            this.errorCount++;
            logger.error('Cache TTL error:', { key, error: error.message });
            return -1;
        }
    }
    
    // Get cache statistics
    getStats() {
        const total = this.hitCount + this.missCount;
        const hitRate = total > 0 ? (this.hitCount / total) * 100 : 0;
        
        return {
            hitCount: this.hitCount,
            missCount: this.missCount,
            errorCount: this.errorCount,
            hitRate: `${hitRate.toFixed(2)}%`,
            totalRequests: total
        };
    }
    
    // Reset statistics
    resetStats() {
        this.hitCount = 0;
        this.missCount = 0;
        this.errorCount = 0;
    }
    
    // Health check
    async healthCheck() {
        try {
            const start = Date.now();
            await this.client.ping();
            const latency = Date.now() - start;
            
            return {
                status: 'healthy',
                latency: `${latency}ms`,
                connected: this.client.status === 'ready'
            };
        } catch (error) {
            return {
                status: 'unhealthy',
                error: error.message,
                connected: false
            };
        }
    }
}

// Create cache manager instance
const cache = new CacheManager(redisClient, CACHE_CONFIG);

// Cache middleware factory
const cacheMiddleware = (pattern, paramGetter = null, ttl = null) => {
    return async (req, res, next) => {
        try {
            // Generate cache key parameters
            let params = {};
            
            if (paramGetter) {
                params = paramGetter(req);
            } else {
                // Default parameter extraction
                if (req.user && req.user.id) {
                    params.userId = req.user.id;
                }
                if (req.params.id) {
                    const idParam = Object.keys(req.params).find(key => key.includes('id'));
                    if (idParam) {
                        params[`${idParam.replace('Id', '')}Id`] = req.params[idParam];
                    }
                }
                if (req.query.domain) {
                    params.domain = req.query.domain;
                }
                if (req.query.email) {
                    params.email = req.query.email;
                }
            }
            
            // Try to get from cache
            const cachedData = await cache.get(pattern, params);
            
            if (cachedData) {
                // Cache hit
                res.set('X-Cache', 'HIT');
                return res.json({
                    success: true,
                    data: cachedData,
                    cached: true
                });
            }
            
            // Cache miss, continue to next middleware
            res.set('X-Cache', 'MISS');
            
            // Override res.json to cache the response
            const originalJson = res.json;
            res.json = function(data) {
                // Only cache successful responses
                if (data.success && data.data) {
                    cache.set(pattern, params, data.data, ttl);
                }
                
                return originalJson.call(this, data);
            };
            
            next();
        } catch (error) {
            logger.error('Cache middleware error:', error);
            next();
        }
    };
};

// Cache invalidation middleware
const invalidateCache = (patterns, paramGetter = null) => {
    return async (req, res, next) => {
        try {
            const params = paramGetter ? paramGetter(req) : {
                userId: req.user?.id
            };
            
            // Invalidate multiple cache patterns
            for (const pattern of Array.isArray(patterns) ? patterns : [patterns]) {
                await cache.delete(pattern, params);
            }
            
            next();
        } catch (error) {
            logger.error('Cache invalidation error:', error);
            next();
        }
    };
};

// Rate limiting cache
const rateLimitCache = {
    async check(identifier, limit, windowMs) {
        const key = `ratelimit:${identifier}`;
        
        try {
            const current = await redisClient.incr(key);
            
            if (current === 1) {
                await redisClient.expire(key, Math.ceil(windowMs / 1000));
            }
            
            const ttl = await redisClient.ttl(key);
            
            return {
                current,
                limit,
                remaining: Math.max(0, limit - current),
                resetTime: Date.now() + (ttl * 1000),
                allowed: current <= limit
            };
        } catch (error) {
            logger.error('Rate limit cache error:', error);
            // Allow request if cache fails
            return {
                current: 0,
                limit,
                remaining: limit,
                resetTime: Date.now() + windowMs,
                allowed: true
            };
        }
    }
};

// Session cache
const sessionCache = {
    async set(sessionId, data, ttl = 86400) {
        return await cache.set('session', { sessionId }, data, ttl);
    },
    
    async get(sessionId) {
        return await cache.get('session', { sessionId });
    },
    
    async delete(sessionId) {
        return await cache.delete('session', { sessionId });
    },
    
    async exists(sessionId) {
        return await cache.exists('session', { sessionId });
    }
};

// API key cache
const apiKeyCache = {
    async set(apiKey, data) {
        return await cache.set('apiKeys', { userId: data.userId }, data);
    },
    
    async get(apiKey) {
        return await cache.get('apiKeys', { apiKey });
    },
    
    async delete(apiKey) {
        return await cache.delete('apiKeys', { apiKey });
    }
};

// Warm up cache with common data
const warmUpCache = async () => {
    try {
        logger.info('Warming up cache...');
        
        // Cache templates
        // await cache.set('templatesByCategory', { category: 'business' }, templatesData);
        
        // Cache settings for active users
        // const activeUsers = await getActiveUsers();
        // for (const user of activeUsers) {
        //     await cache.set('userSettings', { userId: user.id }, user.settings);
        // }
        
        logger.info('Cache warm up completed');
    } catch (error) {
        logger.error('Cache warm up error:', error);
    }
};

// Initialize Redis connection
const initializeRedis = async () => {
    try {
        await redisClient.connect();
        logger.info('Redis client initialized successfully');
        
        // Warm up cache
        await warmUpCache();
        
        return true;
    } catch (error) {
        logger.error('Failed to initialize Redis client:', error);
        return false;
    }
};

// Graceful shutdown
const shutdownRedis = async () => {
    try {
        await redisClient.quit();
        logger.info('Redis client shut down gracefully');
    } catch (error) {
        logger.error('Error shutting down Redis client:', error);
    }
};

// Export everything
module.exports = {
    redisClient,
    cache,
    cacheMiddleware,
    invalidateCache,
    rateLimitCache,
    sessionCache,
    apiKeyCache,
    CACHE_CONFIG,
    initializeRedis,
    shutdownRedis,
    warmUpCache
};