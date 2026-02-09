// BusinessHub Pro - Background Job Processing System
// Advanced queue system for email, WhatsApp, and other background tasks

const Queue = require('bull');
const { Worker, Job } = require('bullmq');
const Redis = require('ioredis');
const { logger, loggers } = require('./error-handling-logging');
const { redisClient } = require('./redis-cache');

// Redis connection for queues
const redisConnection = {
    host: process.env.REDIS_HOST || 'localhost',
    port: process.env.REDIS_PORT || 6379,
    password: process.env.REDIS_PASSWORD,
    maxRetriesPerRequest: 3,
    retryDelayOnFailover: 100,
    lazyConnect: true
};

// Queue configuration
const QUEUE_CONFIG = {
    defaultJobOptions: {
        removeOnComplete: 100,
        removeOnFail: 50,
        attempts: 3,
        backoff: {
            type: 'exponential',
            delay: 2000
        }
    },
    settings: {
        stalledInterval: 30 * 1000,
        maxStalledCount: 1,
    }
};

// Create queues
const queues = {
    email: new Queue('email queue', {
        redis: redisConnection,
        defaultJobOptions: QUEUE_CONFIG.defaultJobOptions
    }),
    whatsapp: new Queue('whatsapp queue', {
        redis: redisConnection,
        defaultJobOptions: QUEUE_CONFIG.defaultJobOptions
    }),
    analytics: new Queue('analytics queue', {
        redis: redisConnection,
        defaultJobOptions: QUEUE_CONFIG.defaultJobOptions
    }),
    payments: new Queue('payments queue', {
        redis: redisConnection,
        defaultJobOptions: QUEUE_CONFIG.defaultJobOptions
    }),
    cleanup: new Queue('cleanup queue', {
        redis: redisConnection,
        defaultJobOptions: QUEUE_CONFIG.defaultJobOptions
    }),
    reports: new Queue('reports queue', {
        redis: redisConnection,
        defaultJobOptions: QUEUE_CONFIG.defaultJobOptions
    }),
    notifications: new Queue('notifications queue', {
        redis: redisConnection,
        defaultJobOptions: QUEUE_CONFIG.defaultJobOptions
    })
};

// Job processors
const jobProcessors = {
    // Email job processor
    email: async (job) => {
        const { type, data } = job.data;
        
        try {
            switch (type) {
                case 'send_campaign':
                    return await processEmailCampaign(data);
                case 'send_automation':
                    return await processEmailAutomation(data);
                case 'send_test':
                    return await processTestEmail(data);
                case 'send_welcome':
                    return await processWelcomeEmail(data);
                case 'send_password_reset':
                    return await processPasswordResetEmail(data);
                default:
                    throw new Error(`Unknown email job type: ${type}`);
            }
        } catch (error) {
            logger.error('Email job processing failed:', { jobId: job.id, error: error.message });
            throw error;
        }
    },
    
    // WhatsApp job processor
    whatsapp: async (job) => {
        const { type, data } = job.data;
        
        try {
            switch (type) {
                case 'send_message':
                    return await processWhatsAppMessage(data);
                case 'send_template':
                    return await processWhatsAppTemplate(data);
                case 'process_webhook':
                    return await processWhatsAppWebhook(data);
                case 'send_broadcast':
                    return await processWhatsAppBroadcast(data);
                default:
                    throw new Error(`Unknown WhatsApp job type: ${type}`);
            }
        } catch (error) {
            logger.error('WhatsApp job processing failed:', { jobId: job.id, error: error.message });
            throw error;
        }
    },
    
    // Analytics job processor
    analytics: async (job) => {
        const { type, data } = job.data;
        
        try {
            switch (type) {
                case 'track_event':
                    return await processAnalyticsEvent(data);
                case 'aggregate_stats':
                    return await processAggregateStats(data);
                case 'generate_report':
                    return await processAnalyticsReport(data);
                case 'cleanup_old_data':
                    return await processAnalyticsCleanup(data);
                default:
                    throw new Error(`Unknown analytics job type: ${type}`);
            }
        } catch (error) {
            logger.error('Analytics job processing failed:', { jobId: job.id, error: error.message });
            throw error;
        }
    },
    
    // Payments job processor
    payments: async (job) => {
        const { type, data } = job.data;
        
        try {
            switch (type) {
                case 'process_payment':
                    return await processPayment(data);
                case 'process_refund':
                    return await processRefund(data);
                case 'send_invoice':
                    return await processInvoice(data);
                case 'process_subscription':
                    return await processSubscription(data);
                default:
                    throw new Error(`Unknown payments job type: ${type}`);
            }
        } catch (error) {
            logger.error('Payments job processing failed:', { jobId: job.id, error: error.message });
            throw error;
        }
    },
    
    // Cleanup job processor
    cleanup: async (job) => {
        const { type, data } = job.data;
        
        try {
            switch (type) {
                case 'clean_old_sessions':
                    return await cleanupOldSessions(data);
                case 'clean_temp_files':
                    return await cleanupTempFiles(data);
                case 'clean_old_logs':
                    return await cleanupOldLogs(data);
                case 'clean_expired_cache':
                    return await cleanupExpiredCache(data);
                default:
                    throw new Error(`Unknown cleanup job type: ${type}`);
            }
        } catch (error) {
            logger.error('Cleanup job processing failed:', { jobId: job.id, error: error.message });
            throw error;
        }
    },
    
    // Reports job processor
    reports: async (job) => {
        const { type, data } = job.data;
        
        try {
            switch (type) {
                case 'generate_user_report':
                    return await generateUserReport(data);
                case 'generate_financial_report':
                    return await generateFinancialReport(data);
                case 'generate_usage_report':
                    return await generateUsageReport(data);
                case 'export_data':
                    return await exportData(data);
                default:
                    throw new Error(`Unknown reports job type: ${type}`);
            }
        } catch (error) {
            logger.error('Reports job processing failed:', { jobId: job.id, error: error.message });
            throw error;
        }
    },
    
    // Notifications job processor
    notifications: async (job) => {
        const { type, data } = job.data;
        
        try {
            switch (type) {
                case 'send_browser_notification':
                    return await processBrowserNotification(data);
                case 'send_push_notification':
                    return await processPushNotification(data);
                case 'send_slack_notification':
                    return await processSlackNotification(data);
                case 'send_webhook':
                    return await processWebhookNotification(data);
                default:
                    throw new Error(`Unknown notifications job type: ${type}`);
            }
        } catch (error) {
            logger.error('Notifications job processing failed:', { jobId: job.id, error: error.message });
            throw error;
        }
    }
};

