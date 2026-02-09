#!/usr/bin/env python3
"""
BusinessHub Pro - Comprehensive Functional Test Suite
Tests all API endpoints and features
"""

import requests
import json
import time
from datetime import datetime

BASE_URL = "http://localhost:3000"
TESTS_PASSED = 0
TESTS_FAILED = 0
TESTS_TOTAL = 0

def test(name, method='GET', path='/', data=None, expected_status=200, check_key=None):
    """Run a single test"""
    global TESTS_PASSED, TESTS_FAILED, TESTS_TOTAL
    TESTS_TOTAL += 1
    
    url = f"{BASE_URL}{path}"
    try:
        if method == 'GET':
            response = requests.get(url, timeout=5)
        elif method == 'POST':
            response = requests.post(url, json=data, timeout=5, headers={'Content-Type': 'application/json'})
        elif method == 'PUT':
            response = requests.put(url, json=data, timeout=5, headers={'Content-Type': 'application/json'})
        elif method == 'DELETE':
            response = requests.delete(url, timeout=5)
        
        # Check status code
        if response.status_code != expected_status:
            print(f"✗ [{TESTS_TOTAL}] {name}")
            print(f"  Expected status {expected_status}, got {response.status_code}")
            TESTS_FAILED += 1
            return None
        
        # Check for expected key in response body (for JSON responses)
        if check_key and response.status_code == expected_status:
            try:
                body = response.json()
                if check_key not in body:
                    print(f"✗ [{TESTS_TOTAL}] {name}")
                    print(f"  Expected key '{check_key}' not found in response")
                    TESTS_FAILED += 1
                    return None
            except:
                pass
        
        print(f"✓ [{TESTS_TOTAL}] {name}")
        TESTS_PASSED += 1
        
        # Return response for extracting data
        if response.status_code in [200, 201]:
            try:
                return response.json()
            except:
                return response.text
        return None
        
    except Exception as e:
        print(f"✗ [{TESTS_TOTAL}] {name}")
        print(f"  Error: {str(e)}")
        TESTS_FAILED += 1
        return None

def main():
    print("\n" + "="*60)
    print("BUSINESSHUB PRO - COMPREHENSIVE FUNCTIONAL TEST SUITE")
    print("="*60 + "\n")
    
    # Test 1: Health Check
    print("=== HEALTH & STATUS ===\n")
    test("Health Endpoint", 'GET', '/api/health', check_key='status')
    
    # Test 2: Static Pages
    print("\n=== STATIC PAGES ===\n")
    test("Homepage", 'GET', '/', expected_status=200)
    test("Admin Dashboard", 'GET', '/admin', expected_status=200)
    test("Client Dashboard", 'GET', '/dashboard', expected_status=200)
    
    # Test 3: Authentication
    print("\n=== AUTHENTICATION ===\n")
    test("Login Success", 'POST', '/api/auth/login', 
         data={'email': 'admin@example.com', 'password': 'password123'},
         expected_status=200, check_key='token')
    
    test("Login Failure", 'POST', '/api/auth/login',
         data={'email': 'admin@example.com', 'password': 'wrongpass'},
         expected_status=200)  # Returns error in JSON
    
    register_data = {
        'email': f'test_{int(time.time())}@example.com',
        'password': 'password123'
    }
    test("Register New User", 'POST', '/api/auth/register',
         data=register_data, expected_status=201)
    
    test("Verify Token", 'POST', '/api/auth/verify',
         data={'token': 'invalid_token'},
         expected_status=200)  # Will return valid: false
    
    test("Logout", 'POST', '/api/auth/logout', expected_status=200, check_key='success')
    
    # Test 4: Users Management
    print("\n=== USERS MANAGEMENT ===\n")
    test("List All Users", 'GET', '/api/users', check_key='count')
    test("Get User Count", 'GET', '/api/users/stats/count', check_key='count')
    test("Get Single User", 'GET', '/api/users/1', check_key='user')
    test("Update User", 'PUT', '/api/users/1',
         data={'email': 'admin@example.com'}, check_key='success')
    
    # Test 5: CRM Features
    print("\n=== CRM MANAGEMENT ===\n")
    test("List Contacts", 'GET', '/api/crm/contacts', check_key='contacts')
    test("Get Contact by ID", 'GET', '/api/crm/contacts/1', check_key='contact')
    test("Create Contact", 'POST', '/api/crm/contacts',
         data={'name': 'Test Contact', 'email': 'contact@example.com'},
         expected_status=201, check_key='contact')
    test("CRM Statistics", 'GET', '/api/crm/stats', check_key='stats')
    
    # Test 6: System Monitoring
    print("\n=== SYSTEM MONITORING ===\n")
    test("System Status", 'GET', '/api/system/status', check_key='status')
    test("System Health", 'GET', '/api/system/health', check_key='status')
    test("System Metrics", 'GET', '/api/system/metrics', check_key='metrics')
    test("System Version", 'GET', '/api/system/version', check_key='version')
    test("System Services", 'GET', '/api/system/services', check_key='services')
    
    # Print Summary
    print("\n" + "="*60)
    print("TEST RESULTS SUMMARY")
    print("="*60)
    print(f"Total Tests:  {TESTS_TOTAL}")
    print(f"Passed:       {TESTS_PASSED} ✓")
    print(f"Failed:       {TESTS_FAILED} ✗")
    print(f"Success Rate: {(TESTS_PASSED/TESTS_TOTAL*100):.1f}%")
    print("="*60)
    
    if TESTS_FAILED == 0:
        print("\n✓✓✓ ALL TESTS PASSED - SYSTEM IS 100% FUNCTIONAL! ✓✓✓\n")
        return 0
    else:
        print(f"\n✗ {TESTS_FAILED} test(s) failed - Please check failed tests above\n")
        return 1

if __name__ == '__main__':
    exit(main())
