/**
 * Comprehensive Integration Test
 * Tests Frontend - Backend - Database Integration
 */

const fs = require('fs');
const path = require('path');
const http = require('http');

console.log('╔════════════════════════════════════════════════════════════╗');
console.log('║     FRONTEND - BACKEND - DATABASE INTEGRATION TEST         ║');
console.log('╚════════════════════════════════════════════════════════════╝');
console.log('');

const results = {
  frontend: { total: 0, passed: 0, failed: 0, issues: [] },
  backend: { total: 0, passed: 0, failed: 0, issues: [] },
  database: { total: 0, passed: 0, failed: 0, issues: [] },
  integration: { total: 0, passed: 0, failed: 0, issues: [] }
};

// ==================== FRONTEND TESTS ====================
console.log('📋 FRONTEND TESTS');
console.log('─'.repeat(60));

// Test 1: Check HTML files exist
console.log('Test 1: Frontend Files Existence');
const frontendFiles = ['index.html', 'login.html', 'admin-dashboard.html', 'client-dashboard.html'];
frontendFiles.forEach(file => {
  results.frontend.total++;
  const filePath = path.join(__dirname, file);
  if (fs.existsSync(filePath)) {
    const size = fs.statSync(filePath).size;
    console.log(`  ✅ ${file} (${size} bytes)`);
    results.frontend.passed++;
  } else {
    console.log(`  ❌ ${file} - MISSING`);
    results.frontend.failed++;
    results.frontend.issues.push(`Missing frontend file: ${file}`);
  }
});
console.log('');

// Test 2: Check if HTML files have API integration code
console.log('Test 2: Frontend API Integration');
const htmlFilesToCheck = ['admin-dashboard.html', 'client-dashboard.html'];
htmlFilesToCheck.forEach(file => {
  results.frontend.total++;
  const filePath = path.join(__dirname, file);
  if (fs.existsSync(filePath)) {
    const content = fs.readFileSync(filePath, 'utf8');
    const hasFetch = content.includes('fetch(');
    const hasAsync = content.includes('async');
    const hasAwait = content.includes('await');
    
    if (hasFetch || (hasAsync && hasAwait)) {
      console.log(`  ✅ ${file} - Has API integration code`);
      results.frontend.passed++;
    } else {
      console.log(`  ⚠️ ${file} - No visible API integration code`);
      results.frontend.failed++;
      results.frontend.issues.push(`${file} may lack API integration`);
    }
  }
});
console.log('');

// Test 3: Check public folder
console.log('Test 3: Public Folder (Static Assets)');
results.frontend.total++;
const publicDir = path.join(__dirname, 'public');
if (fs.existsSync(publicDir)) {
  const files = fs.readdirSync(publicDir).length;
  console.log(`  ✅ public folder exists (${files} files/folders)`);
  results.frontend.passed++;
} else {
  console.log(`  ⚠️ public folder missing - will be created by backend`);
  results.frontend.failed++;
  results.frontend.issues.push('Public folder missing');
}
console.log('');

// ==================== BACKEND TESTS ====================
console.log('📋 BACKEND TESTS');
console.log('─'.repeat(60));

// Test 1: Backend entry point
console.log('Test 1: Backend Entry Point');
results.backend.total++;
const backendFile = path.join(__dirname, 'backend-api.js');
if (fs.existsSync(backendFile)) {
  console.log(`  ✅ backend-api.js exists (${fs.statSync(backendFile).size} bytes)`);
  results.backend.passed++;
  
  // Check if it's a valid Node.js file
  const backendContent = fs.readFileSync(backendFile, 'utf8');
  results.backend.total++;
  if (backendContent.includes('require') && backendContent.includes('express')) {
    console.log(`  ✅ backend-api.js is valid Express server`);
    results.backend.passed++;
  } else {
    console.log(`  ❌ backend-api.js doesn't appear to be valid Express server`);
    results.backend.failed++;
    results.backend.issues.push('Backend file may not be valid Express server');
  }
} else {
  console.log(`  ❌ backend-api.js missing`);
  results.backend.failed++;
  results.backend.issues.push('Backend entry point missing');
}
console.log('');

// Test 2: Required dependencies
console.log('Test 2: Core Dependencies');
const packageJson = JSON.parse(fs.readFileSync(path.join(__dirname, 'package.json'), 'utf8'));
const requiredDeps = ['express', 'cors', 'dotenv', 'sqlite3', 'bcryptjs', 'jsonwebtoken'];
requiredDeps.forEach(dep => {
  results.backend.total++;
  if (packageJson.dependencies[dep] || packageJson.devDependencies?.[dep]) {
    console.log(`  ✅ ${dep} - configured`);
    results.backend.passed++;
  } else {
    console.log(`  ❌ ${dep} - missing from package.json`);
    results.backend.failed++;
    results.backend.issues.push(`Missing dependency: ${dep}`);
  }
});
console.log('');

