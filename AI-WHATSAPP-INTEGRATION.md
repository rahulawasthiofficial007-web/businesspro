# AI Agent & WhatsApp Integration Guide

## Overview

Your SaaS platform now includes comprehensive AI Agent and WhatsApp Chatbot capabilities with a full database backend. This guide explains how to use and configure these features.

---

## 📊 Architecture Overview

### Database Schema

**AI Agent Tables:**
- `ai_conversations` - Conversation metadata and context
- `ai_messages` - Message history with tokens and cost tracking
- `ai_config` - AI provider settings and API keys

**WhatsApp Tables:**
- `whatsapp_contacts` - Contact directory
- `whatsapp_conversations` - Conversation threading
- `whatsapp_messages` - Message history with status tracking
- `whatsapp_templates` - Reusable message templates
- `whatsapp_config` - WhatsApp API configuration

### Services Architecture

```
services/
├── ai-agent-service.js          # Multi-provider AI support
└── whatsapp-service.js          # WhatsApp Business API

routes/
├── ai.js                         # 7 AI endpoints
└── whatsapp.js                   # 11 WhatsApp endpoints
```

---

## 🤖 AI Agent Integration

### Features

✅ **Multi-Provider Support**
- OpenAI (gpt-3.5-turbo, GPT-4, Claude)
- Hugging Face (various models)
- Anthropic (Claude API)
- Local mock AI (for development)

✅ **Conversation Management**
- Create and manage conversations
- Full conversation history
- System prompts customization
- Token counting and cost tracking

### AI Endpoints

#### 1. Create Conversation
```http
POST /api/ai/conversations
Content-Type: application/json
User-ID: 1

{
  "title": "Customer Support Chat",
  "systemPrompt": "You are a helpful customer support assistant"
}

Response: 201 Created
{
  "id": 1,
  "user_id": 1,
  "conversation_title": "Customer Support Chat",
  "model": "gpt-3.5-turbo",
  "created_at": "2024-01-15T10:30:00Z",
  "messages": []
}
```

#### 2. List Conversations
```http
GET /api/ai/conversations
User-ID: 1

Response: 200 OK
{
  "conversations": [
    {
      "id": 1,
      "conversation_title": "Customer Support Chat",
      "model": "gpt-3.5-turbo",
      "created_at": "2024-01-15T10:30:00Z"
    }
  ],
  "count": 1
}
```

#### 3. Get Conversation with History
```http
GET /api/ai/conversations/1
User-ID: 1

Response: 200 OK
{
  "id": 1,
  "conversation_title": "Customer Support Chat",
  "model": "gpt-3.5-turbo",
  "system_prompt": "You are a helpful customer support assistant",
  "messages": [
    {
      "id": 1,
      "role": "user",
      "content": "What are your hours?",
      "tokens_used": 15,
      "created_at": "2024-01-15T10:31:00Z"
    },
    {
      "id": 2,
      "role": "assistant",
      "content": "We're open 9 AM to 6 PM EST...",
      "tokens_used": 45,
      "created_at": "2024-01-15T10:31:15Z"
    }
  ]
}
```

#### 4. Send Message to Conversation
```http
POST /api/ai/conversations/1/messages
Content-Type: application/json
User-ID: 1

{
  "message": "What's your refund policy?"
}

Response: 200 OK
{
  "userMessage": {
    "id": 3,
    "role": "user",
    "content": "What's your refund policy?",
    "tokens_used": 12,
    "created_at": "2024-01-15T10:32:00Z"
  },
  "aiResponse": {
    "id": 4,
    "role": "assistant",
    "content": "Our refund policy allows 30 days from purchase...",
    "tokens_used": 78,
    "created_at": "2024-01-15T10:32:05Z"
  },
  "totalTokens": 90,
  "estimatedCost": 0.00135
}
```

#### 5. Get AI Configuration
```http
GET /api/ai/config
User-ID: 1

Response: 200 OK
{
  "id": 1,
  "user_id": 1,
  "ai_provider": "openai",
  "model_name": "gpt-3.5-turbo",
  "temperature": 0.7,
  "max_tokens": 1000,
  "enabled": true,
  "api_key": "[REDACTED]"
}
```

#### 6. Update AI Configuration
```http
PUT /api/ai/config
Content-Type: application/json
User-ID: 1

{
  "ai_provider": "openai",
  "api_key": "sk-...",
  "model_name": "gpt-4",
  "temperature": 0.8,
  "max_tokens": 2000
}

Response: 200 OK
{
  "message": "Configuration updated",
  "config": { ... }
}
```

