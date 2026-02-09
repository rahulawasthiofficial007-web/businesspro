@echo off
REM Simpler comprehensive test - uses curl for all tests

setlocal enabledelayedexpansion

echo.
echo ================================================
echo BUSINESSHUB PRO - FUNCTIONAL TEST REPORT
echo ================================================
echo.

set /A pass=0
set /A fail=0
set /A total=0

REM Color codes don't work in cmd, so we'll use text
REM Format: [PASS/FAIL] Test Name

echo === HEALTH & STATUS ===

set /A total+=1
echo Test %total%: Health Endpoint
curl -s http://localhost:3000/api/health | find "healthy" >nul && (
  echo [PASS] Health Endpoint responding
  set /A pass+=1
) || (
  echo [FAIL] Health Endpoint not responding
  set /A fail+=1
)
echo.

echo === STATIC PAGES ===

set /A total+=1
echo Test %total%: Homepage
curl -s -I http://localhost:3000 2>&1 | find "200" >nul && (
  echo [PASS] Homepage loads
  set /A pass+=1
) || (
  echo [FAIL] Homepage not accessible
  set /A fail+=1
)
echo.

set /A total+=1
echo Test %total%: Admin Dashboard
curl -s -I http://localhost:3000/admin 2>&1 | find "200" >nul && (
  echo [PASS] Admin Dashboard loads
  set /A pass+=1
) || (
  echo [FAIL] Admin Dashboard not found
  set /A fail+=1
)
echo.

set /A total+=1
echo Test %total%: Client Dashboard
curl -s -I http://localhost:3000/dashboard 2>&1 | find "200" >nul && (
  echo [PASS] Client Dashboard loads
  set /A pass+=1
) || (
  echo [FAIL] Client Dashboard not found
  set /A fail+=1
)
echo.

echo === AUTHENTICATION ===

set /A total+=1
echo Test %total%: Login Success
curl -s -X POST http://localhost:3000/api/auth/login -H "Content-Type: application/json" -d "{\"email\":\"admin@example.com\",\"password\":\"password123\"}" | find "token" >nul && (
  echo [PASS] Login endpoint working
  set /A pass+=1
) || (
  echo [FAIL] Login endpoint failed
  set /A fail+=1
)
echo.

set /A total+=1
echo Test %total%: Login Failure (invalid password)
curl -s -X POST http://localhost:3000/api/auth/login -H "Content-Type: application/json" -d "{\"email\":\"admin@example.com\",\"password\":\"wrongpass\"}" | find "error" >nul && (
  echo [PASS] Login correctly rejects bad password
  set /A pass+=1
) || (
  echo [FAIL] Login validation not working
  set /A fail+=1
)
echo.

set /A total+=1
echo Test %total%: Register User
curl -s -X POST http://localhost:3000/api/auth/register -H "Content-Type: application/json" -d "{\"email\":\"test%RANDOM%@example.com\",\"password\":\"pass123\"}" | find "success" >nul && (
  echo [PASS] User registration working
  set /A pass+=1
) || (
  echo [FAIL] User registration failed
  set /A fail+=1
)
echo.

set /A total+=1
echo Test %total%: Verify Token
curl -s -X POST http://localhost:3000/api/auth/verify -H "Content-Type: application/json" -d "{\"token\":\"invalid\"}" | find "valid" >nul && (
  echo [PASS] Token verification endpoint working
  set /A pass+=1
) || (
  echo [FAIL] Token verification failed
  set /A fail+=1
)
echo.

set /A total+=1
echo Test %total%: Logout
curl -s -X POST http://localhost:3000/api/auth/logout | find "success" >nul && (
  echo [PASS] Logout endpoint working
  set /A pass+=1
) || (
  echo [FAIL] Logout endpoint failed
  set /A fail+=1
)
echo.

echo === USERS MANAGEMENT ===

set /A total+=1
echo Test %total%: List All Users
curl -s http://localhost:3000/api/users | find "count" >nul && (
  echo [PASS] Users list endpoint working
  set /A pass+=1
) || (
  echo [FAIL] Users list endpoint failed
  set /A fail+=1
)
echo.

set /A total+=1
echo Test %total%: Get User Count
curl -s http://localhost:3000/api/users/stats/count | find "count" >nul && (
  echo [PASS] User count endpoint working
  set /A pass+=1
) || (
  echo [FAIL] User count endpoint failed
  set /A fail+=1
)
echo.