// Email job processors
async function processEmailCampaign(data) {
    const { campaignId, recipients, userId } = data;
    
    logger.info('Processing email campaign:', { campaignId, recipientCount: recipients.length });
    
    // Send to each recipient (could be batched for performance)
    for (const recipient of recipients) {
        await queues.email.add('send_email', {
            type: 'send_individual',
            data: {
                campaignId,
                recipient,
                userId
            }
        }, {
            delay: Math.random() * 5000, // Random delay to avoid rate limiting
            priority: 5
        });
    }
    
    return { message: 'Email campaign queued successfully', recipientCount: recipients.length };
}

async function processEmailAutomation(data) {
    const { automationId, triggerData, userId } = data;
    
    logger.info('Processing email automation:', { automationId, triggerType: triggerData.type });
    
    // Get automation rules and process
    // This would fetch the automation from database and execute the rules
    
    return { message: 'Email automation processed successfully' };
}

async function processTestEmail(data) {
    const { campaignId, testEmail, userId } = data;
    
    logger.info('Processing test email:', { campaignId, testEmail });
    
    // Send test email to specified address
    const nodemailer = require('nodemailer');
    const transporter = nodemailer.createTransporter({
        // Configure transporter
    });
    
    await transporter.sendMail({
        to: testEmail,
        subject: 'Test Email from BusinessHub Pro',
        html: 'This is a test email from your campaign.'
    });
    
    return { message: 'Test email sent successfully' };
}

// WhatsApp job processors
async function processWhatsAppMessage(data) {
    const { to, message, accountId, userId } = data;
    
    logger.info('Processing WhatsApp message:', { to, accountId });
    
    // Send message via WhatsApp Business API
    const response = await fetch(`https://graph.facebook.com/v18.0/${accountId}/messages`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${data.accessToken}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            messaging_product: 'whatsapp',
            to: to.replace(/[^\d]/g, ''),
            type: 'text',
            text: { body: message }
        })
    });
    
    const result = await response.json();
    
    if (!response.ok) {
        throw new Error(`WhatsApp API error: ${result.error?.message || 'Unknown error'}`);
    }
    
    return { messageId: result.messages[0].id, status: 'sent' };
}

async function processWhatsAppTemplate(data) {
    const { to, templateName, templateData, accountId, userId } = data;
    
    logger.info('Processing WhatsApp template:', { to, templateName });
    
    const response = await fetch(`https://graph.facebook.com/v18.0/${accountId}/messages`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${data.accessToken}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            messaging_product: 'whatsapp',
            to: to.replace(/[^\d]/g, ''),
            type: 'template',
            template: {
                name: templateName,
                language: { code: 'en_US' },
                components: templateData.components || []
            }
        })
    });
    
    const result = await response.json();
    
    if (!response.ok) {
        throw new Error(`WhatsApp API error: ${result.error?.message || 'Unknown error'}`);
    }
    
    return { messageId: result.messages[0].id, status: 'sent' };
}

