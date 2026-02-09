/**
 * Test Suite for AI Agent & WhatsApp Chatbot Integration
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
    // 1. Get or create AI config
    log('1. GET /api/ai/config - Get AI configuration', 'yellow');
    const configRes = await axios.get(`${BASE_URL}/ai/config`, {
      headers: { 'user-id': TEST_USER_ID }
    }).catch(e => e.response);
    
    if (configRes.status === 200) {
      log('   ✅ AI config retrieved/created', 'green');
      console.log('   Response:', JSON.stringify(configRes.data, null, 2).split('\n').slice(0, 5).join('\n'));
    } else {
      log(`   ❌ Failed (${configRes.status})`, 'red');
    }

    // 2. Create new conversation
    log('\n2. POST /api/ai/conversations - Create new conversation', 'yellow');
    const createConvRes = await axios.post(`${BASE_URL}/ai/conversations`, {
      title: 'Test Conversation',
      systemPrompt: 'You are a helpful customer support assistant'
    }, {
      headers: { 'user-id': TEST_USER_ID }
    }).catch(e => e.response);

    let conversationId = null;
    if (createConvRes.status === 201) {
      log('   ✅ Conversation created', 'green');
      conversationId = createConvRes.data.id;
      console.log('   Conversation ID:', conversationId);
    } else {
      log(`   ❌ Failed (${createConvRes.status})`, 'red');
    }

    if (conversationId) {
      // 3. Send message to conversation
      log('\n3. POST /api/ai/conversations/:id/messages - Send message', 'yellow');
      const messageRes = await axios.post(`${BASE_URL}/ai/conversations/${conversationId}/messages`, {
        message: 'What are your business hours?'
      }, {
        headers: { 'user-id': TEST_USER_ID }
      }).catch(e => e.response);

      if (messageRes.status === 200) {
        log('   ✅ Message sent and AI response received', 'green');
        console.log('   AI Response:', messageRes.data.response || messageRes.data.aiResponse);
      } else {
        log(`   ❌ Failed (${messageRes.status})`, 'red');
      }

      // 4. Get conversation history
      log('\n4. GET /api/ai/conversations/:id - Get conversation history', 'yellow');
      const historyRes = await axios.get(`${BASE_URL}/ai/conversations/${conversationId}`, {
        headers: { 'user-id': TEST_USER_ID }
      }).catch(e => e.response);

      if (historyRes.status === 200) {
        log('   ✅ Conversation history retrieved', 'green');
        console.log('   Total messages:', historyRes.data.messages?.length || 0);
      } else {
        log(`   ❌ Failed (${historyRes.status})`, 'red');
      }
    }

    // 5. List conversations
    log('\n5. GET /api/ai/conversations - List all conversations', 'yellow');
    const listRes = await axios.get(`${BASE_URL}/ai/conversations`, {
      headers: { 'user-id': TEST_USER_ID }
    }).catch(e => e.response);

    if (listRes.status === 200) {
      log('   ✅ Conversations listed', 'green');
      console.log('   Total conversations:', listRes.data.conversations?.length || 0);
    } else {
      log(`   ❌ Failed (${listRes.status})`, 'red');
    }

  } catch (error) {
    log('   Error: ' + error.message, 'red');
  }
}

async function testWhatsAppEndpoints() {
  log('\n' + '='.repeat(70), 'blue');
  log('  TESTING WHATSAPP CHATBOT ENDPOINTS', 'blue');
  log('='.repeat(70) + '\n', 'blue');

  try {
    // 1. Initialize WhatsApp
    log('1. POST /api/whatsapp/init - Initialize WhatsApp configuration', 'yellow');
    const initRes = await axios.post(`${BASE_URL}/whatsapp/init`, {
      accessToken: 'test_token_' + Date.now(),
      phoneNumberId: '1234567890',
      waBusinessAccountId: 'test_account_id'
    }, {
      headers: { 'user-id': TEST_USER_ID }
    }).catch(e => e.response);

    if ([200, 201].includes(initRes.status)) {
      log(`   ✅ WhatsApp configured (${initRes.status})`, 'green');
    } else {
      log(`   ❌ Failed (${initRes.status})`, 'red');
    }

    // 2. Get WhatsApp config
    log('\n2. GET /api/whatsapp/config - Get WhatsApp configuration', 'yellow');
    const configRes = await axios.get(`${BASE_URL}/whatsapp/config`, {
      headers: { 'user-id': TEST_USER_ID }
    }).catch(e => e.response);

    if (configRes.status === 200 || configRes.status === 404) {
      log(`   ✅ Config request processed (${configRes.status})`, 'green');
    } else {
      log(`   ❌ Failed (${configRes.status})`, 'red');
    }

    // 3. Create contact
    log('\n3. POST /api/whatsapp/contacts - Create/get contact', 'yellow');
    const contactRes = await axios.post(`${BASE_URL}/whatsapp/contacts`, {
      phoneNumber: '+1234567890',
      contactName: 'John Doe'
    }, {
      headers: { 'user-id': TEST_USER_ID }
    }).catch(e => e.response);

    let contactId = null;
    if ([200, 201].includes(contactRes.status)) {
      log(`   ✅ Contact created/retrieved (${contactRes.status})`, 'green');
      contactId = contactRes.data.id;
      console.log('   Contact ID:', contactId);
    } else {
      log(`   ❌ Failed (${contactRes.status})`, 'red');
    }

    if (contactId) {
      // 4. Get contact messages
      log('\n4. GET /api/whatsapp/contacts/:id/messages - Get conversation history', 'yellow');
      const messagesRes = await axios.get(`${BASE_URL}/whatsapp/contacts/${contactId}/messages`, {
        headers: { 'user-id': TEST_USER_ID }
      }).catch(e => e.response);

      if (messagesRes.status === 200) {
        log('   ✅ Conversation history retrieved', 'green');
        console.log('   Total messages:', messagesRes.data.messages?.length || 0);
      } else {
        log(`   ❌ Failed (${messagesRes.status})`, 'red');
      }

      // 5. Update contact
      log('\n5. PUT /api/whatsapp/contacts/:id - Update contact', 'yellow');
      const updateRes = await axios.put(`${BASE_URL}/whatsapp/contacts/${contactId}`, {
        contactName: 'John Doe Updated',
        status: 'vip'
      }, {
        headers: { 'user-id': TEST_USER_ID }
      }).catch(e => e.response);

      if (updateRes.status === 200) {
        log('   ✅ Contact updated', 'green');
      } else {
        log(`   ❌ Failed (${updateRes.status})`, 'red');
      }
    }

    // 6. List contacts
    log('\n6. GET /api/whatsapp/contacts - List all contacts', 'yellow');
    const listRes = await axios.get(`${BASE_URL}/whatsapp/contacts`, {
      headers: { 'user-id': TEST_USER_ID }
    }).catch(e => e.response);

    if (listRes.status === 200) {
      log('   ✅ Contacts listed', 'green');
      console.log('   Total contacts:', listRes.data.contacts?.length || 0);
    } else {
      log(`   ❌ Failed (${listRes.status})`, 'red');
    }

    // 7. Get statistics
    log('\n7. GET /api/whatsapp/stats - Get usage statistics', 'yellow');
    const statsRes = await axios.get(`${BASE_URL}/whatsapp/stats`, {
      headers: { 'user-id': TEST_USER_ID }
    }).catch(e => e.response);

    if (statsRes.status === 200) {
      log('   ✅ Statistics retrieved', 'green');
      console.log('   Response:', JSON.stringify(statsRes.data, null, 2).split('\n').slice(0, 5).join('\n'));
    } else {
      log(`   ❌ Failed (${statsRes.status})`, 'red');
    }

  } catch (error) {
    log('   Error: ' + error.message, 'red');
  }
}

async function runTests() {
  log('\n╔══════════════════════════════════════════════════════════════════────════╗', 'blue');
  log('║  AI AGENT & WHATSAPP INTEGRATION TEST SUITE                              ║', 'blue');
  log('╚══════════════════════════════════════════════════════════════════════════╝\n', 'blue');

  // Check if server is running
  try {
    const healthRes = await axios.get(`${BASE_URL}/health`).catch(e => e.response);
    if (healthRes.status !== 200) {
      log('⚠️  Server may not be running on port 3000', 'yellow');
      log('   Run: npm start', 'yellow');
      process.exit(1);
    }
  } catch (error) {
    log('❌ Server is not accessible on http://localhost:3000', 'red');
    log('   Start the server with: npm start', 'yellow');
    process.exit(1);
  }

  await testAIEndpoints();
  await testWhatsAppEndpoints();

  log('\n' + '='.repeat(70), 'blue');
  log('  TEST SUITE COMPLETED', 'blue');
  log('='.repeat(70) + '\n', 'blue');
}

runTests().catch(err => {
  log('Fatal error: ' + err.message, 'red');
  process.exit(1);
});
