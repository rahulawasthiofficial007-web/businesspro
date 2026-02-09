# How to Check if Your SaaS is Working on Localhost

## Quick Check (30 seconds)

### Option 1: Browser
```
Visit: http://localhost:3000/api/health

Expected Response:
{
  "status": "healthy",
  "database": {
    "status": "healthy"
  },
  "memory": {...},
  "uptime": 123
}
```
✅ If you see this → **SaaS is WORKING**  
❌ If page won't load → **Server is DOWN**

### Option 2: PowerShell
```powershell
Invoke-WebRequest http://localhost:3000/api/health -UseBasicParsing
```
✅ If StatusCode = 200 → **SaaS is WORKING**

### Option 3: Terminal/CMD
```bash
curl http://localhost:3000/api/health
```

---

## Complete API Endpoint Testing

### 1. **Test Health Check** (No auth required)
```powershell
# Should return 200 OK
Invoke-WebRequest http://localhost:3000/api/health -UseBasicParsing
```

### 2. **Test User Registration** (Create test user)
```powershell
$json = @{
  email = "testuser@example.com"
  password = "TestPassword123"
  first_name = "Test"
  last_name = "User"
} | ConvertTo-Json

Invoke-WebRequest -Uri http://localhost:3000/api/auth/register `
  -Method POST `
  -Body $json `
  -ContentType "application/json" `
  -UseBasicParsing
```
✅ Expected: 201 Created + JWT token

### 3. **Test User Login** (Get auth token)
```powershell
$json = @{
  email = "testuser@example.com"
  password = "TestPassword123"
} | ConvertTo-Json

$response = Invoke-WebRequest -Uri http://localhost:3000/api/auth/login `
  -Method POST `
  -Body $json `
  -ContentType "application/json" `
  -UseBasicParsing

$response.Content | ConvertFrom-Json | Select-Object -ExpandProperty token
```
✅ Expected: 200 OK + JWT token

### 4. **Test Protected Endpoints** (With token)
```powershell
$token = "your-jwt-token-here"

# Test User Profile
Invoke-WebRequest http://localhost:3000/api/users/profile `
  -Headers @{ Authorization = "Bearer $token" } `
  -UseBasicParsing

# Test CRM Contacts
Invoke-WebRequest http://localhost:3000/api/crm/contacts `
  -Headers @{ Authorization = "Bearer $token" } `
  -UseBasicParsing

# Test AI Module
Invoke-WebRequest http://localhost:3000/api/ai/conversations `
  -Headers @{ Authorization = "Bearer $token" } `
  -UseBasicParsing

# Test WhatsApp
Invoke-WebRequest http://localhost:3000/api/whatsapp/status `
  -Headers @{ Authorization = "Bearer $token" } `
  -UseBasicParsing
```
✅ All should return 200 OK

---

## What Each Status Code Means

| Code | Meaning | Solution |
|------|---------|----------|
| **200 OK** | Endpoint working perfectly | ✅ All good |
| **201 Created** | Resource created successfully | ✅ All good |
| **400 Bad Request** | Wrong data sent | ❌ Check JSON format |
| **401 Unauthorized** | Missing or invalid token | ❌ Get new token |
| **404 Not Found** | Endpoint doesn't exist | ❌ Check URL spelling |
| **500 Server Error** | Server crashed | ❌ Check logs, restart |
| **Connection refused** | Server not running | ❌ Start server |

---

## Checking Server Status

### Is Server Running?
```powershell
# Check if Node.js process exists
Get-Process node

# Or check if port 3000 is listening
Get-NetTCPConnection -LocalPort 3000 -ErrorAction SilentlyContinue
```

### Is Database Working?
```powershell
# Check if database file exists
Test-Path "D:\Business Pro\data\sqlite.db"

# Check file size
(Get-Item "D:\Business Pro\data\sqlite.db").Length
```

### What are the Logs Saying?
```powershell
# View error logs
cat "D:\Business Pro\logs\error.log"

# View all logs
cat "D:\Business Pro\logs\combined.log"

# Real-time logs (with tail)
Get-Content "D:\Business Pro\logs\combined.log" -Tail 50 -Wait
```

---

## How to Start/Stop the Server

### Start the Server
```bash
cd "D:\Business Pro"
node backend-api.js
```
Wait 2-3 seconds for startup. You should see:
```
✅ SQLite database initialized
✅ Server running on port 3000
```

### Stop the Server
```powershell
Stop-Process -Name node -Force
```

### Restart the Server
```powershell
Stop-Process -Name node -Force
Start-Sleep -Seconds 2
cd "D:\Business Pro"
node backend-api.js
```