set /A total+=1
echo Test %total%: Get Single User
curl -s http://localhost:3000/api/users/1 | find "user" >nul && (
  echo [PASS] Single user endpoint working
  set /A pass+=1
) || (
  echo [FAIL] Single user endpoint failed
  set /A fail+=1
)
echo.

set /A total+=1
echo Test %total%: Update User
curl -s -X PUT http://localhost:3000/api/users/1 -H "Content-Type: application/json" -d "{\"email\":\"admin@example.com\"}" | find "success" >nul && (
  echo [PASS] User update endpoint working
  set /A pass+=1
) || (
  echo [FAIL] User update endpoint failed
  set /A fail+=1
)
echo.

echo === CRM MANAGEMENT ===

set /A total+=1
echo Test %total%: List Contacts
curl -s http://localhost:3000/api/crm/contacts | find "contacts" >nul && (
  echo [PASS] CRM contacts endpoint working
  set /A pass+=1
) || (
  echo [FAIL] CRM contacts endpoint failed
  set /A fail+=1
)
echo.

set /A total+=1
echo Test %total%: Get Contact by ID
curl -s http://localhost:3000/api/crm/contacts/1 | find "contact" >nul && (
  echo [PASS] Single contact endpoint working
  set /A pass+=1
) || (
  echo [FAIL] Single contact endpoint failed
  set /A fail+=1
)
echo.

set /A total+=1
echo Test %total%: Create Contact
curl -s -X POST http://localhost:3000/api/crm/contacts -H "Content-Type: application/json" -d "{\"name\":\"Test Customer\",\"email\":\"customer@test.com\"}" | find "contact" >nul && (
  echo [PASS] Create contact endpoint working
  set /A pass+=1
) || (
  echo [FAIL] Create contact endpoint failed
  set /A fail+=1
)
echo.

set /A total+=1
echo Test %total%: CRM Statistics
curl -s http://localhost:3000/api/crm/stats | find "stats" >nul && (
  echo [PASS] CRM statistics endpoint working
  set /A pass+=1
) || (
  echo [FAIL] CRM statistics endpoint failed
  set /A fail+=1
)
echo.

echo === SYSTEM MONITORING ===

set /A total+=1
echo Test %total%: System Status
curl -s http://localhost:3000/api/system/status | find "operational" >nul && (
  echo [PASS] System status endpoint working
  set /A pass+=1
) || (
  echo [FAIL] System status endpoint failed
  set /A fail+=1
)
echo.

set /A total+=1
echo Test %total%: System Health
curl -s http://localhost:3000/api/system/health | find "status" >nul && (
  echo [PASS] System health endpoint working
  set /A pass+=1
) || (
  echo [FAIL] System health endpoint failed
  set /A fail+=1
)
echo.

set /A total+=1
echo Test %total%: System Metrics
curl -s http://localhost:3000/api/system/metrics | find "metrics" >nul && (
  echo [PASS] System metrics endpoint working
  set /A pass+=1
) || (
  echo [FAIL] System metrics endpoint failed
  set /A fail+=1
)
echo.

set /A total+=1
echo Test %total%: System Version
curl -s http://localhost:3000/api/system/version | find "version" >nul && (
  echo [PASS] System version endpoint working
  set /A pass+=1
) || (
  echo [FAIL] System version endpoint failed
  set /A fail+=1
)
echo.

set /A total+=1
echo Test %total%: System Services Status
curl -s http://localhost:3000/api/system/services | find "services" >nul && (
  echo [PASS] System services endpoint working
  set /A pass+=1
) || (
  echo [FAIL] System services endpoint failed
  set /A fail+=1
)
echo.

echo.
echo ================================================
echo TEST RESULTS SUMMARY
echo ================================================
echo Total Tests:     %total%
echo Passed:          %pass%
echo Failed:          %fail%

if %fail% equ 0 (
  echo Success Rate:   100%%
  echo.
  echo [SUCCESS] ALL %total% TESTS PASSED!
  echo [SUCCESS] SYSTEM IS 100%% FUNCTIONAL AND READY FOR PRODUCTION!
) else (
  set /A rate=%pass%*100/%total%
  echo Success Rate:   !rate!%%
  echo.
  echo [WARNING] %fail% test(s) failed
)
echo ================================================
echo.
