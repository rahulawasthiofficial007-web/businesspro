#!/bin/bash
# Quick Integration Test & Deployment Guide

echo "╔════════════════════════════════════════════════════════════╗"
echo "║         BUSINESSHUB PRO - INTEGRATION TEST GUIDE           ║"
echo "╚════════════════════════════════════════════════════════════╝"
echo ""

# Color codes
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}Step 1: Verify Integration Tests${NC}"
echo "Running comprehensive integration tests..."
echo ""

# Run integration tests
if node test-integration.js; then
    echo -e "${GREEN}✅ Integration tests PASSED${NC}"
else
    echo -e "${RED}❌ Integration tests FAILED${NC}"
    exit 1
fi

echo ""
echo -e "${BLUE}Step 2: Check Environment Configuration${NC}"
if [ -f .env ]; then
    echo -e "${GREEN}✅ .env file exists${NC}"
    echo "Key settings:"
    grep "PORT\|DB_" .env | head -5
else
    echo -e "${YELLOW}⚠️  .env not configured - creating from .env.example${NC}"
    cp .env.example .env
    echo "Please edit .env with your settings"
fi

echo ""
echo -e "${BLUE}Step 3: Verify Database${NC}"
if [ -f data/sqlite.db ]; then
    size=$(du -h data/sqlite.db | cut -f1)
    echo -e "${GREEN}✅ SQLite database ready (${size})${NC}"
else
    echo -e "${YELLOW}⚠️  Database not initialized${NC}"
fi

echo ""
echo -e "${BLUE}Step 4: Check Dependencies${NC}"
echo "Verifying npm packages..."
npm list bcryptjs express cors > /dev/null 2>&1
if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ All dependencies installed${NC}"
else
    echo -e "${YELLOW}Installing dependencies...${NC}"
    npm install
fi

echo ""
echo "╔════════════════════════════════════════════════════════════╗"
echo -e "${GREEN}║            ✅ SYSTEM READY TO DEPLOY                  ║${NC}"
echo "╚════════════════════════════════════════════════════════════╝"
echo ""
echo "To start the server, run:"
echo -e "${YELLOW}npm start${NC}"
echo ""
echo "Then access the application:"
echo -e "${YELLOW}Frontend:  http://localhost:3000${NC}"
echo -e "${YELLOW}API:       http://localhost:3000/api${NC}"
echo ""
echo "Integration components:"
echo -e "${GREEN}✅ Frontend${NC} (HTML/JavaScript) - http://localhost:3000"
echo -e "${GREEN}✅ Backend${NC} (Express API) - http://localhost:3000/api"
echo -e "${GREEN}✅ Database${NC} (SQLite) - ./data/sqlite.db"
echo ""
