#!/usr/bin/env python3
"""
DMS Real Estate Backend API Testing Suite
Tests all API endpoints for the real estate platform
"""

import requests
import json
import sys
from datetime import datetime

class DMSRealEstateAPITester:
    def __init__(self, base_url="https://new-site-build-2.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.token = None
        self.admin_token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []
        
        print(f"🏠 DMS Real Estate API Tester")
        print(f"🌐 Testing against: {self.api_url}")
        print("=" * 60)

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None, description=""):
        """Run a single API test with detailed reporting"""
        url = f"{self.api_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if headers:
            test_headers.update(headers)
        if self.token and not headers:
            test_headers['Authorization'] = f'Bearer {self.token}'

        self.tests_run += 1
        print(f"\n🔍 [{self.tests_run:02d}] Testing: {name}")
        print(f"    📋 {description}")
        print(f"    🔗 {method} {endpoint}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers, timeout=10)

            success = response.status_code == expected_status
            
            if success:
                self.tests_passed += 1
                print(f"    ✅ PASSED - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    if 'properties' in response_data:
                        print(f"    📊 Returned {len(response_data['properties'])} properties")
                    elif 'inquiries' in response_data:
                        print(f"    📊 Returned {len(response_data['inquiries'])} inquiries")
                    elif 'team' in response_data:
                        print(f"    📊 Returned {len(response_data['team'])} team members")
                    elif 'token' in response_data:
                        print(f"    🔑 Authentication successful")
                    return True, response_data
                except:
                    return True, {}
            else:
                print(f"    ❌ FAILED - Expected {expected_status}, got {response.status_code}")
                print(f"    📝 Response: {response.text[:200]}")
                self.failed_tests.append({
                    'name': name,
                    'endpoint': endpoint,
                    'expected': expected_status,
                    'actual': response.status_code,
                    'error': response.text[:200]
                })
                return False, {}

        except requests.exceptions.RequestException as e:
            print(f"    ❌ FAILED - Connection Error: {str(e)}")
            self.failed_tests.append({
                'name': name,
                'endpoint': endpoint,
                'expected': expected_status,
                'actual': 'Connection Error',
                'error': str(e)
            })
            return False, {}

    def test_root_endpoint(self):
        """Test API root endpoint"""
        return self.run_test(
            "API Root", "GET", "", 200,
            description="Check if API is accessible and returns version info"
        )

    def test_seed_data(self):
        """Seed database with initial data"""
        return self.run_test(
            "Seed Database", "POST", "seed", 200,
            description="Initialize database with properties and team data"
        )

    def test_admin_login(self):
        """Test admin login"""
        success, response = self.run_test(
            "Admin Login", "POST", "auth/login", 200,
            data={"email": "admin@dmsrealestatellc.com", "password": "admin123"},
            description="Login with admin credentials"
        )
        if success and 'token' in response:
            self.admin_token = response['token']
            print(f"    🔑 Admin token acquired")
        return success

    def test_user_registration(self):
        """Test user registration"""
        test_email = f"testuser_{datetime.now().strftime('%H%M%S')}@test.com"
        success, response = self.run_test(
            "User Registration", "POST", "auth/register", 200,
            data={
                "name": "Test User",
                "email": test_email,
                "password": "testpass123",
                "phone": "+1234567890"
            },
            description="Register a new user account"
        )
        if success and 'token' in response:
            self.token = response['token']
            print(f"    🔑 User token acquired")
        return success

    def test_get_properties(self):
        """Test getting all properties"""
        return self.run_test(
            "Get All Properties", "GET", "properties", 200,
            description="Fetch all available properties"
        )

    def test_get_featured_properties(self):
        """Test getting featured properties"""
        return self.run_test(
            "Get Featured Properties", "GET", "properties/featured", 200,
            description="Fetch featured properties for homepage"
        )

    def test_property_filters(self):
        """Test property filtering"""
        return self.run_test(
            "Filter Properties", "GET", "properties?property_type=apartment&status=for_rent", 200,
            description="Test property filtering by type and status"
        )

    def test_get_stats(self):
        """Test getting statistics"""
        return self.run_test(
            "Get Statistics", "GET", "stats", 200,
            description="Fetch platform statistics"
        )

    def test_get_team(self):
        """Test getting team members"""
        return self.run_test(
            "Get Team", "GET", "team", 200,
            description="Fetch team members for about page"
        )

    def test_contact_inquiry(self):
        """Test contact form submission"""
        return self.run_test(
            "Submit Contact Inquiry", "POST", "inquiries", 201,
            data={
                "name": "Test Contact",
                "email": "test@example.com",
                "phone": "+1234567890",
                "subject": "Test Inquiry",
                "message": "This is a test inquiry from automated testing."
            },
            description="Submit contact form inquiry"
        )

    def test_property_inquiry(self):
        """Test property-specific inquiry"""
        # First get a property ID
        success, properties_data = self.run_test(
            "Get Property for Inquiry", "GET", "properties?limit=1", 200,
            description="Get a property to test inquiry submission"
        )
        
        if success and properties_data.get('properties'):
            property_id = properties_data['properties'][0]['id']
            property_title = properties_data['properties'][0]['title']
            print(f"    🏠 Using property: {property_title}")
            
            return self.run_test(
                "Submit Property Inquiry", "POST", "inquiries", 201,
                data={
                    "name": "Test Inquirer",
                    "email": "inquirer@example.com",
                    "phone": "+1234567890",
                    "subject": f"Inquiry about {property_title}",
                    "message": "I'm interested in this property. Can you provide more details?",
                    "property_id": property_id
                },
                description="Submit property-specific inquiry"
            )
        return False

    def test_get_single_property(self):
        """Test getting single property details"""
        # First get a property ID
        success, properties_data = self.run_test(
            "Get Properties List", "GET", "properties?limit=1", 200,
            description="Get property list to fetch single property"
        )
        
        if success and properties_data.get('properties'):
            property_id = properties_data['properties'][0]['id']
            return self.run_test(
                "Get Single Property", "GET", f"properties/{property_id}", 200,
                description="Fetch detailed information for a single property"
            )
        return False

    def test_user_favorites(self):
        """Test user favorites functionality"""
        if not self.token:
            print("    ⚠️  Skipping favorites test - no user token")
            return False
            
        # Get a property to favorite
        success, properties_data = self.run_test(
            "Get Property for Favorites", "GET", "properties?limit=1", 200,
            description="Get a property to add to favorites"
        )
        
        if success and properties_data.get('properties'):
            property_id = properties_data['properties'][0]['id']
            
            # Add to favorites
            fav_success = self.run_test(
                "Add to Favorites", "POST", f"favorites/{property_id}", 200,
                description="Add property to user favorites"
            )
            
            if fav_success:
                # Get favorites
                self.run_test(
                    "Get User Favorites", "GET", "favorites", 200,
                    description="Fetch user's favorite properties"
                )
                
                # Remove from favorites
                self.run_test(
                    "Remove from Favorites", "DELETE", f"favorites/{property_id}", 200,
                    description="Remove property from favorites"
                )
            
            return fav_success
        return False

    def test_admin_functions(self):
        """Test admin-only functions"""
        if not self.admin_token:
            print("    ⚠️  Skipping admin tests - no admin token")
            return False
            
        # Temporarily switch to admin token
        old_token = self.token
        self.token = self.admin_token
        
        # Test getting inquiries (admin only)
        inquiries_success = self.run_test(
            "Get Inquiries (Admin)", "GET", "inquiries", 200,
            description="Fetch all inquiries (admin access required)"
        )
        
        # Test creating a property (admin only)
        create_success = self.run_test(
            "Create Property (Admin)", "POST", "properties", 201,
            data={
                "title": "Test Property",
                "description": "This is a test property created by automated testing.",
                "price": 1000000,
                "property_type": "apartment",
                "status": "for_sale",
                "bedrooms": 2,
                "bathrooms": 2,
                "area": 1200,
                "location": "Test Location",
                "address": "123 Test Street, Test City",
                "amenities": ["Pool", "Gym", "Parking"],
                "images": ["https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800"],
                "featured": False
            },
            description="Create a new property (admin access required)"
        )
        
        # Restore original token
        self.token = old_token
        
        return inquiries_success and create_success

    def run_all_tests(self):
        """Run the complete test suite"""
        print(f"🚀 Starting DMS Real Estate API Test Suite at {datetime.now()}\n")
        
        # Test sequence
        test_results = []
        
        # Basic connectivity
        test_results.append(self.test_root_endpoint())
        
        # Data seeding
        test_results.append(self.test_seed_data())
        
        # Authentication tests
        test_results.append(self.test_admin_login())
        test_results.append(self.test_user_registration())
        
        # Public endpoint tests
        test_results.append(self.test_get_properties())
        test_results.append(self.test_get_featured_properties())
        test_results.append(self.test_property_filters())
        test_results.append(self.test_get_single_property())
        test_results.append(self.test_get_stats())
        test_results.append(self.test_get_team())
        
        # Inquiry tests
        test_results.append(self.test_contact_inquiry())
        test_results.append(self.test_property_inquiry())
        
        # User-specific tests
        test_results.append(self.test_user_favorites())
        
        # Admin tests
        test_results.append(self.test_admin_functions())
        
        # Print summary
        self.print_summary()
        
        return self.tests_passed == self.tests_run

    def print_summary(self):
        """Print test summary"""
        print("\n" + "="*60)
        print(f"🏁 TEST SUMMARY")
        print("="*60)
        print(f"📊 Total Tests: {self.tests_run}")
        print(f"✅ Passed: {self.tests_passed}")
        print(f"❌ Failed: {len(self.failed_tests)}")
        print(f"📈 Success Rate: {(self.tests_passed/self.tests_run*100):.1f}%")
        
        if self.failed_tests:
            print(f"\n❌ FAILED TESTS:")
            for i, test in enumerate(self.failed_tests, 1):
                print(f"   {i}. {test['name']}")
                print(f"      Endpoint: {test['endpoint']}")
                print(f"      Expected: {test['expected']}, Got: {test['actual']}")
                print(f"      Error: {test['error']}")
        
        print("\n🏠 DMS Real Estate API Testing Complete!")
        return self.tests_passed == self.tests_run

def main():
    """Main test runner"""
    tester = DMSRealEstateAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())