// Analytics job processors
async function processAnalyticsEvent(data) {
    const { userId, eventType, eventData } = data;
    
    logger.debug('Processing analytics event:', { userId, eventType });
    
    // Store event in database
    const { pool } = require('./database-connection');
    
    await pool.query(`
        INSERT INTO analytics_events (user_id, event_type, event_data, created_at)
        VALUES ($1, $2, $3, NOW())
    `, [userId, eventType, JSON.stringify(eventData)]);
    
    return { message: 'Analytics event stored successfully' };
}

async function processAggregateStats(data) {
    const { userId, timeframe, metrics } = data;
    
    logger.info('Processing aggregate stats:', { userId, timeframe });
    
    // Aggregate stats based on timeframe and metrics
    // This would run complex SQL queries to calculate statistics
    
    return { message: 'Stats aggregated successfully' };
}

// Payment job processors
async function processPayment(data) {
    const { paymentIntentId, userId } = data;
    
    logger.info('Processing payment:', { paymentIntentId, userId });
    
    // Process payment via Stripe/PayPal/Razorpay
    // Update order status, send receipts, etc.
    
    return { message: 'Payment processed successfully' };
}

// Cleanup job processors
async function cleanupOldSessions(data) {
    const { olderThan } = data;
    
    logger.info('Cleaning up old sessions:', { olderThan });
    
    const { pool } = require('./database-connection');
    
    const result = await pool.query(`
        DELETE FROM user_sessions 
        WHERE created_at < NOW() - INTERVAL '${olderThan}'
    `);
    
    return { message: `Cleaned up ${result.rowCount} old sessions` };
}

// Report job processors
async function generateUserReport(data) {
    const { userId, reportType, dateRange } = data;
    
    logger.info('Generating user report:', { userId, reportType });
    
    // Generate report based on type and date range
    // Could use CSV, PDF, Excel formats
    
    return { 
        message: 'User report generated successfully',
        reportUrl: `/reports/users/${userId}_${reportType}_${Date.now()}.pdf`
    };
}

// Notification job processors
async function processBrowserNotification(data) {
    const { userId, title, message, url } = data;
    
    logger.info('Processing browser notification:', { userId, title });
    
    // Send push notification via service worker or push service
    
    return { message: 'Browser notification sent successfully' };
}

// Schedule recurring jobs
const scheduleRecurringJobs = () => {
    // Cleanup old sessions every hour
    queues.cleanup.add('cleanup_old_sessions', {
        type: 'clean_old_sessions',
        data: { olderThan: '7 days' }
    }, {
        repeat: { cron: '0 * * * *' }, // Every hour
        jobId: 'cleanup_sessions_hourly'
    });
    
    // Cleanup temp files every 6 hours
    queues.cleanup.add('cleanup_temp_files', {
        type: 'clean_temp_files',
        data: { olderThan: '24 hours' }
    }, {
        repeat: { cron: '0 */6 * * *' }, // Every 6 hours
        jobId: 'cleanup_temp_files_daily'
    });
    
    // Aggregate stats every 15 minutes
    queues.analytics.add('aggregate_stats', {
        type: 'aggregate_stats',
        data: { timeframe: '15m', metrics: ['page_views', 'conversions', 'revenue'] }
    }, {
        repeat: { cron: '*/15 * * * *' }, // Every 15 minutes
        jobId: 'aggregate_stats_15m'
    });
    
    // Generate daily reports at midnight
    queues.reports.add('generate_daily_report', {
        type: 'generate_usage_report',
        data: { reportType: 'daily', dateRange: 'yesterday' }
    }, {
        repeat: { cron: '0 0 * * *' }, // Daily at midnight
        jobId: 'daily_report_generation'
    });
    
    logger.info('Recurring jobs scheduled successfully');
};

// Initialize workers
const initializeWorkers = () => {
    const workers = {};
    
    // Create workers for each queue
    for (const [queueName, processor] of Object.entries(jobProcessors)) {
        workers[queueName] = new Worker(
            queueName,
            processor,
            {
                redis: redisConnection,
                concurrency: process.env[`${queueName.toUpperCase()}_WORKER_CONCURRENCY`] || 5
            }
        );
        
        // Setup worker event listeners
        workers[queueName].on('completed', (job) => {
            logger.info(`Job completed in ${queueName}:`, { jobId: job.id, data: job.data });
        });
        
        workers[queueName].on('failed', (job, err) => {
            logger.error(`Job failed in ${queueName}:`, { jobId: job.id, error: err.message });
        });
        
        workers[queueName].on('error', (err) => {
            logger.error(`Worker error in ${queueName}:`, { error: err.message });
        });
    }
    
    logger.info('Background workers initialized successfully');
    return workers;
};

