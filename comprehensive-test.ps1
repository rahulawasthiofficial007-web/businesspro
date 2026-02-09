# Comprehensive Test Suite for BusinessHub Pro SAAS
# Tests all endpoints and validates responses

$BaseURL = "http://localhost:3000"
$APIUrl = "$BaseURL/api"
$Results = @{
    Passed = 0
    Failed = 0
    Tests = @()
}

function Write-TestResult {
    param([string]$TestName, [bool]$Pass, [string]$Details = "")
    
    $Result = @{
        Name = $TestName
        Pass = $Pass
        Details = $Details
    }
    $Results.Tests += $Result
    
    if ($Pass) {
        Write-Host "✅ PASS: $TestName" -ForegroundColor Green
        $Results.Passed++
    } else {
        Write-Host "❌ FAIL: $TestName" -ForegroundColor Red
        if ($Details) { Write-Host "   Details: $Details" -ForegroundColor Yellow }
        $Results.Failed++
    }
}

Write-Host "═══════════════════════════════════════════════════════════" -ForegroundColor Cyan
Write-Host "  COMPREHENSIVE TEST SUITE - BusinessHub Pro SAAS" -ForegroundColor Cyan
Write-Host "═══════════════════════════════════════════════════════════" -ForegroundColor Cyan
Write-Host "`n" -ForegroundColor Cyan

# Test 1: Health Check
Write-Host "1. HEALTH CHECK" -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri "$APIUrl/health" -UseBasicParsing -ErrorAction Stop
    if ($response.StatusCode -eq 200) {
        $data = $response.Content | ConvertFrom-Json
        Write-TestResult "Health Endpoint" $true "Status: $($data.status)"
    } else {
        Write-TestResult "Health Endpoint" $false "HTTP $($response.StatusCode)"
    }
} catch {
    Write-TestResult "Health Endpoint" $false $_.Exception.Message
}

Write-Host ""

# Test 2: Authentication
Write-Host "2. AUTHENTICATION & REGISTRATION" -ForegroundColor Yellow

# Register test user
$testEmail = "testuser_$(Get-Random)@test.com"
$registerData = @{
    email = $testEmail
    password = "Test@1234"
    first_name = "Test"
    last_name = "User"
} | ConvertTo-Json

try {
    $response = Invoke-WebRequest -Uri "$APIUrl/auth/register" -Method POST -Body $registerData -ContentType 'application/json' -UseBasicParsing -ErrorAction Stop
    if ($response.StatusCode -eq 201) {
        Write-TestResult "User Registration" $true
    } else {
        Write-TestResult "User Registration" $false "HTTP $($response.StatusCode)"
    }
} catch {
    Write-TestResult "User Registration" $false $_.Exception.Message
}

# Login test
$loginData = @{
    email = $testEmail
    password = "Test@1234"
} | ConvertTo-Json

$token = $null
try {
    $response = Invoke-WebRequest -Uri "$APIUrl/auth/login" -Method POST -Body $loginData -ContentType 'application/json' -UseBasicParsing -ErrorAction Stop
    if ($response.StatusCode -eq 200) {
        $data = $response.Content | ConvertFrom-Json
        $token = $data.token
        Write-TestResult "User Login" $true
    } else {
        Write-TestResult "User Login" $false "HTTP $($response.StatusCode)"
    }
} catch {
    Write-TestResult "User Login" $false $_.Exception.Message
}

Write-Host ""

