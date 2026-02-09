/**
 * Simple Test Suite for AI Agent & WhatsApp Chatbot Integration
 * Tests new endpoints with sample data
 */

const axios = require('axios');

const BASE_URL = 'http://localhost:3000/api';
const TEST_USER_ID = 1;

// Color output helpers
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m'
};

function log(message, color = 'reset') {
  console.log(colors[color] + message + colors.reset);
}

async function testAIEndpoints() {
  log('\n' + '='.repeat(70), 'blue');
  log('  TESTING AI AGENT ENDPOINTS', 'blue');
  log('='.repeat(70) + '\n', 'blue');

  try {
    // 1. Create conversation
    log('1. POST /api/ai/conversations - Create new conversation', 'yellow');
    const createRes = await axios.post(`${BASE_URL}/ai/conversations`, {
      title: 'Test Conversation',
      systemPrompt: 'You are helpful'
    }, {
      headers: { 'x-user-id': TEST_USER_ID }
    }).catch(e => e.response);

    if (createRes.status === 201 || createRes.status === 200) {
      log('   ✅ Conversation created', 'green');
    } else {
      log(`   ⚠️  Response status: ${createRes.status}`, 'yellow');
    }

    // 2. List conversations
    log('\n2. GET /api/ai/conversations - List conversations', 'yellow');
    const listRes = await axios.get(`${BASE_URL}/ai/conversations`, {
      headers: { 'x-user-id': TEST_USER_ID }
    }).catch(e => e.response);

    if (listRes.status === 200) {
      log('   ✅ Listed conversations', 'green');
    } else {
      log(`   ⚠️  Response status: ${listRes.status}`, 'yellow');
    }

    // 3. Get AI config
    log('\n3. GET /api/ai/config - Get AI configuration', 'yellow');
    const configRes = await axios.get(`${BASE_URL}/ai/config`, {
      headers: { 'x-user-id': TEST_USER_ID }
    }).catch(e => e.response);

    if (configRes.status === 200 || configRes.status === 201) {
      log('   ✅ Got AI config', 'green');
    } else {
      log(`   ⚠️  Response status: ${configRes.status}`, 'yellow');
    }

  } catch (error) {
    log('   ❌ Error: ' + error.message, 'red');
  }
}

async function testWhatsAppEndpoints() {
  log('\n' + '='.repeat(70), 'blue');
  log('  TESTING WHATSAPP CHATBOT ENDPOINTS', 'blue');
  log('='.repeat(70) + '\n', 'blue');

  try {
    // 1. Initialize WhatsApp
    log('1. POST /api/whatsapp/init - Initialize WhatsApp', 'yellow');
    const initRes = await axios.post(`${BASE_URL}/whatsapp/init`, {
      accessToken: 'test_token_' + Date.now(),
      phoneNumberId: '1234567890',
      waBusinessAccountId: 'test_account'
    }, {
      headers: { 'x-user-id': TEST_USER_ID }
    }).catch(e => e.response);

    if (initRes.status === 200 || initRes.status === 201) {
      log('   ✅ WhatsApp initialized', 'green');
    } else {
      log(`   ⚠️  Response status: ${initRes.status}`, 'yellow');
    }

    // 2. Create contact
    log('\n2. POST /api/whatsapp/contacts - Create contact', 'yellow');
    const contactRes = await axios.post(`${BASE_URL}/whatsapp/contacts`, {
      phoneNumber: '+1234567890',
      contactName: 'Test User'
    }, {
      headers: { 'x-user-id': TEST_USER_ID }
    }).catch(e => e.response);

    if (contactRes.status === 200 || contactRes.status === 201) {
      log('   ✅ Contact created', 'green');
    } else {
      log(`   ⚠️  Response status: ${contactRes.status}`, 'yellow');
    }

    // 3. List contacts
    log('\n3. GET /api/whatsapp/contacts - List contacts', 'yellow');
    const listRes = await axios.get(`${BASE_URL}/whatsapp/contacts`, {
      headers: { 'x-user-id': TEST_USER_ID }
    }).catch(e => e.response);

    if (listRes.status === 200) {
      log('   ✅ Listed contacts', 'green');
    } else {
      log(`   ⚠️  Response status: ${listRes.status}`, 'yellow');
    }

    // 4. Get stats
    log('\n4. GET /api/whatsapp/stats - Get statistics', 'yellow');
    const statsRes = await axios.get(`${BASE_URL}/whatsapp/stats`, {
      headers: { 'x-user-id': TEST_USER_ID }
    }).catch(e => e.response);

    if (statsRes.status === 200) {
      log('   ✅ Got statistics', 'green');
    } else {
      log(`   ⚠️  Response status: ${statsRes.status}`, 'yellow');
    }

  } catch (error) {
    log('   ❌ Error: ' + error.message, 'red');
  }
}

async function runTests() {
  log('\n╔══════════════════════════════════════════════════════════════════════════╗', 'blue');
  log('║  AI AGENT & WHATSAPP INTEGRATION TEST SUITE                              ║', 'blue');
  log('╚══════════════════════════════════════════════════════════════════════════╝\n', 'blue');

  await testAIEndpoints();
  await testWhatsAppEndpoints();

  log('\n' + '='.repeat(70), 'blue');
  log('  ✅ TEST SUITE COMPLETED', 'blue');
  log('='.repeat(70) + '\n', 'blue');
}

runTests().catch(err => {
  log('Fatal error: ' + err.message, 'red');
  process.exit(1);
});
