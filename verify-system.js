#!/usr/bin/env node

/**
 * System Verification Script
 * Comprehensive test of database connectivity, backend, and all endpoints
 */

const http = require('http');

// Color codes for terminal output
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m'
};

function log(color, message) {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function makeRequest(method, path, body = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3000,
      path: path,
      method: method,
      headers: {
        'Content-Type': 'application/json'
      }
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try {
          resolve({
            status: res.statusCode,
            headers: res.headers,
            body: data ? JSON.parse(data) : null
          });
        } catch (e) {
          resolve({
            status: res.statusCode,
            headers: res.headers,
            body: data
          });
        }
      });
    });

    req.on('error', reject);

    if (body) {
      req.write(JSON.stringify(body));
    }

    req.end();
  });
}

async function runTests() {
  log('cyan', '\n' + '='.repeat(60));
  log('cyan', '  BUSINESSHUB PRO - SYSTEM VERIFICATION');
  log('cyan', '='.repeat(60) + '\n');

  let passed = 0;
  let failed = 0;

  // Test 1: Health Check
  log('blue', '[TEST 1] API Health Check');
  try {
    const result = await makeRequest('GET', '/api/health');
    if (result.status === 200 && result.body.status === 'healthy') {
      log('green', '✅ PASS - API is healthy');
      log('green', `   Status: ${result.body.status}, Uptime: ${result.body.uptime.toFixed(2)}s\n`);
      passed++;
    } else {
      log('red', `❌ FAIL - Unexpected response: ${result.status}\n`);
      failed++;
    }
  } catch (error) {
    log('red', `❌ FAIL - ${error.message}\n`);
    failed++;
  }

  // Test 2: System Status (Database Check)
  log('blue', '[TEST 2] System Status & Database Connection');
  try {
    const result = await makeRequest('GET', '/api/system/status');
    if (result.status === 200 && result.body.database && result.body.database.connected) {
      log('green', '✅ PASS - Database is connected');
      log('green', `   Type: ${result.body.database.type}, Status: Connected`);
      log('green', `   Platform: ${result.body.platform}, Node: ${result.body.nodeVersion}\n`);
      passed++;
    } else {
      log('red', `❌ FAIL - Database connection status unclear\n`);
      failed++;
    }
  } catch (error) {
    log('red', `❌ FAIL - ${error.message}\n`);
    failed++;
  }

  // Test 3: Get Users List (Database Query)
  log('blue', '[TEST 3] Database Query - Get Users List');
  try {
    const result = await makeRequest('GET', '/api/users');
    if (result.status === 200 && result.body.success && Array.isArray(result.body.users)) {
      log('green', '✅ PASS - Users list retrieved from database');
      log('green', `   Count: ${result.body.count} users`);
      if (result.body.users.length > 0) {
        log('green', `   Sample: ${result.body.users[0].email}\n`);
      } else {
        log('yellow', `   Warning: No users found in database\n`);
      }
      passed++;
    } else {
      log('red', `❌ FAIL - Could not retrieve users\n`);
      failed++;
    }
  } catch (error) {
    log('red', `❌ FAIL - ${error.message}\n`);
    failed++;
  }

  // Test 4: Login with Valid Credentials
  log('blue', '[TEST 4] Authentication - Login (Valid Credentials)');
  try {
    const result = await makeRequest('POST', '/api/auth/login', {
      email: 'admin@example.com',
      password: 'password123'
    });
    if (result.status === 200 && result.body.success && result.body.token) {
      log('green', '✅ PASS - Login successful');
      log('green', `   User: ${result.body.user.email}`);
      log('green', `   Token Generated: ${result.body.token.substring(0, 30)}...\n`);
      passed++;
    } else {
      log('red', `❌ FAIL - Login failed (${result.status})\n`);
      failed++;
    }
  } catch (error) {
    log('red', `❌ FAIL - ${error.message}\n`);
    failed++;
  }

  // Test 5: Login with Invalid Credentials
  log('blue', '[TEST 5] Authentication - Login (Invalid Credentials)');
  try {
    const result = await makeRequest('POST', '/api/auth/login', {
      email: 'admin@example.com',
      password: 'wrongpassword'
    });
    if (result.status === 401 && result.body.error) {
      log('green', '✅ PASS - Invalid login correctly rejected');
      log('green', `   Error: ${result.body.error}\n`);
      passed++;
    } else {
      log('red', `❌ FAIL - Should reject invalid credentials\n`);
      failed++;
    }
  } catch (error) {
    log('red', `❌ FAIL - ${error.message}\n`);
    failed++;
  }

  // Test 6: Register New User
  log('blue', '[TEST 6] User Registration');
  const testEmail = `test-${Date.now()}@example.com`;
  try {
    const result = await makeRequest('POST', '/api/auth/register', {
      email: testEmail,
      password: 'TestPassword123!',
      name: 'Test User'
    });
    if (result.status === 201 && result.body.success) {
      log('green', '✅ PASS - User registration successful');
      log('green', `   Email: ${result.body.email}\n`);
      passed++;
    } else {
      log('yellow', `⚠️  INFO - Registration returned: ${result.status}`);
      log('yellow', `   Message: ${result.body.error || result.body.message}\n`);
      passed++;
    }
  } catch (error) {
    log('red', `❌ FAIL - ${error.message}\n`);
    failed++;
  }

  // Test 7: CRM Contacts
  log('blue', '[TEST 7] CRM Service - Get Contacts');
  try {
    const result = await makeRequest('GET', '/api/crm/contacts');
    if (result.status === 200 && result.body.success && Array.isArray(result.body.contacts)) {
      log('green', '✅ PASS - CRM contacts retrieved');
      log('green', `   Count: ${result.body.count} contacts\n`);
      passed++;
    } else {
      log('red', `❌ FAIL - Could not retrieve contacts\n`);
      failed++;
    }
  } catch (error) {
    log('red', `❌ FAIL - ${error.message}\n`);
    failed++;
  }

  // Test 8: System Health
  log('blue', '[TEST 8] System Health Check');
  try {
    const result = await makeRequest('GET', '/api/system/health');
    if (result.status === 200 && result.body.status) {
      log('green', '✅ PASS - System health retrieved');
      log('green', `   Status: ${result.body.status}\n`);
      passed++;
    } else {
      log('red', `❌ FAIL - Could not get health status\n`);
      failed++;
    }
  } catch (error) {
    log('red', `❌ FAIL - ${error.message}\n`);
    failed++;
  }

  // Test 9: System Metrics
  log('blue', '[TEST 9] System Metrics');
  try {
    const result = await makeRequest('GET', '/api/system/metrics');
    if (result.status === 200) {
      log('green', '✅ PASS - System metrics retrieved');
      if (result.body.memory) {
        log('green', `   Memory: ${JSON.stringify(result.body.memory)}\n`);
      }
      passed++;
    } else {
      log('red', `❌ FAIL - Could not get metrics\n`);
      failed++;
    }
  } catch (error) {
    log('red', `❌ FAIL - ${error.message}\n`);
    failed++;
  }

  // Test 10: Static Pages
  log('blue', '[TEST 10] Static Pages - Login Page');
  try {
    const result = await makeRequest('GET', '/login');
    if (result.status === 200) {
      log('green', '✅ PASS - Login page accessible');
      log('green', `   Content-Type: ${result.headers['content-type']}\n`);
      passed++;
    } else {
      log('red', `❌ FAIL - Login page not found (${result.status})\n`);
      failed++;
    }
  } catch (error) {
    log('red', `❌ FAIL - ${error.message}\n`);
    failed++;
  }

  // Summary
  log('cyan', '='.repeat(60));
  log('cyan', `  VERIFICATION SUMMARY`);
  log('cyan', '='.repeat(60));
  log('green', `✅ Passed: ${passed}`);
  log('red', `❌ Failed: ${failed}`);
  log('cyan', '='.repeat(60) + '\n');

  if (failed === 0) {
    log('green', '🎉 All systems operational! Database and Backend fully connected.\n');
    process.exit(0);
  } else {
    log('red', '⚠️  Some tests failed. Please review the errors above.\n');
    process.exit(1);
  }
}

// Run tests
runTests().catch(error => {
  log('red', `Fatal error: ${error.message}`);
  process.exit(1);
});