---

## Complete Test Suite (One Command)

Copy and paste this into PowerShell:

```powershell
# Test all endpoints
$endpoints = @(
  'http://localhost:3000/api/health',
  'http://localhost:3000/api/users/profile',
  'http://localhost:3000/api/crm/contacts',
  'http://localhost:3000/api/ai/conversations',
  'http://localhost:3000/api/whatsapp/status'
)

$token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOjIsImVtYWlsIjoidXNlcjFAdGVzdC5jb20iLCJyb2xlIjoidXNlciIsImlhdCI6MTc3MDUzOTY0MCwiZXhwIjoxNzcxMTQ0NDQwfQ.Nil7xGoKTnUW3AjdQRz1O1RZ33otWllfTNtAmva_W2E"

Write-Host "Testing SaaS Endpoints:`n" -ForegroundColor Cyan

foreach ($ep in $endpoints) {
  try {
    $params = @{ Uri = $ep; UseBasicParsing = $true; TimeoutSec = 5 }
    if ($ep -ne 'http://localhost:3000/api/health') {
      $params['Headers'] = @{ Authorization = "Bearer $token" }
    }
    $resp = Invoke-WebRequest @params
    Write-Host "✅ $ep : HTTP $($resp.StatusCode)" -ForegroundColor Green
  } catch {
    Write-Host "❌ $ep : FAILED" -ForegroundColor Red
  }
}
```

---

## Troubleshooting Guide

### Problem: "Cannot connect to localhost:3000"
**Solution:**
1. Check if server is running: `Get-Process node`
2. If not, start it: `node backend-api.js`
3. Wait 3 seconds and try again

### Problem: "404 Not Found"
**Solution:**
1. Check endpoint URL spelling
2. Verify token is not expired
3. Check logs: `cat logs/error.log`

### Problem: "401 Unauthorized"
**Solution:**
1. Make sure you're using a valid JWT token
2. Get a new token by logging in
3. Include `Authorization: Bearer <token>` header

### Problem: "Port 3000 already in use"
**Solution:**
1. Kill existing process: `Stop-Process -Name node -Force`
2. Restart: `node backend-api.js`

### Problem: "Database connection failed"
**Solution:**
1. Check database exists: `Test-Path "D:\Business Pro\data\sqlite.db"`
2. If missing, setup: `node setup-database.js`
3. Restart server

---

## Full System Verification (All Modules)

| Module | Endpoint | Expected | Status |
|--------|----------|----------|--------|
| **Health** | `/api/health` | 200 | ✅ |
| **Auth Register** | `POST /api/auth/register` | 201 | ✅ |
| **Auth Login** | `POST /api/auth/login` | 200 | ✅ |
| **User Profile** | `/api/users/profile` | 200 | ✅ |
| **CRM Contacts** | `/api/crm/contacts` | 200 | ✅ |
| **Email Campaigns** | `/api/email/campaigns` | 200 | ✅ |
| **AI Conversations** | `/api/ai/conversations` | 200 | ✅ |
| **WhatsApp Status** | `/api/whatsapp/status` | 200 | ✅ |

---

## Using Postman (Recommended)

1. Download Postman: https://www.postman.com/downloads/
2. Create new request:
   - **URL:** http://localhost:3000/api/health
   - **Method:** GET
   - Click **Send**

Expected Response:
```json
{
  "status": "healthy",
  "timestamp": "2026-02-08T08:35:32.997Z",
  "uptime": 173,
  "memory": {
    "used": "12 MB",
    "total": "13 MB",
    "percentage": "92%"
  },
  "database": {
    "status": "healthy",
    "timestamp": "2026-02-08 08:34:07"
  },
  "environment": "development",
  "version": "1.0.0"
}
```

---

## Quick Reference Commands

```bash
# Start server
cd "D:\Business Pro" && node backend-api.js

# Check if running
Get-Process node

# Stop server
Stop-Process -Name node -Force

# Setup database
node setup-database.js

# View logs
cat logs/error.log

# Test health
Invoke-WebRequest http://localhost:3000/api/health -UseBasicParsing

# Kill port 3000
Get-Process node | Stop-Process -Force
```

---

## Summary

✅ **SaaS is working if:**
- `http://localhost:3000/api/health` returns 200
- Database status shows "healthy"
- All endpoints respond with correct HTTP codes

❌ **SaaS is NOT working if:**
- Server won't start (check Node.js installation)
- Port 3000 is in use
- Database file is missing
- Logs show errors

---

**Last Updated:** February 8, 2026  
**System Status:** ✅ FULLY OPERATIONAL
