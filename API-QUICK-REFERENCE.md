# 🚀 Quick API Reference - AI Agent & WhatsApp

## 🔑 Authentication
All requests require:
```
Header: User-ID: 1
```

## 🤖 AI Agent API

### Create Conversation
```bash
curl -X POST http://localhost:3000/api/ai/conversations \
  -H "User-ID: 1" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Support Chat",
    "systemPrompt": "You are helpful"
  }'
```

### Send Message
```bash
curl -X POST http://localhost:3000/api/ai/conversations/1/messages \
  -H "User-ID: 1" \
  -H "Content-Type: application/json" \
  -d '{"message": "Hello"}'
```

### Get Conversation
```bash
curl -X GET http://localhost:3000/api/ai/conversations/1 \
  -H "User-ID: 1"
```

### List Conversations
```bash
curl -X GET http://localhost:3000/api/ai/conversations \
  -H "User-ID: 1"
```

### Delete Conversation
```bash
curl -X DELETE http://localhost:3000/api/ai/conversations/1 \
  -H "User-ID: 1"
```

### Get AI Config
```bash
curl -X GET http://localhost:3000/api/ai/config \
  -H "User-ID: 1"
```

### Update AI Config
```bash
curl -X PUT http://localhost:3000/api/ai/config \
  -H "User-ID: 1" \
  -H "Content-Type: application/json" \
  -d '{
    "ai_provider": "openai",
    "api_key": "sk-...",
    "model_name": "gpt-3.5-turbo"
  }'
```

---

## 💬 WhatsApp API

### Initialize
```bash
curl -X POST http://localhost:3000/api/whatsapp/init \
  -H "User-ID: 1" \
  -H "Content-Type: application/json" \
  -d '{
    "accessToken": "EAA...",
    "phoneNumberId": "1234567890",
    "waBusinessAccountId": "xxx"
  }'
```

### Get Config
```bash
curl -X GET http://localhost:3000/api/whatsapp/config \
  -H "User-ID: 1"
```

### Create Contact
```bash
curl -X POST http://localhost:3000/api/whatsapp/contacts \
  -H "User-ID: 1" \
  -H "Content-Type: application/json" \
  -d '{
    "phoneNumber": "+1234567890",
    "contactName": "John"
  }'
```

### List Contacts
```bash
curl -X GET http://localhost:3000/api/whatsapp/contacts \
  -H "User-ID: 1"
```

### Get Contact
```bash
curl -X GET http://localhost:3000/api/whatsapp/contacts/1 \
  -H "User-ID: 1"
```

### Update Contact
```bash
curl -X PUT http://localhost:3000/api/whatsapp/contacts/1 \
  -H "User-ID: 1" \
  -H "Content-Type: application/json" \
  -d '{"contactName": "John Doe", "status": "vip"}'
```

### Get Messages
```bash
curl -X GET http://localhost:3000/api/whatsapp/contacts/1/messages \
  -H "User-ID: 1"
```

### Send Message
```bash
curl -X POST http://localhost:3000/api/whatsapp/send \
  -H "User-ID: 1" \
  -H "Content-Type: application/json" \
  -d '{
    "phoneNumber": "+1234567890",
    "messageContent": "Hello",
    "messageType": "text"
  }'
```

### Get Statistics
```bash
curl -X GET http://localhost:3000/api/whatsapp/stats \
  -H "User-ID: 1"
```

---

## 🧪 Quick Tests

```bash
# Setup database
node setup-database.js

# Start server
npm start

# Run full test suite
npm run test:ai-whatsapp

# Test health
curl http://localhost:3000/api/system/health
```

---

## 📊 Response Format

### Success (200/201)
```json
{
  "id": 1,
  "message": "Success",
  "data": {...}
}
```

### Error (400/404/500)
```json
{
  "error": "Error message",
  "code": "ERROR_CODE"
}
```

---

## 🔗 Key Endpoints

| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | /api/ai/conversations | Create AI conversation |
| GET | /api/ai/conversations | List conversations |
| GET | /api/ai/conversations/:id | Get conversation |
| POST | /api/ai/conversations/:id/messages | Send message |
| DELETE | /api/ai/conversations/:id | Delete conversation |
| GET | /api/ai/config | Get AI config |
| PUT | /api/ai/config | Update AI config |
| POST | /api/whatsapp/init | Initialize WhatsApp |
| GET | /api/whatsapp/config | Get WhatsApp config |
| POST | /api/whatsapp/contacts | Create contact |
| GET | /api/whatsapp/contacts | List contacts |
| GET | /api/whatsapp/contacts/:id | Get contact |
| PUT | /api/whatsapp/contacts/:id | Update contact |
| GET | /api/whatsapp/contacts/:id/messages | Get messages |
| POST | /api/whatsapp/send | Send message |
| GET | /api/whatsapp/stats | Get statistics |

---

## 💾 Database Tables

```
ai_conversations
ai_messages
ai_config
whatsapp_contacts
whatsapp_conversations
whatsapp_messages
whatsapp_templates
whatsapp_config
```

---

## 🐛 Common Issues

**404 on endpoints?**
→ Restart server: `npm start`

**401 Unauthorized?**
→ Add User-ID header

**Database error?**
→ Run: `node setup-database.js`

**Slow responses?**
→ Check API provider rate limits

---

## 📖 Full Documentation

See **AI-WHATSAPP-INTEGRATION.md** for complete details

---

**Quick Start:** `npm start` then use curl/Postman with endpoints above
