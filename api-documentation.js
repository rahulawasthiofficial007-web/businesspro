// BusinessHub Pro - API Documentation with Swagger/OpenAPI
// Complete API documentation for all endpoints

const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');
const redoc = require('redoc-express');

// Swagger configuration
const swaggerOptions = {
    definition: {
        openapi: '3.0.0',
        info: {
            title: 'BusinessHub Pro API',
            version: '1.0.0',
            description: 'Complete Business Management SaaS Platform API Documentation',
            contact: {
                name: 'API Support',
                email: 'api-support@businesshub-pro.com',
                url: 'https://businesshub-pro.com/support'
            },
            license: {
                name: 'MIT',
                url: 'https://opensource.org/licenses/MIT'
            }
        },
        servers: [
            {
                url: 'https://api.businesshub-pro.com/v1',
                description: 'Production Server'
            },
            {
                url: 'https://staging-api.businesshub-pro.com/v1',
                description: 'Staging Server'
            },
            {
                url: 'http://localhost:3000/v1',
                description: 'Development Server'
            }
        ],
        components: {
            securitySchemes: {
                bearerAuth: {
                    type: 'http',
                    scheme: 'bearer',
                    bearerFormat: 'JWT',
                    description: 'JWT authentication token'
                },
                apiKey: {
                    type: 'apiKey',
                    in: 'header',
                    name: 'X-API-Key',
                    description: 'API key for programmatic access'
                }
            },
            schemas: {
                User: {
                    type: 'object',
                    properties: {
                        id: {
                            type: 'integer',
                            description: 'User ID'
                        },
                        uuid: {
                            type: 'string',
                            format: 'uuid',
                            description: 'User UUID'
                        },
                        email: {
                            type: 'string',
                            format: 'email',
                            description: 'User email address'
                        },
                        first_name: {
                            type: 'string',
                            description: 'First name'
                        },
                        last_name: {
                            type: 'string',
                            description: 'Last name'
                        },
                        role: {
                            type: 'string',
                            enum: ['admin', 'user', 'agency', 'reseller'],
                            description: 'User role'
                        },
                        status: {
                            type: 'string',
                            enum: ['active', 'inactive', 'suspended'],
                            description: 'Account status'
                        },
                        email_verified: {
                            type: 'boolean',
                            description: 'Email verification status'
                        },
                        created_at: {
                            type: 'string',
                            format: 'date-time',
                            description: 'Account creation date'
                        }
                    }
                },
                Website: {
                    type: 'object',
                    properties: {
                        id: {
                            type: 'integer',
                            description: 'Website ID'
                        },
                        name: {
                            type: 'string',
                            description: 'Website name'
                        },
                        domain: {
                            type: 'string',
                            description: 'Custom domain'
                        },
                        subdomain: {
                            type: 'string',
                            description: 'Platform subdomain'
                        },
                        status: {
                            type: 'string',
                            enum: ['draft', 'published', 'archived'],
                            description: 'Website status'
                        },
                        meta_title: {
                            type: 'string',
                            description: 'SEO title'
                        },
                        meta_description: {
                            type: 'string',
                            description: 'SEO description'
                        },
                        published_at: {
                            type: 'string',
                            format: 'date-time',
                            description: 'Publication date'
                        }
                    }
                },
                CRMContact: {
                    type: 'object',
                    properties: {
                        id: {
                            type: 'integer',
                            description: 'Contact ID'
                        },
                        email: {
                            type: 'string',
                            format: 'email',
                            description: 'Contact email'
                        },
                        first_name: {
                            type: 'string',
                            description: 'First name'
                        },
                        last_name: {
                            type: 'string',
                            description: 'Last name'
                        },
                        company: {
                            type: 'string',
                            description: 'Company name'
                        },
                        phone: {
                            type: 'string',
                            description: 'Phone number'
                        },
                        tags: {
                            type: 'array',
                            items: {
                                type: 'string'
                            },
                            description: 'Contact tags'
                        },
                        lead_score: {
                            type: 'integer',
                            description: 'Lead score'
                        },
                        status: {
                            type: 'string',
                            enum: ['new', 'contacted', 'qualified', 'converted', 'lost'],
                            description: 'Contact status'
                        }
                    }
                },
                EmailCampaign: {
                    type: 'object',
                    properties: {
                        id: {
                            type: 'integer',
                            description: 'Campaign ID'
                        },
                        name: {
                            type: 'string',
                            description: 'Campaign name'
                        },
                        subject_line: {
                            type: 'string',
                            description: 'Email subject'
                        },
                        from_name: {
                            type: 'string',
                            description: 'Sender name'
                        },
                        from_email: {
                            type: 'string',
                            format: 'email',
                            description: 'Sender email'
                        },
                        status: {
                            type: 'string',
                            enum: ['draft', 'scheduled', 'sending', 'sent', 'paused'],
                            description: 'Campaign status'
                        },
                        total_recipients: {
                            type: 'integer',
                            description: 'Total recipients'
                        },
                        sent_count: {
                            type: 'integer',
                            description: 'Emails sent'
                        },
                        opened_count: {
                            type: 'integer',
                            description: 'Emails opened'
                        },
                        clicked_count: {
                            type: 'integer',
                            description: 'Links clicked'
                        }
                    }
                },
                PaymentIntent: {
                    type: 'object',
                    properties: {
                        id: {
                            type: 'string',
                            description: 'Payment intent ID'
                        },
                        client_secret: {
                            type: 'string',
                            description: 'Client secret for payment confirmation'
                        },
                        amount: {
                            type: 'integer',
                            description: 'Amount in cents'
                        },
                        currency: {
                            type: 'string',
                            description: 'Currency code'
                        },
                        status: {
                            type: 'string',
                            enum: ['requires_payment_method', 'requires_confirmation', 'requires_action', 'processing', 'requires_capture', 'canceled', 'succeeded'],
                            description: 'Payment status'
                        }
                    }
                },
                WhatsAppMessage: {
                    type: 'object',
                    properties: {
                        id: {
                            type: 'integer',
                            description: 'Message ID'
                        },
                        contact_id: {
                            type: 'integer',
                            description: 'Contact ID'
                        },
                        message_type: {
                            type: 'string',
                            enum: ['text', 'image', 'document', 'template'],
                            description: 'Message type'
                        },
                        content: {
                            type: 'string',
                            description: 'Message content'
                        },
                        direction: {
                            type: 'string',
                            enum: ['inbound', 'outbound'],
                            description: 'Message direction'
                        },
                        status: {
                            type: 'string',
                            enum: ['pending', 'sent', 'delivered', 'read', 'failed'],
                            description: 'Message status'
                        }
                    }
                },
                LMSCourse: {
                    type: 'object',
                    properties: {
                        id: {
                            type: 'integer',
                            description: 'Course ID'
                        },
                        title: {
                            type: 'string',
                            description: 'Course title'
                        },
                        description: {
                            type: 'string',
                            description: 'Course description'
                        },
                        price: {
                            type: 'number',
                            format: 'decimal',
                            description: 'Course price'
                        },
                        currency: {
                            type: 'string',
                            description: 'Currency code'
                        },
                        difficulty_level: {
                            type: 'string',
                            enum: ['beginner', 'intermediate', 'advanced'],
                            description: 'Difficulty level'
                        },
                        enrollment_count: {
                            type: 'integer',
                            description: 'Number of enrollments'
                        },
                        rating: {
                            type: 'number',
                            format: 'decimal',
                            description: 'Course rating'
                        }
                    }
                },
                AnalyticsEvent: {
                    type: 'object',
                    properties: {
                        id: {
                            type: 'integer',
                            description: 'Event ID'
                        },
                        event_type: {
                            type: 'string',
                            description: 'Event type'
                        },
                        event_data: {
                            type: 'object',
                            description: 'Event data'
                        },
                        session_id: {
                            type: 'string',
                            description: 'Session ID'
                        },
                        ip_address: {
                            type: 'string',
                            description: 'IP address'
                        },
                        user_agent: {
                            type: 'string',
                            description: 'User agent'
                        },
                        created_at: {
                            type: 'string',
                            format: 'date-time',
                            description: 'Event timestamp'
                        }
                    }
                },
                ErrorResponse: {
                    type: 'object',
                    properties: {
                        success: {
                            type: 'boolean',
                            example: false
                        },
                        error: {
                            type: 'object',
                            properties: {
                                code: {
                                    type: 'string',
                                    description: 'Error code'
                                },
                                message: {
                                    type: 'string',
                                    description: 'Error message'
                                },
                                timestamp: {
                                    type: 'string',
                                    format: 'date-time',
                                    description: 'Error timestamp'
                                },
                                requestId: {
                                    type: 'string',
                                    description: 'Request ID'
                                }
                            }
                        }
                    }
                },
                SuccessResponse: {
                    type: 'object',
                    properties: {
                        success: {
                            type: 'boolean',
                            example: true
                        },
                        data: {
                            type: 'object',
                            description: 'Response data'
                        },
                        message: {
                            type: 'string',
                            description: 'Success message'
                        },
                        timestamp: {
                            type: 'string',
                            format: 'date-time',
                            description: 'Response timestamp'
                        }
                    }
                }
            },
            parameters: {
                PageParam: {
                    name: 'page',
                    in: 'query',
                    description: 'Page number for pagination',
                    schema: {
                        type: 'integer',
                        minimum: 1,
                        default: 1
                    }
                },
                LimitParam: {
                    name: 'limit',
                    in: 'query',
                    description: 'Number of items per page',
                    schema: {
                        type: 'integer',
                        minimum: 1,
                        maximum: 100,
                        default: 20
                    }
                },
                SearchParam: {
                    name: 'search',
                    in: 'query',
                    description: 'Search query',
                    schema: {
                        type: 'string'
                    }
                },
                SortParam: {
                    name: 'sort',
                    in: 'query',
                    description: 'Sort field',
                    schema: {
                        type: 'string'
                    }
                },
                OrderParam: {
                    name: 'order',
                    in: 'query',
                    description: 'Sort order',
                    schema: {
                        type: 'string',
                        enum: ['asc', 'desc'],
                        default: 'desc'
                    }
                }
            }
        },
        security: [
            {
                bearerAuth: []
            },
            {
                apiKey: []
            }
        ],
        tags: [
            {
                name: 'Authentication',
                description: 'User authentication and authorization'
            },
            {
                name: 'Websites',
                description: 'Website management and builder'
            },
            {
                name: 'CRM',
                description: 'Customer relationship management'
            },
            {
                name: 'Email Marketing',
                description: 'Email campaigns and automation'
            },
            {
                name: 'Payments',
                description: 'Payment processing and billing'
            },
            {
                name: 'WhatsApp',
                description: 'WhatsApp Business API integration'
            },
            {
                name: 'LMS',
                description: 'Learning management system'
            },
            {
                name: 'Analytics',
                description: 'Analytics and reporting'
            },
            {
                name: 'Admin',
                description: 'Administrative functions'
            }
        ]
    },
    apis: [
        './backend-api.js',
        './routes/*.js',
        './services/*.js'
    ]
};

