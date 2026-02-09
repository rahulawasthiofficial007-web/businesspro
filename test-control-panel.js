/**
 * Control Panel, Admin Dashboard & Client Dashboard Integration Test Suite
 * Tests all functionality for client management, sales records, pricing, and social media integration
 */

const axios = require('axios');
const fs = require('fs');

const API_BASE_URL = 'http://localhost:3000/api';
let testResults = {
  passed: 0,
  failed: 0,
  tests: []
};

// Test data
let testAuthToken = null;
let testUserId = null;
let testClientId = null;
let testSaleId = null;
let testPlanId = null;

// Color codes for console output
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m'
};

// Utility function to log test results
function logTest(testName, success, details = '') {
  const status = success ? `${colors.green}✓ PASS${colors.reset}` : `${colors.red}✗ FAIL${colors.reset}`;
  console.log(`${status} - ${testName}`);
  if (details) console.log(`  ${colors.cyan}${details}${colors.reset}`);
  
  testResults.tests.push({
    name: testName,
    success,
    details
  });
  
  if (success) testResults.passed++;
  else testResults.failed++;
}

// Create API client
const api = axios.create({
  baseURL: API_BASE_URL,
  validateStatus: () => true
});

// Test Authentication
async function testAuth() {
  console.log(`\n${colors.blue}═══════════════════════════════════════${colors.reset}`);
  console.log(`${colors.blue}AUTHENTICATION TESTS${colors.reset}`);
  console.log(`${colors.blue}═══════════════════════════════════════${colors.reset}`);

  try {
    // Test registration
    const registerRes = await api.post('/auth/register', {
      email: `testuser${Date.now()}@example.com`,
      password: 'TestPassword123!',
      first_name: 'Test',
      last_name: 'User'
    });

    if (registerRes.status === 201) {
      logTest('User Registration', true, `User created with ID: ${registerRes.data.user?.id}`);
    } else {
      logTest('User Registration', false, `Status: ${registerRes.status}`);
    }

    // Test login
    const loginRes = await api.post('/auth/login', {
      email: registerRes.data.user?.email || 'admin@businesshub.com',
      password: 'TestPassword123!' || 'admin123'
    });

    if (loginRes.status === 200 && loginRes.data.token) {
      testAuthToken = loginRes.data.token;
      testUserId = loginRes.data.user?.id;
      api.defaults.headers.common['Authorization'] = `Bearer ${testAuthToken}`;
      logTest('User Login', true, `Token obtained: ${testAuthToken?.substring(0, 20)}...`);
    } else {
      logTest('User Login', false, `Status: ${loginRes.status}`);
    }
  } catch (error) {
    logTest('Authentication', false, error.message);
  }
}

// Test Control Panel - Dashboard
async function testDashboard() {
  console.log(`\n${colors.blue}═══════════════════════════════════════${colors.reset}`);
  console.log(`${colors.blue}CONTROL PANEL - DASHBOARD TESTS${colors.reset}`);
  console.log(`${colors.blue}═══════════════════════════════════════${colors.reset}`);

  try {
    // Test Get Dashboard Stats
    const statsRes = await api.get('/dashboard/stats');
    if (statsRes.status === 200) {
      logTest('Get Dashboard Stats', true, `Total Clients: ${statsRes.data.totalClients}, Total Sales: $${statsRes.data.totalSales}`);
    } else {
      logTest('Get Dashboard Stats', false, `Status: ${statsRes.status}`);
    }

    // Test Get Recent Activity
    const activityRes = await api.get('/activity/recent');
    if (activityRes.status === 200) {
      logTest('Get Recent Activity', true, `Activities retrieved: ${activityRes.data.activities?.length || 0}`);
    } else {
      logTest('Get Recent Activity', false, `Status: ${activityRes.status}`);
    }
  } catch (error) {
    logTest('Dashboard Tests', false, error.message);
  }
}

