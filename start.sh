#!/bin/bash

# BusinessHub Pro - Startup Script
# Complete initialization and startup for the SaaS platform

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}"
cat << "EOF"
╔═══════════════════════════════════════════════════════════╗
║     🚀 BusinessHub Pro - Complete SaaS Platform          ║
║         Fully Integrated Multi-Module System             ║
╚═══════════════════════════════════════════════════════════╝
EOF
echo -e "${NC}"

# Check Node.js installation
echo -e "${YELLOW}Checking dependencies...${NC}"
if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ Node.js is not installed${NC}"
    exit 1
fi
echo -e "${GREEN}✅ Node.js $(node --version)${NC}"

if ! command -v npm &> /dev/null; then
    echo -e "${RED}❌ npm is not installed${NC}"
    exit 1
fi
echo -e "${GREEN}✅ npm $(npm --version)${NC}"

# Install dependencies if needed
if [ ! -d "node_modules" ]; then
    echo -e "${YELLOW}Installing dependencies...${NC}"
    npm install
    echo -e "${GREEN}✅ Dependencies installed${NC}"
fi

# Check if database is running (optional)
if command -v psql &> /dev/null; then
    echo -e "${YELLOW}Checking PostgreSQL connection...${NC}"
    if psql -U postgres -c "SELECT 1" &> /dev/null; then
        echo -e "${GREEN}✅ PostgreSQL is running${NC}"
    else
        echo -e "${YELLOW}⚠️  PostgreSQL connection failed (optional)${NC}"
    fi
fi

# Check if Redis is running (optional)
if command -v redis-cli &> /dev/null; then
    echo -e "${YELLOW}Checking Redis connection...${NC}"
    if redis-cli ping &> /dev/null; then
        echo -e "${GREEN}✅ Redis is running${NC}"
    else
        echo -e "${YELLOW}⚠️  Redis connection failed (optional)${NC}"
    fi
fi

# Create necessary directories
echo -e "${YELLOW}Setting up directories...${NC}"
mkdir -p uploads uploads/documents uploads/images uploads/videos uploads/templates logs
echo -e "${GREEN}✅ Directories created${NC}"

# Load environment variables
if [ ! -f ".env" ]; then
    echo -e "${YELLOW}Creating .env file...${NC}"
    cat > .env << 'EOL'
# Environment
NODE_ENV=development
PORT=3000
HOST=0.0.0.0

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
REDIS_PASSWORD=

# JWT
JWT_SECRET=your-secret-key-change-in-production
JWT_EXPIRES_IN=7d

# Email Configuration
EMAIL_PROVIDER=sendgrid
SENDGRID_API_KEY=
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=
SMTP_PASSWORD=
EMAIL_FROM=noreply@businesshubpro.com

# Payment Gateways
STRIPE_SECRET_KEY=
STRIPE_PUBLIC_KEY=
PAYPAL_CLIENT_ID=
PAYPAL_CLIENT_SECRET=
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=

# WhatsApp
WHATSAPP_API_URL=https://graph.instagram.com/v18.0
WHATSAPP_PHONE_NUMBER_ID=
WHATSAPP_ACCESS_TOKEN=
WHATSAPP_BUSINESS_ACCOUNT_ID=

# Social Media
FACEBOOK_APP_ID=
FACEBOOK_APP_SECRET=
INSTAGRAM_ACCESS_TOKEN=
GOOGLE_API_KEY=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=

# Logging
LOG_LEVEL=info
LOG_FORMAT=json

# Features
MULTI_TENANCY=false
API_RATE_LIMIT=true
ADVANCED_ANALYTICS=true
WEBHOOK_SUPPORT=true
BACKGROUND_JOBS=true
EOL
    echo -e "${GREEN}✅ .env file created${NC}"
    echo -e "${YELLOW}⚠️  Please update .env with your configuration${NC}"
fi

# Load environment
export $(grep -v '^#' .env | xargs)

echo ""
echo -e "${BLUE}═══════════════════════════════════════════════════════════${NC}"
echo -e "${YELLOW}Starting services:${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════════════${NC}"
echo ""

# Start the server
echo -e "${BLUE}🚀 Starting BusinessHub Pro Server...${NC}"
echo ""

# Use the app-initialization.js instead of backend-api.js
if [ -f "app-initialization.js" ]; then
    node app-initialization.js
else
    npm start
fi