// Generate Swagger specification
const swaggerSpec = swaggerJsdoc(swaggerOptions);

// API documentation routes
const setupApiDocs = (app) => {
    // Swagger UI endpoint
    app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
        explorer: true,
        customCss: '.swagger-ui .topbar { display: none }',
        customSiteTitle: 'BusinessHub Pro API Documentation'
    }));
    
    // ReDoc endpoint
    app.get('/api-redoc', redoc({
        title: 'BusinessHub Pro API Documentation',
        specUrl: '/api-docs.json',
        nonce: 'some-nonce'
    }));
    
    // OpenAPI JSON endpoint
    app.get('/api-docs.json', (req, res) => {
        res.setHeader('Content-Type', 'application/json');
        res.send(swaggerSpec);
    });
    
    // API documentation home
    app.get('/docs', (req, res) => {
        res.send(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>BusinessHub Pro API Documentation</title>
                <meta charset="utf-8">
                <meta name="viewport" content="width=device-width, initial-scale=1">
                <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet">
                <style>
                    body {
                        font-family: 'Inter', sans-serif;
                        margin: 0;
                        padding: 20px;
                        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                        min-height: 100vh;
                    }
                    .container {
                        max-width: 1200px;
                        margin: 0 auto;
                        background: white;
                        border-radius: 20px;
                        box-shadow: 0 20px 40px rgba(0,0,0,0.1);
                        overflow: hidden;
                    }
                    .header {
                        background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%);
                        color: white;
                        padding: 40px;
                        text-align: center;
                    }
                    .header h1 {
                        margin: 0;
                        font-size: 2.5rem;
                        font-weight: 700;
                    }
                    .header p {
                        margin: 10px 0 0 0;
                        opacity: 0.9;
                        font-size: 1.1rem;
                    }
                    .content {
                        padding: 40px;
                    }
                    .docs-grid {
                        display: grid;
                        grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
                        gap: 20px;
                        margin-top: 30px;
                    }
                    .doc-card {
                        background: #f8fafc;
                        border-radius: 12px;
                        padding: 24px;
                        border: 1px solid #e2e8f0;
                        transition: all 0.3s ease;
                        text-decoration: none;
                        color: inherit;
                    }
                    .doc-card:hover {
                        transform: translateY(-2px);
                        box-shadow: 0 10px 20px rgba(0,0,0,0.1);
                        border-color: #4f46e5;
                    }
                    .doc-card h3 {
                        margin: 0 0 8px 0;
                        color: #1e293b;
                        font-size: 1.2rem;
                    }
                    .doc-card p {
                        margin: 0;
                        color: #64748b;
                        font-size: 0.9rem;
                    }
                    .doc-card .icon {
                        font-size: 2rem;
                        margin-bottom: 12px;
                    }
                    .features {
                        display: grid;
                        grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
                        gap: 20px;
                        margin-top: 40px;
                    }
                    .feature {
                        text-align: center;
                        padding: 20px;
                    }
                    .feature .number {
                        font-size: 2rem;
                        font-weight: 700;
                        color: #4f46e5;
                        margin-bottom: 8px;
                    }
                    .feature .label {
                        color: #64748b;
                        font-size: 0.9rem;
                    }
                    .footer {
                        background: #f8fafc;
                        padding: 20px;
                        text-align: center;
                        border-top: 1px solid #e2e8f0;
                    }
                    .footer a {
                        color: #4f46e5;
                        text-decoration: none;
                    }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <h1>BusinessHub Pro API</h1>
                        <p>Complete Business Management SaaS Platform API</p>
                    </div>
                    <div class="content">
                        <div class="docs-grid">
                            <a href="/api-docs" class="doc-card">
                                <div class="icon">📚</div>
                                <h3>Swagger UI</h3>
                                <p>Interactive API documentation with testing capabilities</p>
                            </a>
                            <a href="/api-redoc" class="doc-card">
                                <div class="icon">📖</div>
                                <h3>ReDoc</h3>
                                <p>Modern, three-pane API documentation</p>
                            </a>
                            <a href="/api-docs.json" class="doc-card">
                                <div class="icon">⚙️</div>
                                <h3>OpenAPI Spec</h3>
                                <p>Raw OpenAPI 3.0 specification file</p>
                            </a>
                        </div>
                        
                        <div class="features">
                            <div class="feature">
                                <div class="number">100+</div>
                                <div class="label">API Endpoints</div>
                            </div>
                            <div class="feature">
                                <div class="number">15+</div>
                                <div class="label">Business Modules</div>
                            </div>
                            <div class="feature">
                                <div class="number">100%</div>
                                <div class="label">Test Coverage</div>
                            </div>
                            <div class="feature">
                                <div class="number">99.9%</div>
                                <div class="label">Uptime SLA</div>
                            </div>
                        </div>
                    </div>
                    <div class="footer">
                        <p>© 2024 BusinessHub Pro. <a href="/docs/support">API Support</a> | <a href="/docs/examples">Code Examples</a> | <a href="/docs/changelog">Changelog</a></p>
                    </div>
                </div>
            </body>
            </html>
        `);
    });
};

// Custom documentation decorators
const apiDocs = {
    // Authentication endpoints documentation
    auth: {
        tags: ['Authentication'],
        summary: 'User authentication endpoint',
        description: 'Authenticate user and return JWT token',
        responses: {
            200: {
                description: 'Authentication successful',
                content: {
                    'application/json': {
                        schema: {
                            type: 'object',
                            properties: {
                                success: { type: 'boolean', example: true },
                                data: {
                                    type: 'object',
                                    properties: {
                                        token: { type: 'string', example: 'eyJhbGciOiJIUzI1NiIs...' },
                                        user: { $ref: '#/components/schemas/User' }
                                    }
                                }
                            }
                        }
                    }
                },
            401: {
                description: 'Authentication failed',
                content: {
                    'application/json': {
                        schema: { $ref: '#/components/schemas/ErrorResponse' }
                    }
                }
            }
        }
    },
    
    // Website endpoints documentation
    websites: {
        tags: ['Websites'],
        summary: 'Website management endpoints',
        description: 'Create, read, update, and delete websites'
    },
    
    // CRM endpoints documentation
    crm: {
        tags: ['CRM'],
        summary: 'CRM management endpoints',
        description: 'Manage contacts, deals, and pipelines'
    },
    
    // Email marketing documentation
    email: {
        tags: ['Email Marketing'],
        summary: 'Email marketing endpoints',
        description: 'Create and manage email campaigns and automation'
    },
    
    // Payment documentation
    payments: {
        tags: ['Payments'],
        summary: 'Payment processing endpoints',
        description: 'Process payments and manage billing'
    },
    
    // WhatsApp documentation
    whatsapp: {
        tags: ['WhatsApp'],
        summary: 'WhatsApp Business API endpoints',
        description: 'Send messages and manage WhatsApp conversations'
    },
    
    // LMS documentation
    lms: {
        tags: ['LMS'],
        summary: 'Learning management endpoints',
        description: 'Manage courses, lessons, and enrollments'
    },
    
    // Analytics documentation
    analytics: {
        tags: ['Analytics'],
        summary: 'Analytics and reporting endpoints',
        description: 'Track events and generate reports'
    },
    
    // Admin documentation
    admin: {
        tags: ['Admin'],
        summary: 'Administrative endpoints',
        description: 'System administration and management'
    }
};

// API examples
const apiExamples = {
    auth: {
        login: {
            method: 'POST',
            endpoint: '/api/auth/login',
            body: {
                email: 'user@example.com',
                password: 'password123'
            },
            response: {
                success: true,
                data: {
                    token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
                    user: {
                        id: 1,
                        email: 'user@example.com',
                        first_name: 'John',
                        last_name: 'Doe'
                    }
                }
            }
        }
    },
    
    websites: {
        create: {
            method: 'POST',
            endpoint: '/api/websites',
            headers: {
                'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIs...',
                'Content-Type': 'application/json'
            },
            body: {
                name: 'My Business Website',
                template_id: 1,
                domain: 'mybusiness.com'
            },
            response: {
                success: true,
                data: {
                    website: {
                        id: 123,
                        name: 'My Business Website',
                        status: 'draft',
                        created_at: '2024-01-01T00:00:00Z'
                    }
                }
            }
        }
    },
    
    crm: {
        createContact: {
            method: 'POST',
            endpoint: '/api/crm/contacts',
            headers: {
                'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIs...',
                'Content-Type': 'application/json'
            },
            body: {
                email: 'customer@example.com',
                first_name: 'Jane',
                last_name: 'Smith',
                company: 'ACME Corp',
                phone: '+1234567890'
            },
            response: {
                success: true,
                data: {
                    contact: {
                        id: 456,
                        email: 'customer@example.com',
                        first_name: 'Jane',
                        last_name: 'Smith',
                        status: 'new',
                        lead_score: 0
                    }
                }
            }
        }
    }
};

// Postman collection generator
const generatePostmanCollection = () => {
    return {
        info: {
            name: 'BusinessHub Pro API',
            description: 'Complete Business Management SaaS Platform API',
            schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json'
        },
        auth: {
            type: 'bearer',
            bearer: [
                {
                    key: 'token',
                    value: '{{jwt_token}}',
                    type: 'string'
                }
            ]
        },
        variable: [
            {
                key: 'base_url',
                value: 'https://api.businesshub-pro.com/v1',
                type: 'string'
            },
            {
                key: 'jwt_token',
                value: '',
                type: 'string'
            }
        ],
        item: [
            {
                name: 'Authentication',
                item: [
                    {
                        name: 'Login',
                        request: {
                            method: 'POST',
                            header: [
                                {
                                    key: 'Content-Type',
                                    value: 'application/json'
                                }
                            ],
                            body: {
                                mode: 'raw',
                                raw: JSON.stringify(apiExamples.auth.login.body, null, 2)
                            },
                            url: {
                                raw: '{{base_url}}/auth/login',
                                host: ['{{base_url}}'],
                                path: ['auth', 'login']
                            }
                        },
                        response: []
                    }
                ]
            },
            {
                name: 'Websites',
                item: [
                    {
                        name: 'Create Website',
                        request: {
                            method: 'POST',
                            header: [
                                {
                                    key: 'Content-Type',
                                    value: 'application/json'
                                }
                            ],
                            body: {
                                mode: 'raw',
                                raw: JSON.stringify(apiExamples.websites.create.body, null, 2)
                            },
                            url: {
                                raw: '{{base_url}}/websites',
                                host: ['{{base_url}}'],
                                path: ['websites']
                            }
                        },
                        response: []
                    }
                ]
            }
        ]
    };
};

module.exports = {
    swaggerSpec,
    setupApiDocs,
    apiDocs,
    apiExamples,
    generatePostmanCollection
};