// Test Control Panel - Clients Management
async function testClientsManagement() {
  console.log(`\n${colors.blue}═══════════════════════════════════════${colors.reset}`);
  console.log(`${colors.blue}CONTROL PANEL - CLIENTS MANAGEMENT${colors.reset}`);
  console.log(`${colors.blue}═══════════════════════════════════════${colors.reset}`);

  try {
    // Get all clients
    const getRes = await api.get('/clients');
    if (getRes.status === 200) {
      logTest('Get All Clients', true, `Clients retrieved: ${getRes.data.clients?.length || 0}`);
    } else {
      logTest('Get All Clients', false, `Status: ${getRes.status}`);
    }

    // Add new client
    const addRes = await api.post('/clients', {
      name: `Test Client ${Date.now()}`,
      email: `client${Date.now()}@example.com`,
      phone: '+1234567890',
      plan: 'Standard'
    });

    if (addRes.status === 201 && addRes.data.client?.id) {
      testClientId = addRes.data.client.id;
      logTest('Add New Client', true, `Client ID: ${testClientId}`);
    } else {
      logTest('Add New Client', false, `Status: ${addRes.status}`);
    }

    // Get single client
    if (testClientId) {
      const getOneRes = await api.get(`/clients/${testClientId}`);
      if (getOneRes.status === 200) {
        logTest('Get Single Client', true, `Name: ${getOneRes.data.client?.name}`);
      } else {
        logTest('Get Single Client', false, `Status: ${getOneRes.status}`);
      }
    }

    // Delete client
    if (testClientId) {
      const deleteRes = await api.delete(`/clients/${testClientId}`);
      if (deleteRes.status === 200) {
        logTest('Delete Client', true, 'Client deleted successfully');
      } else {
        logTest('Delete Client', false, `Status: ${deleteRes.status}`);
      }
    }
  } catch (error) {
    logTest('Clients Management', false, error.message);
  }
}

// Test Control Panel - Sales Records
async function testSalesRecords() {
  console.log(`\n${colors.blue}═══════════════════════════════════════${colors.reset}`);
  console.log(`${colors.blue}CONTROL PANEL - SALES RECORDS${colors.reset}`);
  console.log(`${colors.blue}═══════════════════════════════════════${colors.reset}`);

  try {
    // Get all sales
    const getRes = await api.get('/sales');
    if (getRes.status === 200) {
      logTest('Get All Sales', true, `Sales records: ${getRes.data.sales?.length || 0}`);
    } else {
      logTest('Get All Sales', false, `Status: ${getRes.status}`);
    }

    // Create sale first (add client if needed)
    const clientRes = await api.post('/clients', {
      name: `Sale Test Client ${Date.now()}`,
      email: `saleclient${Date.now()}@example.com`,
      phone: '+1987654321',
      plan: 'Pro'
    });

    if (clientRes.status === 201) {
      testClientId = clientRes.data.client?.id;

      // Add sale record
      const addSaleRes = await api.post('/sales', {
        clientId: testClientId,
        amount: 299.99,
        plan: 'Professional Plan',
        status: 'completed'
      });

      if (addSaleRes.status === 201 && addSaleRes.data.sale?.id) {
        testSaleId = addSaleRes.data.sale.id;
        logTest('Add Sale Record', true, `Sale ID: ${testSaleId}, Amount: $${addSaleRes.data.sale?.amount}`);
      } else {
        logTest('Add Sale Record', false, `Status: ${addSaleRes.status}`);
      }

      // Delete sale
      if (testSaleId) {
        const deleteRes = await api.delete(`/sales/${testSaleId}`);
        if (deleteRes.status === 200) {
          logTest('Delete Sale Record', true, 'Sale deleted successfully');
        } else {
          logTest('Delete Sale Record', false, `Status: ${deleteRes.status}`);
        }
      }
    }
  } catch (error) {
    logTest('Sales Records', false, error.message);
  }
}