#### 7. Delete Conversation
```http
DELETE /api/ai/conversations/1
User-ID: 1

Response: 200 OK
{
  "message": "Conversation deleted successfully",
  "id": 1
}
```

---

## 💬 WhatsApp Chatbot Integration

### Features

✅ **WhatsApp Business API Integration**
- Send and receive messages
- Contact management
- Conversation threading
- Message status tracking

✅ **Templates & AI**
- Pre-built message templates
- AI-assisted responses
- Webhook receiver for incoming messages

✅ **Analytics**
- Message statistics
- Contact tracking
- Conversation history

### WhatsApp Endpoints

#### 1. Initialize WhatsApp Configuration
```http
POST /api/whatsapp/init
Content-Type: application/json
User-ID: 1

{
  "accessToken": "EAAxxxxxxxxxxxxxx",
  "phoneNumberId": "1234567890",
  "waBusinessAccountId": "xxx123xxx456"
}

Response: 200/201 OK
{
  "message": "WhatsApp initialized successfully",
  "config": {
    "id": 1,
    "user_id": 1,
    "phone_number_id": "1234567890",
    "enabled": true,
    "webhook_url": "https://yourdomain.com/api/whatsapp/webhook"
  }
}
```

#### 2. Get WhatsApp Configuration
```http
GET /api/whatsapp/config
User-ID: 1

Response: 200 OK / 404 Not Found
{
  "id": 1,
  "phone_number_id": "1234567890",
  "enabled": true,
  "webhook_verified": true,
  "webhook_url": "https://yourdomain.com/api/whatsapp/webhook"
}
```

#### 3. Create/Get Contact
```http
POST /api/whatsapp/contacts
Content-Type: application/json
User-ID: 1

{
  "phoneNumber": "+1234567890",
  "contactName": "John Doe"
}

Response: 200/201 OK
{
  "id": 1,
  "phone_number": "+1234567890",
  "contact_name": "John Doe",
  "status": "active",
  "created_at": "2024-01-15T10:30:00Z"
}
```

#### 4. List Contacts
```http
GET /api/whatsapp/contacts?status=active
User-ID: 1

Response: 200 OK
{
  "contacts": [
    {
      "id": 1,
      "phone_number": "+1234567890",
      "contact_name": "John Doe",
      "status": "active",
      "last_message_at": "2024-01-15T10:31:00Z"
    }
  ],
  "count": 1
}
```

#### 5. Get Contact Details
```http
GET /api/whatsapp/contacts/1
User-ID: 1

Response: 200 OK / 403 Forbidden / 404 Not Found
{
  "id": 1,
  "phone_number": "+1234567890",
  "contact_name": "John Doe",
  "status": "active",
  "conversations": [
    {
      "id": 1,
      "conversation_type": "chat",
      "ai_enabled": false,
      "created_at": "2024-01-15T10:30:00Z"
    }
  ]
}
```

#### 6. Update Contact
```http
PUT /api/whatsapp/contacts/1
Content-Type: application/json
User-ID: 1

{
  "contactName": "John Doe Updated",
  "status": "vip"
}

Response: 200 OK / 403 Forbidden / 404 Not Found
{
  "id": 1,
  "phone_number": "+1234567890",
  "contact_name": "John Doe Updated",
  "status": "vip",
  "updated_at": "2024-01-15T10:35:00Z"
}
```

#### 7. Get Conversation History
```http
GET /api/whatsapp/contacts/1/messages?limit=20
User-ID: 1

Response: 200 OK / 403 Forbidden
{
  "messages": [
    {
      "id": 1,
      "direction": "inbound",
      "content": "Hi, I need help with order #123",
      "message_type": "text",
      "status": "delivered",
      "created_at": "2024-01-15T10:30:00Z"
    },
    {
      "id": 2,
      "direction": "outbound",
      "content": "Hi John! Thanks for reaching out. How can I help?",
      "message_type": "text",
      "status": "delivered",
      "created_at": "2024-01-15T10:30:30Z"
    }
  ],
  "count": 2
}
```

#### 8. Send WhatsApp Message
```http
POST /api/whatsapp/send
Content-Type: application/json
User-ID: 1

{
  "phoneNumber": "+1234567890",
  "messageContent": "Your order #123 has been shipped!",
  "messageType": "text"
}

Response: 200 OK / 400 Bad Request
{
  "message": "Message sent successfully",
  "messageId": "wamid.xxx123xxx456",
  "status": "sent",
  "timestamp": "2024-01-15T10:32:00Z"
}
```

