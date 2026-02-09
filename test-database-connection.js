# Frontend Database Connection Test
# This file tests the database connection from the frontend

console.log('🔍 Testing database connection from frontend...');

// Test database connection
const testDatabaseConnection = async () => {
  try {
    const response = await fetch('/api/health');
    const data = await response.json();
    
    console.log('✅ Database health check result:', data);
    
    if (data.status === 'healthy') {
      console.log('✅ Database connection successful');
      console.log('📊 Database:', data.database);
      console.log('📊 Uptime:', data.uptime + 's');
      console.log('📊 Memory:', data.memory);
      console.log('📊 Environment:', data.environment);
      return true;
    } else {
      console.log('❌ Database connection failed');
      console.log('❌ Error:', data.error);
      return false;
    }
  } catch (error) {
    console.error('❌ Database connection test failed:', error);
    return false;
  }
};

// Test API endpoints
const testAPIEndpoints = async () => {
  const endpoints = [
    '/api/auth/login',
    '/api/websites',
    '/api/templates',
    '/api/crm/contacts',
    '/api/analytics/dashboard'
  ];
  
  console.log('🔍 Testing API endpoints...');
  
  for (const endpoint of endpoints) {
    try {
      const response = await fetch(endpoint);
      if (response.ok) {
        console.log(`✅ ${endpoint} - Status: ${response.status}`);
      } else {
        console.log(`❌ ${endpoint} - Status: ${response.status}`);
      }
    } catch (error) {
      console.log(`❌ ${endpoint} - Error: ${error.message}`);
    }
  }
};

// Test database queries
const testDatabaseQueries = async () => {
  try {
    const response = await fetch('/api/analytics/dashboard');
    const data = await response.json();
    
    console.log('✅ Dashboard API test passed');
    console.log('📊 Response:', data);
    return true;
  } catch (error) {
    console.error('❌ Dashboard API test failed:', error);
    return false;
  }
};

// Run all tests
const runAllTests = async () => {
  console.log('🧪 Running frontend database tests...\n');
  
  const dbTest = await testDatabaseConnection();
  const apiTest = await testAPIEndpoints();
  const queryTest = await testDatabaseQueries();
  
  console.log('\n📊 Test Results:');
  console.log('  Database Connection:', dbTest ? '✅ PASS' : '❌ FAIL');
  console.log('  API Endpoints:', apiTest ? '✅ PASS' : '❌ FAIL');
  console.log('  Database Queries:', queryTest ? '✅ PASS' : '❌ FAIL');
  
  if (dbTest && apiTest && queryTest) {
    console.log('\n🎉 All tests passed! Database is properly connected.');
    console.log('🚀 Frontend can now communicate with the database.');
  } else {
    console.log('\n❌ Some tests failed. Please check the configuration.');
    console.log('🔧 Troubleshooting:');
    console.log('   1. Make sure PostgreSQL is running');
    console.log('   2. Check .env file configuration');
    console.log('   3. Verify database schema is applied');
    console.log('   - Run: psql -d businesshub_pro -c "SELECT COUNT(*) FROM users"');
    console.log('   - Check if tables exist: \\dt businesshub_pro \\dt');
    console.log('   - Test connection: psql -d businesshub_pro -c "SELECT NOW()"');
  }
};

// Auto-run tests if this file is executed directly
if (typeof window !== 'undefined') {
  runAllTests();
} else {
  // Export functions for use in HTML
  window.testDatabaseConnection = testDatabaseConnection;
  window.testAPIEndpoints = testAPIEndpoints;
  window.testDatabaseQueries = testDatabaseQueries;
  window.runAllTests = runAllTests;
}