// Test Control Panel - Pricing & Plans
async function testPlans() {
  console.log(`\n${colors.blue}═══════════════════════════════════════${colors.reset}`);
  console.log(`${colors.blue}CONTROL PANEL - PRICING & PLANS${colors.reset}`);
  console.log(`${colors.blue}═══════════════════════════════════════${colors.reset}`);

  try {
    // Get all plans
    const getRes = await api.get('/plans');
    if (getRes.status === 200) {
      logTest('Get All Plans', true, `Plans retrieved: ${getRes.data.plans?.length || 0}`);
    } else {
      logTest('Get All Plans', false, `Status: ${getRes.status}`);
    }

    // Create new plan
    const createRes = await api.post('/plans', {
      name: `Test Plan ${Date.now()}`,
      price: 199.99,
      features: 'Feature 1,Feature 2,Feature 3,Feature 4',
      billingCycle: 'monthly'
    });

    if (createRes.status === 201 && createRes.data.plan?.id) {
      testPlanId = createRes.data.plan.id;
      logTest('Create New Plan', true, `Plan ID: ${testPlanId}, Price: $${createRes.data.plan?.price}`);
    } else {
      logTest('Create New Plan', false, `Status: ${createRes.status}`);
    }

    // Delete plan
    if (testPlanId) {
      const deleteRes = await api.delete(`/plans/${testPlanId}`);
      if (deleteRes.status === 200) {
        logTest('Delete Plan', true, 'Plan deleted successfully');
      } else {
        logTest('Delete Plan', false, `Status: ${deleteRes.status}`);
      }
    }
  } catch (error) {
    logTest('Plans Management', false, error.message);
  }
}

// Test Control Panel - Social Media Integration
async function testSocialIntegration() {
  console.log(`\n${colors.blue}═══════════════════════════════════════${colors.reset}`);
  console.log(`${colors.blue}CONTROL PANEL - SOCIAL MEDIA INTEGRATION${colors.reset}`);
  console.log(`${colors.blue}═══════════════════════════════════════${colors.reset}`);

  try {
    // Get integrations
    const getRes = await api.get('/social/integrations');
    if (getRes.status === 200) {
      logTest('Get Social Integrations', true, `Integrations: ${getRes.data.integrations?.length || 0}`);
    } else {
      logTest('Get Social Integrations', false, `Status: ${getRes.status}`);
    }

    // Connect social medias
    const platforms = ['facebook', 'instagram', 'twitter', 'linkedin', 'youtube', 'tiktok'];
    let integrationsToDelete = [];

    for (const platform of platforms) {
      const connectRes = await api.post('/social/connect', { platform });
      if (connectRes.status === 201) {
        integrationsToDelete.push(connectRes.data.integration?.id);
        logTest(`Connect ${platform.charAt(0).toUpperCase() + platform.slice(1)}`, true, 'Platform connected');
      } else {
        logTest(`Connect ${platform.charAt(0).toUpperCase() + platform.slice(1)}`, false, `Status: ${connectRes.status}`);
      }
    }

    // Disconnect one integration
    if (integrationsToDelete.length > 0) {
      const disconnectRes = await api.delete(`/social/disconnect/${integrationsToDelete[0]}`);
      if (disconnectRes.status === 200) {
        logTest('Disconnect Integration', true, 'Integration disconnected successfully');
      } else {
        logTest('Disconnect Integration', false, `Status: ${disconnectRes.status}`);
      }
    }
  } catch (error) {
    logTest('Social Media Integration', false, error.message);
  }
}

// Test Control Panel - Analytics
async function testAnalytics() {
  console.log(`\n${colors.blue}═══════════════════════════════════════${colors.reset}`);
  console.log(`${colors.blue}CONTROL PANEL - ANALYTICS${colors.reset}`);
  console.log(`${colors.blue}═══════════════════════════════════════${colors.reset}`);

  try {
    const analyticsRes = await api.get('/analytics/data');
    if (analyticsRes.status === 200) {
      logTest('Get Analytics Data', true, 
        `Sales labels: ${analyticsRes.data.salesLabels?.length || 0}, Plan data: ${analyticsRes.data.planData?.length || 0}`);
    } else {
      logTest('Get Analytics Data', false, `Status: ${analyticsRes.status}`);
    }
  } catch (error) {
    logTest('Analytics', false, error.message);
  }
}

// Test Database Connectivity
async function testDatabase() {
  console.log(`\n${colors.blue}═══════════════════════════════════════${colors.reset}`);
  console.log(`${colors.blue}DATABASE CONNECTIVITY TESTS${colors.reset}`);
  console.log(`${colors.blue}═══════════════════════════════════════${colors.reset}`);

  try {
    const healthRes = await api.get('/health');
    if (healthRes.status === 200 && healthRes.data.database?.status === 'healthy') {
      logTest('Database Connection', true, `Database type: ${healthRes.data.database?.type}`);
    } else {
      logTest('Database Connection', false, `Status: ${healthRes.status}`);
    }
  } catch (error) {
    logTest('Database Tests', false, error.message);
  }
}