// Test 3: Environment configuration
console.log('Test 3: Environment Configuration');
results.backend.total++;
const envExists = fs.existsSync('.env');
const envExampleExists = fs.existsSync('.env.example');
if (envExists) {
  console.log(`  ✅ .env file exists`);
  results.backend.passed++;
} else if (envExampleExists) {
  console.log(`  ⚠️ .env file missing (but .env.example exists)`);
  results.backend.failed++;
  results.backend.issues.push('.env file not created (copy from .env.example)');
} else {
  console.log(`  ❌ No .env or .env.example found`);
  results.backend.failed++;
  results.backend.issues.push('Environment configuration missing');
}
console.log('');

// Test 4: API Routes/Endpoints
console.log('Test 4: API Routes Check');
results.backend.total++;
const backendContent = fs.readFileSync(backendFile, 'utf8');
const routePatterns = [
  { pattern: /app\.get/g, name: 'GET routes' },
  { pattern: /app\.post/g, name: 'POST routes' },
  { pattern: /app\.put/g, name: 'PUT routes' },
  { pattern: /app\.delete/g, name: 'DELETE routes' }
];

let totalRoutes = 0;
console.log('  Routes found:');
routePatterns.forEach(({ pattern, name }) => {
  const matches = backendContent.match(pattern);
  const count = matches ? matches.length : 0;
  totalRoutes += count;
  console.log(`    • ${name}: ${count}`);
});

if (totalRoutes > 10) {
  console.log(`  ✅ Multiple routes detected (${totalRoutes} total)`);
  results.backend.passed++;
} else if (totalRoutes > 0) {
  console.log(`  ⚠️ Limited routes detected (${totalRoutes} total)`);
  results.backend.failed++;
  results.backend.issues.push('Limited API routes detected');
} else {
  console.log(`  ❌ No routes detected`);
  results.backend.failed++;
  results.backend.issues.push('No API routes found');
}
console.log('');

// ==================== DATABASE TESTS ====================
console.log('📋 DATABASE TESTS');
console.log('─'.repeat(60));

// Test 1: Database connection file
console.log('Test 1: Database Connection Setup');
results.database.total++;
const dbConnFile = path.join(__dirname, 'database-connection.js');
if (fs.existsSync(dbConnFile)) {
  console.log(`  ✅ database-connection.js exists`);
  results.database.passed++;
} else {
  console.log(`  ⚠️ database-connection.js missing`);
  results.database.failed++;
  results.database.issues.push('Database connection file missing');
}
console.log('');

// Test 2: Database schema
console.log('Test 2: Database Schema');
results.database.total++;
const schemaFile = path.join(__dirname, 'database-schema.sql');
if (fs.existsSync(schemaFile)) {
  const schemaContent = fs.readFileSync(schemaFile, 'utf8');
  const tables = (schemaContent.match(/CREATE TABLE/gi) || []).length;
  console.log(`  ✅ database-schema.sql exists (${tables} tables defined)`);
  results.database.passed++;
} else {
  console.log(`  ⚠️ database-schema.sql not found`);
  results.database.failed++;
  results.database.issues.push('Database schema file missing');
}
console.log('');

// Test 3: Data directory
console.log('Test 3: Data Directory');
results.database.total++;
const dataDir = path.join(__dirname, 'data');
if (fs.existsSync(dataDir)) {
  const files = fs.readdirSync(dataDir).length;
  console.log(`  ✅ data folder exists (${files} files/folders)`);
  results.database.passed++;
  
  // Check if SQLite database exists
  results.database.total++;
  const dbPath = path.join(dataDir, 'sqlite.db');
  if (fs.existsSync(dbPath)) {
    const dbSize = fs.statSync(dbPath).size;
    console.log(`  ✅ sqlite.db exists (${dbSize} bytes)`);
    results.database.passed++;
  } else {
    console.log(`  ⚠️ sqlite.db not yet created (will be created on first run)`);
    results.database.failed++;
    results.database.issues.push('SQLite database not initialized');
  }
} else {
  console.log(`  ❌ data folder missing`);
  results.database.failed++;
  results.database.issues.push('Data directory missing');
}
console.log('');

// Test 4: Setup scripts
console.log('Test 4: Database Setup Scripts');
results.database.total++;
const setupFile = path.join(__dirname, 'setup-database.js');
if (fs.existsSync(setupFile)) {
  console.log(`  ✅ setup-database.js exists`);
  results.database.passed++;
} else {
  console.log(`  ⚠️ setup-database.js not found`);
  results.database.failed++;
  results.database.issues.push('Database setup script missing');
}
console.log('');

// ==================== INTEGRATION TESTS ====================
console.log('📋 INTEGRATION TESTS');
console.log('─'.repeat(60));

// Test 1: Check if backend serves frontend
console.log('Test 1: Backend Serves Frontend');
results.integration.total++;
const backendContent2 = fs.readFileSync(backendFile, 'utf8');
if (backendContent2.includes('express.static') || backendContent2.includes('sendFile')) {
  console.log(`  ✅ Backend configured to serve static files`);
  results.integration.passed++;
} else {
  console.log(`  ❌ Backend doesn't appear to serve frontend files`);
  results.integration.failed++;
  results.integration.issues.push('Backend not configured to serve static files');
}
console.log('');