#### 9. Receive Webhook (WhatsApp → Your System)
```http
POST /api/whatsapp/webhook
Content-Type: application/json

{
  "entry": [
    {
      "changes": [
        {
          "value": {
            "messages": [
              {
                "from": "1234567890",
                "id": "wamid.xxx123xxx456",
                "timestamp": "1234567890",
                "text": {
                  "body": "I have a question about order #123"
                }
              }
            ],
            "contacts": [
              {
                "profile": {
                  "name": "John Doe"
                },
                "wa_id": "1234567890"
              }
            ]
          }
        }
      ]
    }
  ]
}

Response: 200 OK
{
  "success": true,
  "message": "Message received and stored"
}
```

#### 10. Webhook Verification (WhatsApp Setup)
```http
GET /api/whatsapp/webhook?hub.mode=subscribe&hub.challenge=xxx123xxx456&hub.verify_token=your_token
User-ID: 1

Response: 200 OK with hub.challenge value
```

#### 11. Get WhatsApp Statistics
```http
GET /api/whatsapp/stats
User-ID: 1

Response: 200 OK
{
  "total_contacts": 15,
  "total_messages": 156,
  "messages_inbound": 78,
  "messages_outbound": 78,
  "ai_enabled_conversations": 5,
  "period": "total"
}
```

---

## 🔧 Configuration & Setup

### 1. AI Configuration

**OpenAI Setup:**
```javascript
PUT /api/ai/config
{
  "ai_provider": "openai",
  "api_key": "sk-xxxxx...",
  "model_name": "gpt-3.5-turbo",
  "temperature": 0.7,
  "max_tokens": 1000
}
```

**Supported Models:**
- OpenAI: gpt-3.5-turbo, gpt-4, gpt-4-turbo
- Claude (via OpenAI): claude-3-sonnet, claude-3-opus
- Hugging Face: Any available model
- Anthropic: claude-instant-1, claude-3-sonnet

### 2. WhatsApp Configuration

**Steps:**
1. Get WhatsApp Business Account credentials:
   - Access Token (valid for 30-60 days or long-lived)
   - Phone Number ID
   - Business Account ID

2. Initialize WhatsApp:
```bash
curl -X POST http://localhost:3000/api/whatsapp/init \
  -H "User-ID: 1" \
  -H "Content-Type: application/json" \
  -d '{
    "accessToken": "EAAxxxxxxxxxxxxxx",
    "phoneNumberId": "1234567890",
    "waBusinessAccountId": "xxx123xxx456"
  }'
```

3. Configure Webhook in WhatsApp Business Manager:
   - Webhook URL: `https://yourdomain.com/api/whatsapp/webhook`
   - Verify Token: Save one in your config
   - Subscribe to: `messages`, `message_status`

### 3. Environment Variables

Add to `.env`:
```
# AI Configuration
AI_PROVIDER=openai
AI_API_KEY=sk-xxxxx...
AI_MODEL=gpt-3.5-turbo

# WhatsApp Configuration
WHATSAPP_ACCESS_TOKEN=EAAxxxxxxxxxxxxxx
WHATSAPP_PHONE_NUMBER_ID=1234567890
WHATSAPP_WEBHOOK_TOKEN=your_secret_webhook_token
```

---

## 📝 Usage Examples

### Example 1: Customer Support Chat

```javascript
// Client-side
async function sendSupportMessage(userId, conversationId, message) {
  const response = await fetch(`/api/ai/conversations/${conversationId}/messages`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-ID': userId
    },
    body: JSON.stringify({ message })
  });
  
  const data = await response.json();
  console.log('AI Response:', data.aiResponse.content);
}
```

### Example 2: WhatsApp Order Notification

```javascript
// Server-side
async function sendOrderNotification(userId, phoneNumber, orderId) {
  const response = await fetch('/api/whatsapp/send', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-ID': userId
    },
    body: JSON.stringify({
      phoneNumber,
      messageContent: `Your order #${orderId} has been confirmed!`,
      messageType: 'text'
    })
  });
  
  const data = await response.json();
  console.log('Message sent:', data.messageId, 'Status:', data.status);
}
```

### Example 3: Enable AI for WhatsApp Contact

```javascript
// Enable AI responses for specific contact
PUT /api/whatsapp/contacts/1
{
  "aiEnabled": true
}

