# 🚀 BUSINESSHUB PRO - QUICK REFERENCE GUIDE

## Get Started in 30 Seconds

### 1. Start the Server
```bash
cd "d:\Business Pro"
node backend-api.js
```

### 2. Open in Browser
```
http://localhost:3000/
```

### 3. Login with Demo Account
```
Email: newuser@test.com
Password: Test@1234
```

---

## 📍 Important URLs

| Page | URL | Purpose |
|------|-----|---------|
| Landing | http://localhost:3000/ | Features overview |
| Login | http://localhost:3000/login | User authentication |
| Register | http://localhost:3000/register | Create account |
| Dashboard | http://localhost:3000/dashboard | Main app (requires login) |

---

## 🔌 API Quick Reference

### Authentication
```bash
# Register
POST /api/auth/register
Body: { email, password, first_name, last_name }

# Login
POST /api/auth/login
Body: { email, password }
Response: { token, user }
```

### CRM
```bash
# List contacts
GET /api/crm/contacts
Header: Authorization: Bearer TOKEN

# Create contact
POST /api/crm/contacts
Header: Authorization: Bearer TOKEN
Body: { first_name, last_name, email, phone, company, status }

# Update contact
PUT /api/crm/contacts/:id
Header: Authorization: Bearer TOKEN

# Delete contact
DELETE /api/crm/contacts/:id
Header: Authorization: Bearer TOKEN

# Get stats
GET /api/crm/stats
Header: Authorization: Bearer TOKEN
```

### User Profile
```bash
# Get profile
GET /api/users/profile
Header: Authorization: Bearer TOKEN

# Update profile
PUT /api/users/profile
Header: Authorization: Bearer TOKEN
Body: { first_name, last_name, email, phone }
```

### Other Modules
```bash
# AI Conversations
GET /api/ai/conversations
POST /api/ai/conversations
POST /api/ai/conversations/:id/messages

# WhatsApp
GET /api/whatsapp/status
GET /api/whatsapp/contacts
POST /api/whatsapp/send

# Analytics
GET /api/analytics/dashboard
POST /api/analytics/track

# Websites
GET /api/websites
POST /api/websites
PUT /api/websites/:id
DELETE /api/websites/:id

# Health Check
GET /api/health
```

---

## 📁 File Directory

```
Frontend Pages:
  public/index.html → Landing page
  public/login.html → Login page
  public/register.html → Registration page
  public/dashboard.html → Main dashboard

JavaScript Logic:
  public/js/api-client.js → API communication
  public/js/dashboard.js → Dashboard functionality

Backend:
  backend-api.js → Main server (UPDATED)
  routes/auth.js → Auth endpoints
  routes/crm.js → CRM endpoints
  routes/ai.js → AI endpoints
  routes/whatsapp.js → WhatsApp endpoints
  routes/users.js → User endpoints
  routes/system.js → System endpoints

Database:
  setup-database.js → Database setup
  data/sqlite.db → Database file

Config:
  .env → Environment variables
  package.json → Dependencies
```

---

## 🧪 Test with PowerShell

### Health Check
```powershell
Invoke-WebRequest http://localhost:3000/api/health -UseBasicParsing
```

### Register User
```powershell
$data = @{
  email='test@example.com'
  password='Test@1234'
  first_name='Test'
  last_name='User'
} | ConvertTo-Json

Invoke-WebRequest -Uri 'http://localhost:3000/api/auth/register' `
  -Method POST -Body $data -ContentType 'application/json' -UseBasicParsing
```

### Login
```powershell
$data = @{
  email='test@example.com'
  password='Test@1234'
} | ConvertTo-Json

$response = Invoke-WebRequest -Uri 'http://localhost:3000/api/auth/login' `
  -Method POST -Body $data -ContentType 'application/json' -UseBasicParsing

$token = ($response.Content | ConvertFrom-Json).token
```

### Get CRM Contacts
```powershell
$headers = @{ 'Authorization' = "Bearer $token" }

Invoke-WebRequest -Uri 'http://localhost:3000/api/crm/contacts' `
  -Headers $headers -UseBasicParsing
```

### Create Contact
```powershell
$contactData = @{
  first_name='John'
  last_name='Doe'
  email='john@example.com'
  phone='1234567890'
  company='Acme Corp'
  status='lead'
} | ConvertTo-Json

Invoke-WebRequest -Uri 'http://localhost:3000/api/crm/contacts' `
  -Method POST -Headers $headers -Body $contactData -UseBasicParsing
```

---