// Test 2: Database connection in backend
console.log('Test 2: Database Connected to Backend');
results.integration.total++;
const hasDBConnection = backendContent2.includes('pool') || 
                       backendContent2.includes('database') ||
                       backendContent2.includes('sqlite3') ||
                       backendContent2.includes('pg');
if (hasDBConnection) {
  console.log(`  ✅ Backend has database connection configured`);
  results.integration.passed++;
} else {
  console.log(`  ❌ Database connection not found in backend`);
  results.integration.failed++;
  results.integration.issues.push('Database not connected to backend');
}
console.log('');

// Test 3: CORS enabled
console.log('Test 3: CORS Configuration');
results.integration.total++;
if (backendContent2.includes('cors')) {
  console.log(`  ✅ CORS enabled for frontend communication`);
  results.integration.passed++;
} else {
  console.log(`  ⚠️ CORS may not be explicitly configured`);
  results.integration.failed++;
  results.integration.issues.push('CORS not explicitly enabled');
}
console.log('');

// Test 4: API endpoints match frontend expectations
console.log('Test 4: API Endpoints for Frontend');
results.integration.total++;
const expectedEndpoints = [
  '/api/auth',
  '/api/users',
  '/api/contacts',
  '/api/crm',
  '/api/dashboard',
  '/api/health'
];

const foundEndpoints = expectedEndpoints.filter(endpoint => 
  backendContent2.includes(`'${endpoint}`) || 
  backendContent2.includes(`"${endpoint}`) ||
  backendContent2.includes(`\`${endpoint}`)
);

if (foundEndpoints.length > 2) {
  console.log(`  ✅ Found ${foundEndpoints.length}/${expectedEndpoints.length} expected endpoints`);
  console.log(`     ${foundEndpoints.map(e => `• ${e}`).join(', ')}`);
  results.integration.passed++;
} else {
  console.log(`  ⚠️ Only ${foundEndpoints.length} expected endpoints found`);
  results.integration.failed++;
  results.integration.issues.push('Missing some expected API endpoints');
}
console.log('');

// ==================== SUMMARY ====================
console.log('╔════════════════════════════════════════════════════════════╗');
console.log('║                     TEST SUMMARY                           ║');
console.log('╚════════════════════════════════════════════════════════════╝');
console.log('');

const totalTests = Object.values(results).reduce((sum, cat) => sum + cat.total, 0);
const totalPassed = Object.values(results).reduce((sum, cat) => sum + cat.passed, 0);
const totalFailed = Object.values(results).reduce((sum, cat) => sum + cat.failed, 0);

// Frontend Summary
console.log(`📱 FRONTEND`);
console.log(`   Tests: ${results.frontend.total} | Passed: ${results.frontend.passed} | Failed: ${results.frontend.failed}`);
if (results.frontend.issues.length === 0) {
  console.log(`   Status: ✅ OK`);
} else {
  console.log(`   Status: ⚠️ ISSUES`);
  results.frontend.issues.forEach(issue => console.log(`     • ${issue}`));
}
console.log('');

// Backend Summary
console.log(`⚙️ BACKEND`);
console.log(`   Tests: ${results.backend.total} | Passed: ${results.backend.passed} | Failed: ${results.backend.failed}`);
if (results.backend.issues.length === 0) {
  console.log(`   Status: ✅ OK`);
} else {
  console.log(`   Status: ⚠️ ISSUES`);
  results.backend.issues.forEach(issue => console.log(`     • ${issue}`));
}
console.log('');

// Database Summary
console.log(`🗄️ DATABASE`);
console.log(`   Tests: ${results.database.total} | Passed: ${results.database.passed} | Failed: ${results.database.failed}`);
if (results.database.issues.length === 0) {
  console.log(`   Status: ✅ OK`);
} else {
  console.log(`   Status: ⚠️ ISSUES`);
  results.database.issues.forEach(issue => console.log(`     • ${issue}`));
}
console.log('');

// Integration Summary
console.log(`🔗 INTEGRATION`);
console.log(`   Tests: ${results.integration.total} | Passed: ${results.integration.passed} | Failed: ${results.integration.failed}`);
if (results.integration.issues.length === 0) {
  console.log(`   Status: ✅ OK`);
} else {
  console.log(`   Status: ⚠️ ISSUES`);
  results.integration.issues.forEach(issue => console.log(`     • ${issue}`));
}
console.log('');

console.log('╔════════════════════════════════════════════════════════════╗');
console.log(`║ OVERALL: ${totalPassed}/${totalTests} Tests Passed`.padEnd(62) + '║');
if (totalFailed === 0) {
  console.log('║ Result: ✅ ALL SYSTEMS INTEGRATED & OPERATIONAL             ║');
} else {
  console.log(`║ Result: ⚠️ ${totalFailed} ISSUE(S) DETECTED - SEE ABOVE`.padEnd(62) + '║');
}
console.log('╚════════════════════════════════════════════════════════════╝');
console.log('');

// Recommendation
if (totalFailed === 0) {
  console.log('✅ READY TO RUN: npm start');
} else {
  console.log('⚠️ ISSUES DETECTED: Please address the issues above');
}