// Test File Accessibility
async function testFileAccessibility() {
  console.log(`\n${colors.blue}═══════════════════════════════════════${colors.reset}`);
  console.log(`${colors.blue}FILE ACCESSIBILITY TESTS${colors.reset}`);
  console.log(`${colors.blue}═══════════════════════════════════════${colors.reset}`);

  const files = [
    { path: './control-panel.html', name: 'Control Panel (control-panel.html)' },
    { path: './admin-dashboard.html', name: 'Admin Dashboard (admin-dashboard.html)' },
    { path: './client-dashboard.html', name: 'Client Dashboard (client-dashboard.html)' },
    { path: './backend-api.js', name: 'Backend API (backend-api.js)' },
    { path: './package.json', name: 'Package Config (package.json)' }
  ];

  files.forEach(file => {
    const exists = fs.existsSync(file.path);
    logTest(`File: ${file.name}`, exists, exists ? 'File accessible' : 'File not found');
  });
}

// Generate Summary Report
function generateSummary() {
  console.log(`\n${colors.blue}═══════════════════════════════════════${colors.reset}`);
  console.log(`${colors.blue}CONTROL PANEL TEST SUMMARY${colors.reset}`);
  console.log(`${colors.blue}═══════════════════════════════════════${colors.reset}`);

  console.log(`\n${colors.green}✓ PASSED: ${testResults.passed}${colors.reset}`);
  console.log(`${colors.red}✗ FAILED: ${testResults.failed}${colors.reset}`);
  console.log(`Total Tests: ${testResults.passed + testResults.failed}`);
  console.log(`Success Rate: ${Math.round((testResults.passed / (testResults.passed + testResults.failed)) * 100)}%`);

  // Write detailed report to file
  const report = {
    timestamp: new Date().toISOString(),
    summary: {
      totalTests: testResults.passed + testResults.failed,
      passed: testResults.passed,
      failed: testResults.failed,
      successRate: Math.round((testResults.passed / (testResults.passed + testResults.failed)) * 100) + '%'
    },
    tests: testResults.tests,
    systemInfo: {
      nodeVersion: process.version,
      platform: process.platform,
      database: 'SQLite + PostgreSQL (Fallback)',
      apiUrl: API_BASE_URL
    }
  };

  fs.writeFileSync('test-control-panel-report.json', JSON.stringify(report, null, 2));
  console.log(`\n📄 Detailed report saved to: test-control-panel-report.json`);

  console.log(`\n${colors.cyan}═══════════════════════════════════════${colors.reset}`);
  console.log(`${colors.cyan}🎉 CONTROL PANEL TESTING COMPLETE!${colors.reset}`);
  console.log(`${colors.cyan}═══════════════════════════════════════${colors.reset}\n`);
}

// Main test runner
async function runAllTests() {
  console.log(`\n${colors.cyan}╔═══════════════════════════════════════╗${colors.reset}`);
  console.log(`${colors.cyan}║  CONTROL PANEL INTEGRATION TEST SUITE  ║${colors.reset}`);
  console.log(`${colors.cyan}╚═══════════════════════════════════════╝${colors.reset}`);
  console.log(`Starting tests at: ${new Date().toLocaleString()}\n`);

  // Run tests in sequence
  await testDatabase();
  await testFileAccessibility();
  await testAuth();
  await testDashboard();
  await testClientsManagement();
  await testSalesRecords();
  await testPlans();
  await testSocialIntegration();
  await testAnalytics();

  generateSummary();

  // Exit with appropriate code
  process.exit(testResults.failed > 0 ? 1 : 0);
}

// Run tests if this is the main module
if (require.main === module) {
  runAllTests().catch(error => {
    console.error(`${colors.red}Fatal Error:${colors.reset}`, error);
    process.exit(1);
  });
}

module.exports = { runAllTests, testResults };