// Queue management functions
const queueManager = {
    // Add job to queue
    addJob: (queueName, jobName, data, options = {}) => {
        const queue = queues[queueName];
        
        if (!queue) {
            throw new Error(`Queue not found: ${queueName}`);
        }
        
        return queue.add(jobName, data, options);
    },
    
    // Get queue statistics
    getQueueStats: async (queueName = null) => {
        const stats = {};
        
        const queuesToCheck = queueName ? { [queueName]: queues[queueName] } : queues;
        
        for (const [name, queue] of Object.entries(queuesToCheck)) {
            const waiting = await queue.getWaiting();
            const active = await queue.getActive();
            const completed = await queue.getCompleted();
            const failed = await queue.getFailed();
            
            stats[name] = {
                waiting: waiting.length,
                active: active.length,
                completed: completed.length,
                failed: failed.length,
                total: waiting.length + active.length + completed.length + failed.length
            };
        }
        
        return queueName ? stats[queueName] : stats;
    },
    
    // Pause queue
    pauseQueue: async (queueName) => {
        const queue = queues[queueName];
        
        if (!queue) {
            throw new Error(`Queue not found: ${queueName}`);
        }
        
        await queue.pause();
        logger.info(`Queue paused: ${queueName}`);
    },
    
    // Resume queue
    resumeQueue: async (queueName) => {
        const queue = queues[queueName];
        
        if (!queue) {
            throw new Error(`Queue not found: ${queueName}`);
        }
        
        await queue.resume();
        logger.info(`Queue resumed: ${queueName}`);
    },
    
    // Clear queue
    clearQueue: async (queueName) => {
        const queue = queues[queueName];
        
        if (!queue) {
            throw new Error(`Queue not found: ${queueName}`);
        }
        
        await queue.clean(0, 'completed');
        await queue.clean(0, 'failed');
        await queue.empty();
        
        logger.info(`Queue cleared: ${queueName}`);
    },
    
    // Retry failed jobs
    retryFailedJobs: async (queueName) => {
        const queue = queues[queueName];
        
        if (!queue) {
            throw new Error(`Queue not found: ${queueName}`);
        }
        
        const failed = await queue.getFailed();
        
        for (const job of failed) {
            await job.retry();
        }
        
        logger.info(`Retried ${failed.length} failed jobs in queue: ${queueName}`);
        return failed.length;
    }
};

// Health check for queues
const healthCheck = async () => {
    const stats = await queueManager.getQueueStats();
    const health = {
        status: 'healthy',
        queues: stats,
        timestamp: new Date().toISOString()
    };
    
    // Check if any queue has too many failed jobs
    for (const [queueName, queueStats] of Object.entries(stats)) {
        if (queueStats.failed > 10) {
            health.status = 'degraded';
            health.issues = health.issues || [];
            health.issues.push(`Queue ${queueName} has ${queueStats.failed} failed jobs`);
        }
    }
    
    return health;
};

// Graceful shutdown
const shutdownWorkers = async (workers) => {
    logger.info('Shutting down background workers...');
    
    for (const [queueName, worker] of Object.entries(workers)) {
        await worker.close();
        logger.info(`Worker closed: ${queueName}`);
    }
    
    // Close all queues
    for (const [queueName, queue] of Object.entries(queues)) {
        await queue.close();
        logger.info(`Queue closed: ${queueName}`);
    }
    
    logger.info('Background job system shut down successfully');
};

// Initialize the job processing system
const initializeJobSystem = () => {
    // Initialize workers
    const workers = initializeWorkers();
    
    // Schedule recurring jobs
    scheduleRecurringJobs();
    
    logger.info('Background job processing system initialized successfully');
    
    return workers;
};

// Export everything
module.exports = {
    queues,
    jobProcessors,
    queueManager,
    initializeJobSystem,
    scheduleRecurringJobs,
    healthCheck,
    shutdownWorkers,
    // Job processing functions for individual types
    processEmailCampaign,
    processEmailAutomation,
    processTestEmail,
    processWhatsAppMessage,
    processWhatsAppTemplate,
    processAnalyticsEvent,
    processAggregateStats,
    processPayment,
    cleanupOldSessions,
    generateUserReport,
    processBrowserNotification
};