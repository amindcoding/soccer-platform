import requests
import sys
import json
from datetime import datetime

class SoccerManagerAPITester:
    def __init__(self, base_url="https://soccer-manager-79.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.created_resources = {
            'players': [],
            'matches': [],
            'trainings': [],
            'injuries': [],
            'finances': []
        }

    def run_test(self, name, method, endpoint, expected_status, data=None, auth_required=True):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        if auth_required and self.token:
            headers['Authorization'] = f'Bearer {self.token}'

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return True, response.json() if response.content else {}
                except:
                    return True, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_detail = response.json()
                    print(f"   Error: {error_detail}")
                except:
                    print(f"   Response: {response.text}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_auth_register(self):
        """Test user registration"""
        timestamp = datetime.now().strftime('%H%M%S')
        register_data = {
            "username": f"testmanager_{timestamp}",
            "email": f"test_{timestamp}@example.com",
            "password": "TestPass123!",
            "full_name": "Test Manager",
            "role": "Manager"
        }
        
        success, response = self.run_test(
            "User Registration",
            "POST",
            "auth/register",
            200,
            data=register_data,
            auth_required=False
        )
        
        if success and 'token' in response:
            self.token = response['token']
            self.user_id = response['user']['id']
            print(f"   Registered user: {register_data['username']}")
            return True
        return False

    def test_auth_login(self):
        """Test user login with existing credentials"""
        login_data = {
            "username": "testmanager_123456",
            "password": "TestPass123!"
        }
        
        success, response = self.run_test(
            "User Login",
            "POST",
            "auth/login",
            200,
            data=login_data,
            auth_required=False
        )
        
        if success and 'token' in response:
            self.token = response['token']
            self.user_id = response['user']['id']
            return True
        return False

    def test_auth_me(self):
        """Test get current user"""
        success, response = self.run_test(
            "Get Current User",
            "GET",
            "auth/me",
            200
        )
        return success

    def test_dashboard(self):
        """Test dashboard data"""
        success, response = self.run_test(
            "Dashboard Data",
            "GET",
            "dashboard",
            200
        )
        
        if success:
            required_fields = ['total_players', 'total_matches', 'active_injuries', 'total_expenses']
            for field in required_fields:
                if field not in response:
                    print(f"   Warning: Missing field {field} in dashboard response")
                    
        return success

    def test_players_crud(self):
        """Test players CRUD operations"""
        # Create player
        player_data = {
            "name": "Test Player",
            "jersey_number": 99,
            "position": "Midfielder",
            "date_of_birth": "1995-01-01",
            "nationality": "Indonesia",
            "height": 175.0,
            "weight": 70.0,
            "contract_start": "2024-01-01",
            "contract_end": "2026-12-31",
            "salary": 50000.0,
            "market_value": 100000.0
        }
        
        success, response = self.run_test(
            "Create Player",
            "POST",
            "players",
            200,
            data=player_data
        )
        
        if not success:
            return False
            
        player_id = response.get('id')
        if player_id:
            self.created_resources['players'].append(player_id)
        
        # Get all players
        success, _ = self.run_test(
            "Get All Players",
            "GET",
            "players",
            200
        )
        
        if not success:
            return False
        
        # Get specific player
        if player_id:
            success, _ = self.run_test(
                "Get Player by ID",
                "GET",
                f"players/{player_id}",
                200
            )
            
            if not success:
                return False
            
            # Update player
            update_data = player_data.copy()
            update_data['name'] = "Updated Test Player"
            
            success, _ = self.run_test(
                "Update Player",
                "PUT",
                f"players/{player_id}",
                200,
                data=update_data
            )
            
            if not success:
                return False
        
        return True

    def test_matches_crud(self):
        """Test matches CRUD operations"""
        match_data = {
            "opponent": "Test FC",
            "match_date": "2024-12-31",
            "location": "Test Stadium",
            "is_home": True,
            "status": "Scheduled"
        }
        
        success, response = self.run_test(
            "Create Match",
            "POST",
            "matches",
            200,
            data=match_data
        )
        
        if not success:
            return False
            
        match_id = response.get('id')
        if match_id:
            self.created_resources['matches'].append(match_id)
        
        # Get all matches
        success, _ = self.run_test(
            "Get All Matches",
            "GET",
            "matches",
            200
        )
        
        return success

    def test_trainings_crud(self):
        """Test trainings CRUD operations"""
        training_data = {
            "title": "Test Training",
            "training_date": "2024-12-31",
            "start_time": "10:00",
            "end_time": "12:00",
            "location": "Training Ground",
            "focus_area": "Tactics"
        }
        
        success, response = self.run_test(
            "Create Training",
            "POST",
            "trainings",
            200,
            data=training_data
        )
        
        if not success:
            return False
            
        training_id = response.get('id')
        if training_id:
            self.created_resources['trainings'].append(training_id)
        
        # Get all trainings
        success, _ = self.run_test(
            "Get All Trainings",
            "GET",
            "trainings",
            200
        )
        
        return success

    def test_injuries_crud(self):
        """Test injuries CRUD operations"""
        # Need a player first
        if not self.created_resources['players']:
            print("   Skipping injury tests - no players available")
            return True
            
        injury_data = {
            "player_id": self.created_resources['players'][0],
            "injury_type": "Hamstring",
            "injury_date": "2024-12-01",
            "expected_recovery_date": "2024-12-15",
            "status": "Active"
        }
        
        success, response = self.run_test(
            "Create Injury",
            "POST",
            "injuries",
            200,
            data=injury_data
        )
        
        if not success:
            return False
            
        injury_id = response.get('id')
        if injury_id:
            self.created_resources['injuries'].append(injury_id)
        
        # Get all injuries
        success, _ = self.run_test(
            "Get All Injuries",
            "GET",
            "injuries",
            200
        )
        
        return success

    def test_finances_crud(self):
        """Test finances CRUD operations"""
        finance_data = {
            "transaction_type": "Expense",
            "amount": 1000.0,
            "description": "Test Expense",
            "transaction_date": "2024-12-01"
        }
        
        success, response = self.run_test(
            "Create Finance Transaction",
            "POST",
            "finances",
            200,
            data=finance_data
        )
        
        if not success:
            return False
            
        finance_id = response.get('id')
        if finance_id:
            self.created_resources['finances'].append(finance_id)
        
        # Get all finances
        success, _ = self.run_test(
            "Get All Finances",
            "GET",
            "finances",
            200
        )
        
        if not success:
            return False
        
        # Get finance summary
        success, _ = self.run_test(
            "Get Finance Summary",
            "GET",
            "finances/summary",
            200
        )
        
        return success

    def cleanup_resources(self):
        """Clean up created test resources"""
        print("\n🧹 Cleaning up test resources...")
        
        # Delete in reverse order to handle dependencies
        for finance_id in self.created_resources['finances']:
            self.run_test(f"Delete Finance {finance_id}", "DELETE", f"finances/{finance_id}", 200)
            
        for injury_id in self.created_resources['injuries']:
            self.run_test(f"Delete Injury {injury_id}", "DELETE", f"injuries/{injury_id}", 200)
            
        for training_id in self.created_resources['trainings']:
            self.run_test(f"Delete Training {training_id}", "DELETE", f"trainings/{training_id}", 200)
            
        for match_id in self.created_resources['matches']:
            self.run_test(f"Delete Match {match_id}", "DELETE", f"matches/{match_id}", 200)
            
        for player_id in self.created_resources['players']:
            self.run_test(f"Delete Player {player_id}", "DELETE", f"players/{player_id}", 200)

def main():
    print("🚀 Starting Soccer Manager API Tests")
    print("=" * 50)
    
    tester = SoccerManagerAPITester()
    
    # Test authentication first
    if not tester.test_auth_register():
        print("❌ Registration failed, trying login...")
        if not tester.test_auth_login():
            print("❌ Both registration and login failed, stopping tests")
            return 1
    
    # Test auth endpoints
    if not tester.test_auth_me():
        print("❌ Auth verification failed")
        return 1
    
    # Test dashboard
    if not tester.test_dashboard():
        print("❌ Dashboard test failed")
    
    # Test CRUD operations
    test_functions = [
        tester.test_players_crud,
        tester.test_matches_crud,
        tester.test_trainings_crud,
        tester.test_injuries_crud,
        tester.test_finances_crud
    ]
    
    for test_func in test_functions:
        try:
            test_func()
        except Exception as e:
            print(f"❌ Test {test_func.__name__} failed with error: {str(e)}")
    
    # Cleanup
    tester.cleanup_resources()
    
    # Print results
    print("\n" + "=" * 50)
    print(f"📊 Tests completed: {tester.tests_passed}/{tester.tests_run} passed")
    success_rate = (tester.tests_passed / tester.tests_run * 100) if tester.tests_run > 0 else 0
    print(f"📈 Success rate: {success_rate:.1f}%")
    
    return 0 if tester.tests_passed == tester.tests_run else 1

if __name__ == "__main__":
    sys.exit(main())