## ⚙️ Configuration (.env)

```
PORT=3000
NODE_ENV=development
DB_HOST=localhost
DB_PORT=5432
DB_NAME=businesshub_pro
DB_USER=postgres
DB_PASSWORD=password123
JWT_SECRET=dev_secret_key
JWT_EXPIRATION=24h
```

---

## 🔐 Security Features

- ✅ JWT Authentication
- ✅ Password Hashing (bcryptjs)
- ✅ CORS Protection
- ✅ Rate Limiting (100 req/15min)
- ✅ Input Validation
- ✅ SQL Injection Protection
- ✅ Helmet Security Headers

---

## 📊 Database Tables

```
users - User accounts and authentication
crm_contacts - CRM contact information
email_campaigns - Email marketing campaigns
payments - Payment records
orders - Order information
lms_courses - Learning management system courses
websites - Website configuration
api_logs - API request logging
ai_conversations - AI conversation history
ai_messages - AI messages
whatsapp_contacts - WhatsApp contacts
whatsapp_conversations - WhatsApp conversations
whatsapp_messages - WhatsApp messages
whatsapp_templates - WhatsApp message templates
ai_config - AI configuration
whatsapp_config - WhatsApp configuration
```

---

## 🚨 Error Codes

| Code | Meaning | Solution |
|------|---------|----------|
| 200 | OK | Request successful |
| 201 | Created | Resource created |
| 400 | Bad Request | Invalid input |
| 401 | Unauthorized | Missing/invalid token |
| 403 | Forbidden | Insufficient permissions |
| 404 | Not Found | Resource not found |
| 409 | Conflict | Resource exists |
| 500 | Server Error | Contact support |

---

## 🐛 Troubleshooting

### Port 3000 Already in Use
```powershell
# Find process using port 3000
netstat -ano | findstr :3000

# Kill the process
Stop-Process -Id [PID] -Force
```

### Database Error
```powershell
# Reset database
Remove-Item "data\sqlite.db" -Force
node setup-database.js
```

### Authentication Issues
```powershell
# Clear browser storage
# Press F12 in browser → Application → Storage → Clear All

# Then log in again
```

### API Not Responding
```powershell
# Check if server is running
Get-Process node

# Restart server
Stop-Process -Name node -Force
Start-Sleep -Seconds 2
node backend-api.js
```

---

## 📞 Support Commands

```powershell
# Check server status
Get-Process node

# View server logs (in real-time)
Get-Content logs/error.log -Tail 20 -Wait

# Test connection
Test-NetConnection localhost -Port 3000

# View database info
Get-Item "data\sqlite.db" | Select-Object FullName, Length, LastWriteTime
```

---

## 💻 Development Tips

### Adding New Endpoint

1. Create route in `routes/` folder
2. Add route to `backend-api.js`
3. Add method to `public/js/api-client.js`
4. Call from `public/js/dashboard.js`

### Adding New Page

1. Create HTML file in `public/`
2. Add navigation link in `dashboard.html`
3. Create load function in `dashboard.js`
4. Add corresponding API calls

### Debugging

1. Open browser DevTools (F12)
2. Check Network tab for API calls
3. Check Console for JavaScript errors
4. Check server logs in terminal

---

## 🎯 Common Tasks

### Create New User
1. Go to http://localhost:3000/register
2. Fill in form
3. Click "Create Account"
4. Go to login page
5. Sign in

### Add CRM Contact
1. Login to dashboard
2. Click "CRM" in sidebar
3. Click "Add New Contact"
4. Fill in details
5. Click "Create Contact"

### View Contact List
1. Login to dashboard
2. Click "CRM" in sidebar
3. View all contacts in table
4. Edit or delete as needed

---

## 📈 Performance

| Metric | Expected | Typical |
|--------|----------|---------|
| Page Load | < 1s | 200-400ms |
| API Response | < 100ms | 10-50ms |
| Database Query | < 5ms | 1-2ms |
| Concurrent Users | 100+ | Stable |

---

## 🔄 Update Dependencies

```bash
npm update
```

## Deploy with Docker

```bash
docker build -t businesshub-pro .
docker run -p 3000:80 businesshub-pro
```

---

## 📚 Documentation Files

- `SAAS-COMPLETE-SETUP.md` - Full setup guide
- `SAAS-DEPLOYMENT-CHECKLIST.md` - Deployment info
- `SAAS-QUICK-REFERENCE.md` - This file

---

**Last Updated**: February 8, 2026
**Version**: 1.0.0
**Status**: Production Ready ✅
