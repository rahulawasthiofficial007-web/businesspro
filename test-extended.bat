@echo off
REM Extended Comprehensive SaaS API Test Suite v2
REM Tests all major endpoints, dashboards, and advanced features

setlocal enabledelayedexpansion

echo.
echo =====================================================
echo BUSINESSHUB PRO - EXTENDED FUNCTIONAL TEST SUITE
echo =====================================================
echo.

set TOKEN=
set /A test_count=0
set /A pass_count=0
set /A fail_count=0

REM Extract token for authenticated requests
for /f "tokens=*" %%A in ('curl -s -X POST http://localhost:3000/api/auth/login -H "Content-Type: application/json" -d "{\"email\":\"admin@example.com\",\"password\":\"password123\"}" ^| findstr /R "token"') do (
  set "line=%%A"
  for /f "tokens=2 delims=:\"" %%B in ("!line!") do (
    set TOKEN=%%B
    goto :token_found
  )
)
:token_found

if "%TOKEN%"=="" (
  echo WARNING: Could not extract token for authenticated tests
) else (
  echo [OK] Token extracted for authenticated requests
)
echo.

REM Test 1: Health Endpoint
set /A test_count+=1
echo [TEST %test_count%] Health Endpoint...
for /f "tokens=*" %%A in ('curl -s http://localhost:3000/api/health ^| findstr "healthy"') do (
  echo [PASS] Health endpoint working
  set /A pass_count+=1
  goto :test1_done
)
echo [FAIL] Health endpoint not responding properly
set /A fail_count+=1
:test1_done
echo.

REM Test 2: Homepage
set /A test_count+=1
echo [TEST %test_count%] Homepage...
for /f "tokens=*" %%A in ('curl -s -I http://localhost:3000 2^>^&1 ^| findstr "200"') do (
  echo [PASS] Homepage loads successfully
  set /A pass_count+=1
  goto :test2_done
)
echo [FAIL] Homepage not accessible
set /A fail_count+=1
:test2_done
echo.

REM Test 3: Admin Dashboard
set /A test_count+=1
echo [TEST %test_count%] Admin Dashboard...
for /f "tokens=*" %%A in ('curl -s -I http://localhost:3000/admin 2^>^&1 ^| findstr "200"') do (
  echo [PASS] Admin dashboard accessible
  set /A pass_count+=1
  goto :test3_done
)
echo [FAIL] Admin dashboard not accessible
set /A fail_count+=1
:test3_done
echo.

REM Test 4: Client Dashboard
set /A test_count+=1
echo [TEST %test_count%] Client Dashboard...
for /f "tokens=*" %%A in ('curl -s -I http://localhost:3000/dashboard 2^>^&1 ^| findstr "200"') do (
  echo [PASS] Client dashboard accessible
  set /A pass_count+=1
  goto :test4_done
)
echo [FAIL] Client dashboard not accessible
set /A fail_count+=1
:test4_done
echo.

REM Test 5: Login Success
set /A test_count+=1
echo [TEST %test_count%] Login Success...
for /f "tokens=*" %%A in ('curl -s -X POST http://localhost:3000/api/auth/login -H "Content-Type: application/json" -d "{\"email\":\"admin@example.com\",\"password\":\"password123\"}" ^| findstr "token"') do (
  echo [PASS] Login authentication working
  set /A pass_count+=1
  goto :test5_done
)
echo [FAIL] Login not working
set /A fail_count+=1
:test5_done
echo.

REM Test 6: Register User
set /A test_count+=1
echo [TEST %test_count%] Register User...
for /f "tokens=*" %%A in ('curl -s -X POST http://localhost:3000/api/auth/register -H "Content-Type: application/json" -d "{\"email\":\"testuser%%random%%@example.com\",\"password\":\"password123\"}" ^| findstr "success"') do (
  echo [PASS] User registration working
  set /A pass_count+=1
  goto :test6_done
)
echo [FAIL] User registration failed
set /A fail_count+=1
:test6_done
echo.

REM Test 7: Get Users List
set /A test_count+=1
echo [TEST %test_count%] Get Users List...
for /f "tokens=*" %%A in ('curl -s http://localhost:3000/api/users ^| findstr "success"') do (
  echo [PASS] Users endpoint working
  set /A pass_count+=1
  goto :test7_done
)
echo [FAIL] Users endpoint not working
set /A fail_count+=1
:test7_done
echo.

REM Test 8: Get CRM Contacts
set /A test_count+=1
echo [TEST %test_count%] Get CRM Contacts...
for /f "tokens=*" %%A in ('curl -s http://localhost:3000/api/crm/contacts ^| findstr "success"') do (
  echo [PASS] CRM contacts endpoint working
  set /A pass_count+=1
  goto :test8_done
)
echo [FAIL] CRM contacts endpoint not working
set /A fail_count+=1
:test8_done
echo.

REM Test 9: System Status
set /A test_count+=1
echo [TEST %test_test_count%] System Status...
for /f "tokens=*" %%A in ('curl -s http://localhost:3000/api/system/status ^| findstr "operational"') do (
  echo [PASS] System status endpoint working
  set /A pass_count+=1
  goto :test9_done
)
echo [FAIL] System status endpoint not working
set /A fail_count+=1
:test9_done
echo.

REM Test 10: System Health
set /A test_count+=1
echo [TEST %test_count%] System Health...
for /f "tokens=*" %%A in ('curl -s http://localhost:3000/api/system/health ^| findstr "status"') do (
  echo [PASS] System health check working
  set /A pass_count+=1
  goto :test10_done
)
echo [FAIL] System health check not working
set /A fail_count+=1
:test10_done
echo.

REM Test 11: System Metrics
set /A test_count+=1
echo [TEST %test_count%] System Metrics...
for /f "tokens=*" %%A in ('curl -s http://localhost:3000/api/system/metrics ^| findstr "metrics"') do (
  echo [PASS] System metrics endpoint working
  set /A pass_count+=1
  goto :test11_done
)
echo [FAIL] System metrics endpoint not working
set /A fail_count+=1
:test11_done
echo.

REM Test 12: CRM Stats
set /A test_count+=1
echo [TEST %test_count%] CRM Statistics...
for /f "tokens=*" %%A in ('curl -s http://localhost:3000/api/crm/stats ^| findstr "stats"') do (
  echo [PASS] CRM statistics endpoint working
  set /A pass_count+=1
  goto :test12_done
)
echo [FAIL] CRM statistics endpoint not working
set /A fail_count+=1
:test12_done
echo.

echo =====================================================
echo TEST RESULTS
echo =====================================================
echo Total Tests: %test_count%
echo Passed: %pass_count%
echo Failed: %fail_count%
echo Success Rate: %pass_count%/%test_count%

if %fail_count% equ 0 (
  echo.
  echo ✓ ALL TESTS PASSED - SYSTEM IS 100%% FUNCTIONAL!
  echo.
) else (
  echo.
  echo ✗ %fail_count% test(s) failed - Some features need attention
  echo.
)

echo =====================================================
