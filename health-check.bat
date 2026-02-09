@echo off
REM System Health Check Script
REM Quick verification that all components are running

cls
echo.
echo ============================================================
echo  BUSINESSHUB PRO - QUICK HEALTH CHECK
echo ============================================================  
echo.

REM Check if Node.js is running
echo [1/5] Checking Node.js Server...
netstat -ano | find "3000" >nul
if %errorlevel%==0 (
    echo [OK] Server running on port 3000
) else (
    echo [ERROR] Server not found on port 3000
    echo Starting server...
    start cmd /k "cd %~dp0 && npm start"
    timeout /t 5
)

REM Check health endpoint
echo.
echo [2/5] Checking API Health...
curl -s http://localhost:3000/api/health >nul 2>&1
if %errorlevel%==0 (
    echo [OK] Health endpoint responding
    for /f "usebackq delims=" %%A in (`curl -s http://localhost:3000/api/health`) do (
        echo     Response: %%A
    )
) else (
    echo [ERROR] Health endpoint not responding
)

REM Check database connection
echo.
echo [3/5] Checking Database Connection...
curl -s http://localhost:3000/api/system/status >nul 2>&1
if %errorlevel%==0 (
    echo [OK] Database status endpoint responding
    for /f "usebackq delims=" %%A in (`curl -s http://localhost:3000/api/system/status ^| find "connected"`) do (
        echo     Status: %%A
    )
) else (
    echo [ERROR] Database status endpoint failed
)

REM Check authentication
echo.
echo [4/5] Checking Authentication...
curl -s -X POST http://localhost:3000/api/auth/login ^
  -H "Content-Type: application/json" ^
  -d "{\"email\":\"admin@example.com\",\"password\":\"password123\"}" >nul 2>&1
if %errorlevel%==0 (
    echo [OK] Login endpoint responding
) else (
    echo [ERROR] Login endpoint failed
)

REM Check file system
echo.
echo [5/5] Checking File System...
if exist "%~dp0data\sqlite.db" (
    echo [OK] Database file exists
) else (
    echo [ERROR] Database file not found
)

if exist "%~dp0login.html" (
    echo [OK] Login page exists
) else (
    echo [ERROR] Login page not found
)

if exist "%~dp0app-initialization.js" (
    echo [OK] Server application exists
) else (
    echo [ERROR] Server application not found
)

echo.
echo ============================================================
echo  HEALTH CHECK COMPLETE
echo ============================================================
echo.
pause
