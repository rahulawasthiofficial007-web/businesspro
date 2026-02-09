@echo off
REM BusinessHub Pro - Windows Startup Script
REM Complete initialization and startup for the SaaS platform

setlocal enabledelayedexpansion

cls
color 0A

echo.
echo ==============================================================
echo   (::)  BusinessHub Pro - Complete SaaS Platform  (:^)
echo           Fully Integrated Multi-Module System
echo ==============================================================
echo.

REM Check Node.js installation
echo Checking dependencies...
node --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js is not installed
    echo Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
)
for /f "tokens=*" %%a in ('node --version') do set NODE_VERSION=%%a
echo [OK] Node.js %NODE_VERSION%

REM Check npm installation
npm --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] npm is not installed
    pause
    exit /b 1
)
for /f "tokens=*" %%a in ('npm --version') do set NPM_VERSION=%%a
echo [OK] npm %NPM_VERSION%

REM Install dependencies if needed
if not exist "node_modules\" (
    echo.
    echo Installing dependencies...
    call npm install
    if errorlevel 1 (
        echo [ERROR] Failed to install dependencies
        pause
        exit /b 1
    )
    echo [OK] Dependencies installed
)

REM Create necessary directories
echo.
echo Setting up directories...
if not exist "uploads" mkdir uploads
if not exist "uploads\documents" mkdir uploads\documents
if not exist "uploads\images" mkdir uploads\images
if not exist "uploads\videos" mkdir uploads\videos
if not exist "uploads\templates" mkdir uploads\templates
if not exist "logs" mkdir logs
echo [OK] Directories created

REM Create .env file if it doesn't exist
if not exist ".env" (
    echo.
    echo Creating .env file...
    (
        echo # Environment
        echo NODE_ENV=development
        echo PORT=3000
        echo HOST=0.0.0.0
        echo.
        echo # Database
        echo DB_HOST=localhost
        echo DB_PORT=5432
        echo DB_NAME=businesshub_pro
        echo DB_USER=postgres
        echo DB_PASSWORD=password123
        echo DB_SSL=false
        echo.
        echo # Redis
        echo REDIS_HOST=localhost
        echo REDIS_PORT=6379
        echo REDIS_PASSWORD=
        echo.
        echo # JWT
        echo JWT_SECRET=your-secret-key-change-in-production
        echo JWT_EXPIRES_IN=7d
        echo.
        echo # Email Configuration
        echo EMAIL_PROVIDER=sendgrid
        echo SENDGRID_API_KEY=
        echo SMTP_HOST=smtp.gmail.com
        echo SMTP_PORT=587
        echo SMTP_USER=
        echo SMTP_PASSWORD=
        echo EMAIL_FROM=noreply@businesshubpro.com
        echo.
        echo # Payment Gateways
        echo STRIPE_SECRET_KEY=
        echo STRIPE_PUBLIC_KEY=
        echo PAYPAL_CLIENT_ID=
        echo PAYPAL_CLIENT_SECRET=
        echo RAZORPAY_KEY_ID=
        echo RAZORPAY_KEY_SECRET=
        echo.
        echo # WhatsApp
        echo WHATSAPP_API_URL=https://graph.instagram.com/v18.0
        echo WHATSAPP_PHONE_NUMBER_ID=
        echo WHATSAPP_ACCESS_TOKEN=
        echo WHATSAPP_BUSINESS_ACCOUNT_ID=
        echo.
        echo # Social Media
        echo FACEBOOK_APP_ID=
        echo FACEBOOK_APP_SECRET=
        echo INSTAGRAM_ACCESS_TOKEN=
        echo GOOGLE_API_KEY=
        echo GOOGLE_CLIENT_ID=
        echo GOOGLE_CLIENT_SECRET=
        echo.
        echo # Logging
        echo LOG_LEVEL=info
        echo LOG_FORMAT=json
        echo.
        echo # Features
        echo MULTI_TENANCY=false
        echo API_RATE_LIMIT=true
        echo ADVANCED_ANALYTICS=true
        echo WEBHOOK_SUPPORT=true
        echo BACKGROUND_JOBS=true
    ) > .env
    echo [OK] .env file created
    echo [WARNING] Please update .env with your configuration
    echo.
)

REM Start the server
cls
echo.
echo ==============================================================
echo              Starting BusinessHub Pro Server
echo ==============================================================
echo.
echo  ^ Home Page:           http://localhost:3000
echo  ^ Client Dashboard:    http://localhost:3000/dashboard
echo  ^ Admin Dashboard:     http://localhost:3000/admin
echo  ^ API Documentation:   http://localhost:3000/api-docs
echo  ^ API Health:          http://localhost:3000/api/health
echo.
echo ==============================================================
echo.

if exist "app-initialization.js" (
    node app-initialization.js
) else (
    call npm start
)

pause
