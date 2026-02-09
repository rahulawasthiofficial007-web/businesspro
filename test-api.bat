@echo off
REM Test API endpoints
echo Testing Login Endpoint...
curl -s -X POST http://localhost:3000/api/auth/login ^
  -H "Content-Type: application/json" ^
  -d "{\"email\":\"admin@example.com\",\"password\":\"password123\"}"
echo.
echo.
echo Testing Health Endpoint...
curl -s http://localhost:3000/api/health
echo.
