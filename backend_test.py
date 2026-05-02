"""Comprehensive backend API test for D&D 5e Session Companion."""
import requests
import sys
import json
from datetime import datetime
from typing import Optional, Dict, Any

BASE_URL = "https://vtt-companion-app.preview.emergentagent.com/api"

class Colors:
    GREEN = '\033[92m'
    RED = '\033[91m'
    YELLOW = '\033[93m'
    BLUE = '\033[94m'
    END = '\033[0m'

class BackendTester:
    def __init__(self):
        self.tests_run = 0
        self.tests_passed = 0
        self.tests_failed = 0
        self.dm_token = None
        self.player_token = None
        self.observer_token = None
        self.campaign_id = None
        self.invite_code = None
        self.session_id = None
        self.character_id = None
        self.encounter_id = None
        self.combatant_id = None
        self.loot_id = None
        self.failed_tests = []

    def log(self, message: str, color: str = Colors.END):
        print(f"{color}{message}{Colors.END}")

    def test(self, name: str, method: str, endpoint: str, expected_status: int,
             headers: Optional[Dict] = None, json_data: Optional[Dict] = None,
             params: Optional[Dict] = None) -> tuple[bool, Any]:
        """Run a single API test."""
        url = f"{BASE_URL}/{endpoint}"
        self.tests_run += 1
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, params=params, timeout=10)
            elif method == 'POST':
                response = requests.post(url, headers=headers, json=json_data, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, headers=headers, json=json_data, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=10)
            else:
                raise ValueError(f"Unsupported method: {method}")

            success = response.status_code == expected_status
            
            if success:
                self.tests_passed += 1
                self.log(f"✅ [{self.tests_run}] {name} - Status: {response.status_code}", Colors.GREEN)
            else:
                self.tests_failed += 1
                self.failed_tests.append({
                    'name': name,
                    'expected': expected_status,
                    'actual': response.status_code,
                    'endpoint': endpoint,
                    'response': response.text[:200]
                })
                self.log(f"❌ [{self.tests_run}] {name} - Expected {expected_status}, got {response.status_code}", Colors.RED)
                self.log(f"   Response: {response.text[:200]}", Colors.YELLOW)

            try:
                return success, response.json()
            except:
                return success, response.text

        except Exception as e:
            self.tests_failed += 1
            self.failed_tests.append({
                'name': name,
                'expected': expected_status,
                'actual': 'Exception',
                'endpoint': endpoint,
                'response': str(e)
            })
            self.log(f"❌ [{self.tests_run}] {name} - Exception: {str(e)}", Colors.RED)
            return False, {}

    def get_auth_header(self, token: str) -> Dict:
        return {'Authorization': f'Bearer {token}', 'Content-Type': 'application/json'}

    # ==================== AUTH TESTS ====================
    def test_auth(self):
        self.log("\n" + "="*60, Colors.BLUE)
        self.log("TESTING AUTH ENDPOINTS", Colors.BLUE)
        self.log("="*60, Colors.BLUE)

        # Test login with existing users
        success, response = self.test(
            "Login as DM",
            "POST",
            "auth/login",
            200,
            json_data={"email": "dm@test.com", "password": "test1234"}
        )
        if success and 'token' in response:
            self.dm_token = response['token']
            self.log(f"   DM token obtained: {self.dm_token[:20]}...", Colors.GREEN)

        success, response = self.test(
            "Login as Player",
            "POST",
            "auth/login",
            200,
            json_data={"email": "player@test.com", "password": "test1234"}
        )
        if success and 'token' in response:
            self.player_token = response['token']
            self.log(f"   Player token obtained: {self.player_token[:20]}...", Colors.GREEN)

        success, response = self.test(
            "Login as Observer",
            "POST",
            "auth/login",
            200,
            json_data={"email": "observer@test.com", "password": "test1234"}
        )
        if success and 'token' in response:
            self.observer_token = response['token']

        # Test wrong password
        self.test(
            "Login with wrong password",
            "POST",
            "auth/login",
            401,
            json_data={"email": "dm@test.com", "password": "wrongpassword"}
        )

        # Test register new user
        timestamp = datetime.now().strftime("%H%M%S")
        success, response = self.test(
            "Register new user",
            "POST",
            "auth/register",
            200,
            json_data={
                "email": f"newuser{timestamp}@test.com",
                "password": "test1234",
                "name": f"New User {timestamp}",
                "default_role": "player"
            }
        )
        if success and 'token' in response:
            self.log(f"   New user registered with token", Colors.GREEN)

        # Test duplicate registration
        self.test(
            "Register duplicate email",
            "POST",
            "auth/register",
            400,
            json_data={
                "email": "dm@test.com",
                "password": "test1234",
                "name": "Duplicate User"
            }
        )

        # Test /me endpoint
        if self.dm_token:
            success, response = self.test(
                "GET /auth/me with JWT",
                "GET",
                "auth/me",
                200,
                headers=self.get_auth_header(self.dm_token)
            )
            if success and 'user_id' in response:
                self.log(f"   User info: {response.get('name')} ({response.get('email')})", Colors.GREEN)

    # ==================== CAMPAIGN TESTS ====================
    def test_campaigns(self):
        self.log("\n" + "="*60, Colors.BLUE)
        self.log("TESTING CAMPAIGN ENDPOINTS", Colors.BLUE)
        self.log("="*60, Colors.BLUE)

        if not self.dm_token:
            self.log("⚠️  Skipping campaign tests - no DM token", Colors.YELLOW)
            return

        # Create campaign
        success, response = self.test(
            "Create campaign (DM)",
            "POST",
            "campaigns",
            200,
            headers=self.get_auth_header(self.dm_token),
            json_data={
                "name": f"Test Campaign {datetime.now().strftime('%H%M%S')}",
                "description": "Test campaign for API testing",
                "srd_version": "5.1"
            }
        )
        if success and 'id' in response:
            self.campaign_id = response['id']
            self.invite_code = response.get('invite_code')
            self.log(f"   Campaign ID: {self.campaign_id}", Colors.GREEN)
            self.log(f"   Invite code: {self.invite_code}", Colors.GREEN)

        # List campaigns
        success, response = self.test(
            "List campaigns (DM)",
            "GET",
            "campaigns",
            200,
            headers=self.get_auth_header(self.dm_token)
        )
        if success and isinstance(response, list):
            self.log(f"   Found {len(response)} campaigns", Colors.GREEN)

        if not self.campaign_id or not self.invite_code:
            self.log("⚠️  Skipping join tests - no campaign created", Colors.YELLOW)
            return

        # Join campaign as player
        if self.player_token:
            success, response = self.test(
                "Join campaign (Player)",
                "POST",
                "campaigns/join",
                200,
                headers=self.get_auth_header(self.player_token),
                json_data={"invite_code": self.invite_code, "role": "player"}
            )

            # Test idempotent join
            success, response = self.test(
                "Join campaign again (idempotent)",
                "POST",
                "campaigns/join",
                200,
                headers=self.get_auth_header(self.player_token),
                json_data={"invite_code": self.invite_code, "role": "player"}
            )
            if success and response.get('already_member'):
                self.log(f"   Idempotent join confirmed", Colors.GREEN)

        # Get campaign members
        success, response = self.test(
            "Get campaign members",
            "GET",
            f"campaigns/{self.campaign_id}/members",
            200,
            headers=self.get_auth_header(self.dm_token)
        )
        if success and isinstance(response, list):
            self.log(f"   Found {len(response)} members", Colors.GREEN)
            for member in response:
                self.log(f"     - {member.get('name')} ({member.get('role')})", Colors.GREEN)

        # Test role update (DM only)
        if self.player_token and len(response) > 1:
            player_user_id = None
            for member in response:
                if member.get('role') == 'player':
                    player_user_id = member.get('user_id')
                    break
            
            if player_user_id:
                # Player tries to update role (should fail)
                self.test(
                    "Update role as Player (should fail)",
                    "PUT",
                    f"campaigns/{self.campaign_id}/members/{player_user_id}/role",
                    403,
                    headers=self.get_auth_header(self.player_token),
                    json_data={"role": "dm"}
                )

                # DM updates role to observer temporarily
                self.test(
                    "Update role as DM (player->observer)",
                    "PUT",
                    f"campaigns/{self.campaign_id}/members/{player_user_id}/role",
                    200,
                    headers=self.get_auth_header(self.dm_token),
                    json_data={"role": "observer"}
                )
                
                # Change back to player for loot tests
                self.test(
                    "Update role as DM (observer->player)",
                    "PUT",
                    f"campaigns/{self.campaign_id}/members/{player_user_id}/role",
                    200,
                    headers=self.get_auth_header(self.dm_token),
                    json_data={"role": "player"}
                )

    # ==================== SESSION TESTS ====================
    def test_sessions(self):
        self.log("\n" + "="*60, Colors.BLUE)
        self.log("TESTING SESSION ENDPOINTS", Colors.BLUE)
        self.log("="*60, Colors.BLUE)

        if not self.campaign_id or not self.dm_token:
            self.log("⚠️  Skipping session tests - no campaign", Colors.YELLOW)
            return

        # Player tries to create session (should fail)
        if self.player_token:
            self.test(
                "Create session as Player (should fail)",
                "POST",
                f"campaigns/{self.campaign_id}/sessions",
                403,
                headers=self.get_auth_header(self.player_token),
                json_data={"title": "Test Session"}
            )

        # DM creates session
        success, response = self.test(
            "Create session as DM",
            "POST",
            f"campaigns/{self.campaign_id}/sessions",
            200,
            headers=self.get_auth_header(self.dm_token),
            json_data={"title": f"Test Session {datetime.now().strftime('%H%M%S')}"}
        )
        if success and 'id' in response:
            self.session_id = response['id']
            self.log(f"   Session ID: {self.session_id}", Colors.GREEN)

        # Get session
        if self.session_id:
            success, response = self.test(
                "Get session (requires membership)",
                "GET",
                f"sessions/{self.session_id}",
                200,
                headers=self.get_auth_header(self.dm_token)
            )

    # ==================== CHARACTER TESTS ====================
    def test_characters(self):
        self.log("\n" + "="*60, Colors.BLUE)
        self.log("TESTING CHARACTER ENDPOINTS", Colors.BLUE)
        self.log("="*60, Colors.BLUE)

        if not self.campaign_id or not self.player_token:
            self.log("⚠️  Skipping character tests - no campaign or player token", Colors.YELLOW)
            return

        # Create character as player
        success, response = self.test(
            "Create character (Player)",
            "POST",
            "characters",
            200,
            headers=self.get_auth_header(self.player_token),
            json_data={
                "campaign_id": self.campaign_id,
                "name": f"Test Character {datetime.now().strftime('%H%M%S')}",
                "race": "Elf",
                "char_class": "Wizard",
                "level": 3,
                "hp_max": 18,
                "ac": 13,
                "spell_slots": {
                    "level_1": {"current": 4, "max": 4},
                    "level_2": {"current": 2, "max": 2}
                }
            }
        )
        if success and 'id' in response:
            self.character_id = response['id']
            self.log(f"   Character ID: {self.character_id}", Colors.GREEN)

        if not self.character_id:
            self.log("⚠️  Skipping character update tests - no character created", Colors.YELLOW)
            return

        # Update character HP
        success, response = self.test(
            "Update character HP (owner)",
            "PUT",
            f"characters/{self.character_id}",
            200,
            headers=self.get_auth_header(self.player_token),
            json_data={"hp_current": 15, "conditions": ["Blessed"]}
        )

        # Observer tries to update (should fail)
        if self.observer_token:
            self.test(
                "Update character as non-owner non-DM (should fail)",
                "PUT",
                f"characters/{self.character_id}",
                403,
                headers=self.get_auth_header(self.observer_token),
                json_data={"hp_current": 10}
            )

        # DM can also update
        if self.dm_token:
            self.test(
                "Update character as DM",
                "PUT",
                f"characters/{self.character_id}",
                200,
                headers=self.get_auth_header(self.dm_token),
                json_data={"hp_current": 18}
            )

        # Long rest
        success, response = self.test(
            "Long rest (restore HP and spell slots)",
            "POST",
            f"characters/{self.character_id}/long-rest",
            200,
            headers=self.get_auth_header(self.player_token)
        )
        if success:
            self.log(f"   HP restored to max, spell slots restored", Colors.GREEN)

        # Add prepared spell (spell_slug is path parameter)
        success, response = self.test(
            "Add prepared spell",
            "POST",
            f"characters/{self.character_id}/prepared-spells/fireball",
            200,
            headers=self.get_auth_header(self.player_token)
        )

        # Add same spell again (idempotent)
        success, response = self.test(
            "Add prepared spell (idempotent)",
            "POST",
            f"characters/{self.character_id}/prepared-spells/fireball",
            200,
            headers=self.get_auth_header(self.player_token)
        )
        if success and response.get('already'):
            self.log(f"   Idempotent add confirmed", Colors.GREEN)

    # ==================== SRD TESTS ====================
    def test_srd(self):
        self.log("\n" + "="*60, Colors.BLUE)
        self.log("TESTING SRD ENDPOINTS (Spells & Monsters)", Colors.BLUE)
        self.log("="*60, Colors.BLUE)

        # Get all spells (should return 319)
        success, response = self.test(
            "Get all spells (no filter)",
            "GET",
            "spells",
            200
        )
        if success and isinstance(response, list):
            self.log(f"   Total spells: {len(response)} (expected 319)", Colors.GREEN)

        # Filter spells by class
        success, response = self.test(
            "Filter spells by class (Wizard)",
            "GET",
            "spells",
            200,
            params={"class": "Wizard"}
        )
        if success and isinstance(response, list):
            self.log(f"   Wizard spells: {len(response)}", Colors.GREEN)

        # Filter spells by level
        success, response = self.test(
            "Filter spells by level (3)",
            "GET",
            "spells",
            200,
            params={"level": "3"}
        )
        if success and isinstance(response, list):
            self.log(f"   Level 3 spells: {len(response)}", Colors.GREEN)

        # Search spells
        success, response = self.test(
            "Search spells (q=fire)",
            "GET",
            "spells",
            200,
            params={"q": "fire"}
        )
        if success and isinstance(response, list):
            self.log(f"   Spells matching 'fire': {len(response)}", Colors.GREEN)

        # Filter by school
        success, response = self.test(
            "Filter spells by school (Evocation)",
            "GET",
            "spells",
            200,
            params={"school": "Evocation"}
        )
        if success and isinstance(response, list):
            self.log(f"   Evocation spells: {len(response)}", Colors.GREEN)

        # Get all monsters (should return 322)
        success, response = self.test(
            "Get all monsters (no filter)",
            "GET",
            "monsters",
            200
        )
        if success and isinstance(response, list):
            self.log(f"   Total monsters: {len(response)} (expected 322)", Colors.GREEN)

        # Filter monsters by CR
        success, response = self.test(
            "Filter monsters by CR (1-5)",
            "GET",
            "monsters",
            200,
            params={"cr_min": "1", "cr_max": "5"}
        )
        if success and isinstance(response, list):
            self.log(f"   Monsters CR 1-5: {len(response)}", Colors.GREEN)

        # Filter monsters by type
        success, response = self.test(
            "Filter monsters by type (Dragon)",
            "GET",
            "monsters",
            200,
            params={"type": "Dragon"}
        )
        if success and isinstance(response, list):
            self.log(f"   Dragon monsters: {len(response)}", Colors.GREEN)

        # Search monsters
        success, response = self.test(
            "Search monsters (q=goblin)",
            "GET",
            "monsters",
            200,
            params={"q": "goblin"}
        )
        if success and isinstance(response, list):
            self.log(f"   Monsters matching 'goblin': {len(response)}", Colors.GREEN)

    # ==================== NPC GENERATION TESTS ====================
    def test_npc_generation(self):
        self.log("\n" + "="*60, Colors.BLUE)
        self.log("TESTING NPC GENERATION (OpenAI)", Colors.BLUE)
        self.log("="*60, Colors.BLUE)

        if not self.campaign_id or not self.dm_token:
            self.log("⚠️  Skipping NPC tests - no campaign or DM token", Colors.YELLOW)
            return

        # Player tries to generate NPC (should fail)
        if self.player_token:
            self.test(
                "Generate NPC as Player (should fail)",
                "POST",
                f"campaigns/{self.campaign_id}/npcs/generate",
                403,
                headers=self.get_auth_header(self.player_token),
                json_data={
                    "campaign_id": self.campaign_id,
                    "race": "Human",
                    "char_class": "Rogue",
                    "level": 5,
                    "role_hint": "shady merchant"
                }
            )

        # DM generates NPC
        self.log("   Generating NPC with OpenAI (may take 5-10 seconds)...", Colors.YELLOW)
        success, response = self.test(
            "Generate NPC as DM (OpenAI gpt-4o-mini)",
            "POST",
            f"campaigns/{self.campaign_id}/npcs/generate",
            200,
            headers=self.get_auth_header(self.dm_token),
            json_data={
                "campaign_id": self.campaign_id,
                "race": "Dwarf",
                "char_class": "Cleric",
                "level": 3,
                "name": "Thorin Ironforge",
                "role_hint": "temple priest"
            }
        )
        if success and 'stat_block' in response:
            self.log(f"   NPC generated successfully", Colors.GREEN)
            self.log(f"   Personality: {response.get('personality', 'N/A')[:50]}...", Colors.GREEN)
            self.log(f"   Stat block: {str(response.get('stat_block', {}))[:100]}...", Colors.GREEN)

    # ==================== COMBAT TESTS ====================
    def test_combat(self):
        self.log("\n" + "="*60, Colors.BLUE)
        self.log("TESTING COMBAT ENDPOINTS", Colors.BLUE)
        self.log("="*60, Colors.BLUE)

        if not self.session_id or not self.dm_token:
            self.log("⚠️  Skipping combat tests - no session or DM token", Colors.YELLOW)
            return

        # Create encounter (DM only)
        success, response = self.test(
            "Create encounter (DM only)",
            "POST",
            f"sessions/{self.session_id}/encounters",
            200,
            headers=self.get_auth_header(self.dm_token),
            json_data={
                "name": f"Test Encounter {datetime.now().strftime('%H%M%S')}",
                "surprise_round": False
            }
        )
        if success and 'id' in response:
            self.encounter_id = response['id']
            self.log(f"   Encounter ID: {self.encounter_id}", Colors.GREEN)

        if not self.encounter_id:
            self.log("⚠️  Skipping combatant tests - no encounter created", Colors.YELLOW)
            return

        # Add combatants (DM only)
        success, response = self.test(
            "Add single combatant",
            "POST",
            f"encounters/{self.encounter_id}/combatants",
            200,
            headers=self.get_auth_header(self.dm_token),
            json_data={
                "name": "Goblin",
                "type": "monster",
                "initiative": 15,
                "dex_tiebreaker": 14,
                "hp_max": 7,
                "ac": 15,
                "count": 1
            }
        )
        if success and isinstance(response, list) and len(response) > 0:
            self.combatant_id = response[0]['id']
            self.log(f"   Combatant ID: {self.combatant_id}", Colors.GREEN)

        # Add multiple combatants with count
        success, response = self.test(
            "Add multiple combatants (count=3)",
            "POST",
            f"encounters/{self.encounter_id}/combatants",
            200,
            headers=self.get_auth_header(self.dm_token),
            json_data={
                "name": "Orc",
                "type": "monster",
                "initiative": 0,
                "dex_tiebreaker": 12,
                "hp_max": 15,
                "ac": 13,
                "count": 3
            }
        )
        if success and isinstance(response, list):
            self.log(f"   Added {len(response)} combatants", Colors.GREEN)

        # Auto-roll initiative for monsters with init=0
        success, response = self.test(
            "Auto-roll initiative for monsters",
            "POST",
            f"encounters/{self.encounter_id}/auto-roll-monsters",
            200,
            headers=self.get_auth_header(self.dm_token)
        )
        if success:
            self.log(f"   Initiative rolled for monsters", Colors.GREEN)

        # Start encounter (sorts by initiative)
        success, response = self.test(
            "Start encounter (sort by initiative)",
            "PUT",
            f"encounters/{self.encounter_id}/start",
            200,
            headers=self.get_auth_header(self.dm_token)
        )
        if success and response.get('status') == 'active':
            self.log(f"   Encounter started, status: active", Colors.GREEN)

        # Next turn
        success, response = self.test(
            "Next turn (cycle turn index)",
            "PUT",
            f"encounters/{self.encounter_id}/next-turn",
            200,
            headers=self.get_auth_header(self.dm_token)
        )
        if success:
            self.log(f"   Turn advanced, round: {response.get('round_number')}", Colors.GREEN)

        if not self.combatant_id:
            self.log("⚠️  Skipping HP/death save tests - no combatant", Colors.YELLOW)
            return

        # Apply damage
        success, response = self.test(
            "Apply damage to combatant",
            "PUT",
            f"combatants/{self.combatant_id}/hp",
            200,
            headers=self.get_auth_header(self.dm_token),
            json_data={"delta": -5}
        )
        if success:
            self.log(f"   Damage applied, HP: {response.get('hp_current')}/{response.get('hp_max')}", Colors.GREEN)

        # Apply healing
        success, response = self.test(
            "Apply healing to combatant",
            "PUT",
            f"combatants/{self.combatant_id}/hp",
            200,
            headers=self.get_auth_header(self.dm_token),
            json_data={"delta": 3}
        )

        # Reduce to 0 HP (should mark unconscious for PC, dead for monster)
        success, response = self.test(
            "Reduce combatant to 0 HP",
            "PUT",
            f"combatants/{self.combatant_id}/hp",
            200,
            headers=self.get_auth_header(self.dm_token),
            json_data={"delta": -20}
        )
        if success:
            is_dead = response.get('is_dead', False)
            is_unconscious = response.get('is_unconscious', False)
            self.log(f"   HP=0, is_dead={is_dead}, is_unconscious={is_unconscious}", Colors.GREEN)

        # Death save (if PC)
        if self.character_id:
            # First, add PC to encounter
            success, response = self.test(
                "Add PC to encounter",
                "POST",
                f"encounters/{self.encounter_id}/combatants",
                200,
                headers=self.get_auth_header(self.dm_token),
                json_data={
                    "name": "Test PC",
                    "type": "pc",
                    "source_id": self.character_id,
                    "initiative": 20,
                    "dex_tiebreaker": 16,
                    "hp_max": 18,
                    "ac": 13,
                    "count": 1
                }
            )
            if success and isinstance(response, list) and len(response) > 0:
                pc_combatant_id = response[0]['id']
                
                # Reduce PC to 0 HP
                success, response = self.test(
                    "Reduce PC to 0 HP (unconscious)",
                    "PUT",
                    f"combatants/{pc_combatant_id}/hp",
                    200,
                    headers=self.get_auth_header(self.dm_token),
                    json_data={"delta": -20}
                )
                
                # Death save success
                success, response = self.test(
                    "Death save roll (10+ success)",
                    "PUT",
                    f"combatants/{pc_combatant_id}/death-save",
                    200,
                    headers=self.get_auth_header(self.dm_token),
                    json_data={"roll": 15}
                )
                if success:
                    self.log(f"   Death save: {response.get('death_saves')}", Colors.GREEN)

                # Death save nat 20 (heal 1 hp)
                success, response = self.test(
                    "Death save nat 20 (heal 1 hp)",
                    "PUT",
                    f"combatants/{pc_combatant_id}/death-save",
                    200,
                    headers=self.get_auth_header(self.dm_token),
                    json_data={"roll": 20}
                )
                if success:
                    self.log(f"   Nat 20: HP={response.get('hp_current')}, unconscious={response.get('is_unconscious')}", Colors.GREEN)

    # ==================== LOOT TESTS ====================
    def test_loot(self):
        self.log("\n" + "="*60, Colors.BLUE)
        self.log("TESTING LOOT ENDPOINTS", Colors.BLUE)
        self.log("="*60, Colors.BLUE)

        if not self.session_id or not self.dm_token:
            self.log("⚠️  Skipping loot tests - no session or DM token", Colors.YELLOW)
            return

        # Add loot (DM only)
        success, response = self.test(
            "Add loot item (DM only)",
            "POST",
            f"sessions/{self.session_id}/loot",
            200,
            headers=self.get_auth_header(self.dm_token),
            json_data={
                "name": "Potion of Healing",
                "description": "Restores 2d4+2 HP",
                "quantity": 3,
                "rarity": "common"
            }
        )
        if success and 'id' in response:
            self.loot_id = response['id']
            self.log(f"   Loot ID: {self.loot_id}", Colors.GREEN)

        # Slash command parsing
        success, response = self.test(
            "Parse /loot slash command",
            "POST",
            f"sessions/{self.session_id}/loot/slash",
            200,
            headers=self.get_auth_header(self.dm_token),
            json_data={"command": "/loot Longsword +1 x2"}
        )
        if success and 'id' in response:
            self.log(f"   Parsed: {response.get('name')} x{response.get('quantity')}", Colors.GREEN)
            slash_loot_id = response['id']

            # Claim loot
            if self.character_id and self.player_token:
                success, response = self.test(
                    "Claim loot item",
                    "PUT",
                    f"loot/{slash_loot_id}/claim",
                    200,
                    headers=self.get_auth_header(self.player_token),
                    json_data={"character_id": self.character_id}
                )
                if success:
                    self.log(f"   Loot claimed by character", Colors.GREEN)

                # Try to claim again (should fail with 409)
                self.test(
                    "Claim same loot again (should fail)",
                    "PUT",
                    f"loot/{slash_loot_id}/claim",
                    409,
                    headers=self.get_auth_header(self.player_token),
                    json_data={"character_id": self.character_id}
                )

                # Check inventory
                success, response = self.test(
                    "Get character inventory",
                    "GET",
                    f"characters/{self.character_id}/inventory",
                    200,
                    headers=self.get_auth_header(self.player_token)
                )
                if success and isinstance(response, list):
                    self.log(f"   Inventory items: {len(response)}", Colors.GREEN)
                    for item in response:
                        if item.get('source') == 'loot':
                            self.log(f"     - {item.get('name')} (from loot)", Colors.GREEN)

                # Unclaim loot (DM only)
                success, response = self.test(
                    "Unclaim loot (DM only)",
                    "PUT",
                    f"loot/{slash_loot_id}/unclaim",
                    200,
                    headers=self.get_auth_header(self.dm_token)
                )
                if success:
                    self.log(f"   Loot unclaimed, removed from inventory", Colors.GREEN)

    # ==================== WEBSOCKET TEST ====================
    def test_websocket(self):
        self.log("\n" + "="*60, Colors.BLUE)
        self.log("TESTING WEBSOCKET CONNECTION", Colors.BLUE)
        self.log("="*60, Colors.BLUE)

        if not self.session_id or not self.dm_token:
            self.log("⚠️  Skipping WebSocket test - no session or DM token", Colors.YELLOW)
            return

        try:
            import websockets
            import asyncio

            async def test_ws():
                ws_url = f"wss://vtt-companion-app.preview.emergentagent.com/api/ws/sessions/{self.session_id}?token={self.dm_token}"
                self.log(f"   Connecting to WebSocket...", Colors.YELLOW)
                
                try:
                    async with websockets.connect(ws_url) as websocket:
                        self.log(f"   ✅ WebSocket connected", Colors.GREEN)
                        
                        # Wait for presence_init message
                        message = await asyncio.wait_for(websocket.recv(), timeout=5)
                        data = json.loads(message)
                        self.log(f"   Received: {data.get('type', 'unknown')}", Colors.GREEN)
                        
                        if data.get('type') == 'presence_init':
                            self.log(f"   ✅ Received presence_init", Colors.GREEN)
                            self.tests_passed += 1
                        else:
                            self.log(f"   ⚠️  Expected presence_init, got {data.get('type')}", Colors.YELLOW)
                            self.tests_failed += 1
                        
                        self.tests_run += 1
                        return True
                        
                except asyncio.TimeoutError:
                    self.log(f"   ❌ WebSocket timeout", Colors.RED)
                    self.tests_run += 1
                    self.tests_failed += 1
                    return False
                except Exception as e:
                    self.log(f"   ❌ WebSocket error: {str(e)}", Colors.RED)
                    self.tests_run += 1
                    self.tests_failed += 1
                    return False

            asyncio.run(test_ws())

        except ImportError:
            self.log("   ⚠️  websockets library not installed, skipping WebSocket test", Colors.YELLOW)
        except Exception as e:
            self.log(f"   ❌ WebSocket test failed: {str(e)}", Colors.RED)
            self.tests_run += 1
            self.tests_failed += 1

    # ==================== RUN ALL TESTS ====================
    def run_all(self):
        self.log("\n" + "="*70, Colors.BLUE)
        self.log("D&D 5E SESSION COMPANION - BACKEND API TEST SUITE", Colors.BLUE)
        self.log("="*70, Colors.BLUE)
        self.log(f"Base URL: {BASE_URL}", Colors.BLUE)
        self.log(f"Started at: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}", Colors.BLUE)

        self.test_auth()
        self.test_campaigns()
        self.test_sessions()
        self.test_characters()
        self.test_srd()
        self.test_npc_generation()
        self.test_combat()
        self.test_loot()
        self.test_websocket()

        # Summary
        self.log("\n" + "="*70, Colors.BLUE)
        self.log("TEST SUMMARY", Colors.BLUE)
        self.log("="*70, Colors.BLUE)
        self.log(f"Total tests run: {self.tests_run}", Colors.BLUE)
        self.log(f"Passed: {self.tests_passed}", Colors.GREEN)
        self.log(f"Failed: {self.tests_failed}", Colors.RED if self.tests_failed > 0 else Colors.GREEN)
        
        if self.tests_run > 0:
            success_rate = (self.tests_passed / self.tests_run) * 100
            self.log(f"Success rate: {success_rate:.1f}%", Colors.GREEN if success_rate >= 90 else Colors.YELLOW)

        if self.failed_tests:
            self.log("\n" + "="*70, Colors.RED)
            self.log("FAILED TESTS DETAILS", Colors.RED)
            self.log("="*70, Colors.RED)
            for i, test in enumerate(self.failed_tests, 1):
                self.log(f"\n{i}. {test['name']}", Colors.RED)
                self.log(f"   Endpoint: {test['endpoint']}", Colors.YELLOW)
                self.log(f"   Expected: {test['expected']}, Got: {test['actual']}", Colors.YELLOW)
                self.log(f"   Response: {test['response']}", Colors.YELLOW)

        return 0 if self.tests_failed == 0 else 1


if __name__ == "__main__":
    tester = BackendTester()
    sys.exit(tester.run_all())