// Now all messages from this contact will receive AI-assisted responses
```

---

## 📚 Database Tables Reference

### ai_conversations
```sql
CREATE TABLE ai_conversations (
  id INTEGER PRIMARY KEY,
  user_id INTEGER,
  conversation_title TEXT,
  model TEXT,
  system_prompt TEXT,
  context TEXT,
  created_at DATETIME,
  updated_at DATETIME
)
```

### ai_messages
```sql
CREATE TABLE ai_messages (
  id INTEGER PRIMARY KEY,
  conversation_id INTEGER,
  role TEXT,                    -- 'user', 'assistant', 'system'
  content TEXT,
  tokens_used INTEGER,
  cost REAL,
  created_at DATETIME
)
```

### whatsapp_contacts
```sql
CREATE TABLE whatsapp_contacts (
  id INTEGER PRIMARY KEY,
  user_id INTEGER,
  phone_number TEXT UNIQUE,
  contact_name TEXT,
  status TEXT,                  -- 'active', 'inactive', 'vip', 'blocked'
  last_message_at DATETIME,
  created_at DATETIME
)
```

### whatsapp_messages
```sql
CREATE TABLE whatsapp_messages (
  id INTEGER PRIMARY KEY,
  conversation_id INTEGER,
  message_id TEXT UNIQUE,
  direction TEXT,               -- 'inbound', 'outbound'
  sender_type TEXT,             -- 'user', 'bot', 'template'
  content TEXT,
  message_type TEXT,            -- 'text', 'image', 'video', 'document'
  media_url TEXT,
  status TEXT,                  -- 'pending', 'sent', 'delivered', 'read', 'failed'
  read_at DATETIME,
  created_at DATETIME
)
```

---

## 🧪 Testing

Run the test suite:

```bash
npm run test:ai-whatsapp
```

Or manually:

```bash
node test-ai-whatsapp.js
```

This will test:
- ✅ AI creation, messaging, and history
- ✅ WhatsApp contact management
- ✅ Message sending and retrieval
- ✅ Configuration endpoints

---

## ⚙️ Troubleshooting

**Issue: "User not found" errors**
- Solution: Add `User-ID` header to all requests
- Example: `User-ID: 1`

**Issue: WhatsApp messages not being received**
- Solution: Verify webhook URL is publicly accessible
- Check: Webhook verification in WhatsApp Business Manager
- Verify: Webhook token matches stored token

**Issue: AI responses are slow**
- Solution: Check API provider rate limits
- Reduce: max_tokens in AI config
- Use: Faster model (e.g., gpt-3.5-turbo instead of gpt-4)

**Issue: Database errors**
- Solution: Run `node setup-database.js` to ensure all tables exist
- Check: SQLite file permissions at `data/sqlite.db`

---

## 🚀 Production Deployment

### 1. Environment Variables
```bash
NODE_ENV=production
DATABASE_URL=postgresql://user:pass@localhost/saas_db
AI_PROVIDER=openai
AI_API_KEY=sk-prod-xxxxx...
WHATSAPP_ACCESS_TOKEN=EAA-prod-xxxxx...
```

### 2. Database Migration
```bash
npm run db:migrate
```

### 3. Start Server
```bash
npm start
```

Server runs on port 3000 with cluster mode for production.

---

## 📞 Support

For issues or feature requests:
1. Check error logs in `/logs` directory
2. Review error messages in API responses
3. Refer to specific service documentation
4. Contact support with error code and logs

---

## ✅ Checklist

- [ ] Database tables created (`node setup-database.js`)
- [ ] AI configuration set up
- [ ] WhatsApp Business Account configured
- [ ] Webhook URL verified
- [ ] Tests passing (`npm run test:ai-whatsapp`)
- [ ] Server running (`npm start`)
- [ ] Sample conversations created
- [ ] Sample contacts created

---

## 📈 Next Steps

1. **AI Enhancements:**
   - Add custom system prompts per conversation
   - Implement conversation analytics
   - Add sentiment analysis

2. **WhatsApp Enhancements:**
   - Add media file uploads
   - Implement message scheduling
   - Add conversation categorization

3. **Integration:**
   - Connect to CRM system
   - Add email notifications
   - Implement payment processing

4. **Analytics:**
   - Create dashboards
   - Track conversation metrics
   - Monitor AI costs

---

**Version:** 1.0.0  
**Last Updated:** 2024-01-15  
**Status:** ✅ Production Ready
