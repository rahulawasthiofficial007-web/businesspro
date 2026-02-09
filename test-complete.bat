@echo off
REM Comprehensive SaaS API Test Suite
REM Tests all major endpoints and features

echo.
echo ====================================
echo BUSINESSHUB PRO - COMPREHENSIVE TEST
echo ====================================
echo.

echo [1/10] Testing Health Endpoint...
curl -s http://localhost:3000/api/health
echo.
echo.

echo [2/10] Testing Homepage...
curl -s -I http://localhost:3000 | findstr "HTTP"
echo.
echo.

echo [3/10] Testing Login Success...
curl -s -X POST http://localhost:3000/api/auth/login ^
  -H "Content-Type: application/json" ^
  -d "{\"email\":\"admin@example.com\",\"password\":\"password123\"}"
echo.
echo.

echo [4/10] Testing Login Failure (wrong password)...
curl -s -X POST http://localhost:3000/api/auth/login ^
  -H "Content-Type: application/json" ^
  -d "{\"email\":\"admin@example.com\",\"password\":\"wrongpassword\"}"
echo.
echo.

echo [5/10] Testing Register New User...
curl -s -X POST http://localhost:3000/api/auth/register ^
  -H "Content-Type: application/json" ^
  -d "{\"email\":\"newuser@example.com\",\"password\":\"testpass123\"}"
echo.
echo.

echo [6/10] Testing User Lookup...
curl -s -X GET "http://localhost:3000/api/users" ^
  -H "Content-Type: application/json"
echo.
echo.

echo [7/10] Testing Admin Dashboard...
curl -s -I http://localhost:3000/admin | findstr "HTTP"
echo.
echo.

echo [8/10] Testing Client Dashboard...
curl -s -I http://localhost:3000/client | findstr "HTTP"
echo.
echo.

echo [9/10] Testing CRM Service...
curl -s http://localhost:3000/api/crm/contacts
echo.
echo.

echo [10/10] Testing System Status...
curl -s http://localhost:3000/api/system/status
echo.
echo.

echo ====================================
echo TEST SUITE COMPLETE
echo ====================================