if ($token) {
    # Test 3: Protected Endpoints - User Profile
    Write-Host "3. USER PROFILE" -ForegroundColor Yellow
    try {
        $headers = @{ Authorization = "Bearer $token" }
        $response = Invoke-WebRequest -Uri "$APIUrl/users/profile" -Headers $headers -UseBasicParsing -ErrorAction Stop
        if ($response.StatusCode -eq 200) {
            $data = $response.Content | ConvertFrom-Json
            Write-TestResult "Get User Profile" $true "User: $($data.user.email)"
        } else {
            Write-TestResult "Get User Profile" $false "HTTP $($response.StatusCode)"
        }
    } catch {
        Write-TestResult "Get User Profile" $false $_.Exception.Message
    }

    Write-Host ""

    # Test 4: CRM Endpoints
    Write-Host "4. CRM MODULE" -ForegroundColor Yellow
    
    try {
        $headers = @{ Authorization = "Bearer $token" }
        $response = Invoke-WebRequest -Uri "$APIUrl/crm/contacts" -Headers $headers -UseBasicParsing -ErrorAction Stop
        if ($response.StatusCode -eq 200) {
            $data = $response.Content | ConvertFrom-Json
            Write-TestResult "Get CRM Contacts" $true "Count: $($data.count)"
        } else {
            Write-TestResult "Get CRM Contacts" $false "HTTP $($response.StatusCode)"
        }
    } catch {
        Write-TestResult "Get CRM Contacts" $false $_.Exception.Message
    }

    # Create CRM Contact
    $contactData = @{
        first_name = "John"
        last_name = "Doe"
        email = "john_$(Get-Random)@example.com"
        phone = "1234567890"
        company = "ACME Inc"
    } | ConvertTo-Json

    try {
        $headers = @{ Authorization = "Bearer $token" }
        $response = Invoke-WebRequest -Uri "$APIUrl/crm/contacts" -Method POST -Headers $headers -Body $contactData -ContentType 'application/json' -UseBasicParsing -ErrorAction Stop
        if ($response.StatusCode -eq 201) {
            Write-TestResult "Create CRM Contact" $true
        } else {
            Write-TestResult "Create CRM Contact" $false "HTTP $($response.StatusCode)"
        }
    } catch {
        Write-TestResult "Create CRM Contact" $false $_.Exception.Message
    }

    # Get CRM Stats
    try {
        $headers = @{ Authorization = "Bearer $token" }
        $response = Invoke-WebRequest -Uri "$APIUrl/crm/stats" -Headers $headers -UseBasicParsing -ErrorAction Stop
        if ($response.StatusCode -eq 200) {
            $data = $response.Content | ConvertFrom-Json
            Write-TestResult "Get CRM Stats" $true "Total Contacts: $($data.totalContacts)"
        } else {
            Write-TestResult "Get CRM Stats" $false "HTTP $($response.StatusCode)"
        }
    } catch {
        Write-TestResult "Get CRM Stats" $false $_.Exception.Message
    }

    Write-Host ""

    # Test 5: AI Endpoints
    Write-Host "5. AI MODULE" -ForegroundColor Yellow
    
    try {
        $headers = @{ Authorization = "Bearer $token" }
        $response = Invoke-WebRequest -Uri "$APIUrl/ai/conversations" -Headers $headers -UseBasicParsing -ErrorAction Stop
        if ($response.StatusCode -eq 200) {
            $data = $response.Content | ConvertFrom-Json
            Write-TestResult "Get AI Conversations" $true
        } else {
            Write-TestResult "Get AI Conversations" $false "HTTP $($response.StatusCode)"
        }
    } catch {
        Write-TestResult "Get AI Conversations" $false $_.Exception.Message
    }

    Write-Host ""

    # Test 6: WhatsApp Endpoints
    Write-Host "6. WHATSAPP MODULE" -ForegroundColor Yellow
    
    try {
        $headers = @{ Authorization = "Bearer $token" }
        $response = Invoke-WebRequest -Uri "$APIUrl/whatsapp/status" -Headers $headers -UseBasicParsing -ErrorAction Stop
        if ($response.StatusCode -eq 200) {
            $data = $response.Content | ConvertFrom-Json
            Write-TestResult "Get WhatsApp Status" $true
        } else {
            Write-TestResult "Get WhatsApp Status" $false "HTTP $($response.StatusCode)"
        }
    } catch {
        Write-TestResult "Get WhatsApp Status" $false $_.Exception.Message
    }

    try {
        $headers = @{ Authorization = "Bearer $token" }
        $response = Invoke-WebRequest -Uri "$APIUrl/whatsapp/contacts" -Headers $headers -UseBasicParsing -ErrorAction Stop
        if ($response.StatusCode -eq 200) {
            Write-TestResult "Get WhatsApp Contacts" $true
        } else {
            Write-TestResult "Get WhatsApp Contacts" $false "HTTP $($response.StatusCode)"
        }
    } catch {
        Write-TestResult "Get WhatsApp Contacts" $false $_.Exception.Message
    }

    Write-Host ""

    # Test 7: Analytics Endpoints
    Write-Host "7. ANALYTICS MODULE" -ForegroundColor Yellow
    
    try {
        $headers = @{ Authorization = "Bearer $token" }
        $response = Invoke-WebRequest -Uri "$APIUrl/analytics/dashboard" -Headers $headers -UseBasicParsing -ErrorAction Stop
        if ($response.StatusCode -eq 200) {
            Write-TestResult "Get Analytics Dashboard" $true
        } else {
            Write-TestResult "Get Analytics Dashboard" $false "HTTP $($response.StatusCode)"
        }
    } catch {
        Write-TestResult "Get Analytics Dashboard" $false $_.Exception.Message
    }

    Write-Host ""

    # Test 8: Website Endpoints
    Write-Host "8. WEBSITE MODULE" -ForegroundColor Yellow
    
    try {
        $headers = @{ Authorization = "Bearer $token" }
        $response = Invoke-WebRequest -Uri "$APIUrl/websites" -Headers $headers -UseBasicParsing -ErrorAction Stop
        if ($response.StatusCode -eq 200) {
            Write-TestResult "Get Websites" $true
        } else {
            Write-TestResult "Get Websites" $false "HTTP $($response.StatusCode)"
        }
    } catch {
        Write-TestResult "Get Websites" $false $_.Exception.Message
    }

    Write-Host ""
}

# Summary Report
Write-Host "═══════════════════════════════════════════════════════════" -ForegroundColor Cyan
Write-Host "  TEST SUMMARY REPORT" -ForegroundColor Cyan
Write-Host "═══════════════════════════════════════════════════════════" -ForegroundColor Cyan
Write-Host ""
Write-Host "Total Tests: $($Results.Passed + $Results.Failed)" -ForegroundColor White
Write-Host "Passed: $($Results.Passed)" -ForegroundColor Green
Write-Host "Failed: $($Results.Failed)" -ForegroundColor Red
Write-Host ""

if ($Results.Failed -eq 0) {
    Write-Host "✅ ALL TESTS PASSED!" -ForegroundColor Green
} else {
    Write-Host "⚠️  SOME TESTS FAILED - REVIEW DETAILS ABOVE" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "═══════════════════════════════════════════════════════════" -ForegroundColor Cyan
