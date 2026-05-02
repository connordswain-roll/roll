"""
POC Test Script — D&D 5e Session Companion
Tests core integrations BEFORE building the full app:
1. OpenAI NPC generation with structured output (most critical AI piece)
2. Bcrypt + JWT auth flow (simulated locally)
3. MongoDB connection + basic CRUD
4. WebSocket basic mechanics (connect, broadcast, disconnect)

Run: python /app/poc_test_core.py
"""
import asyncio
import json
import os
import sys
from datetime import datetime, timezone, timedelta
from pathlib import Path

# Load env
from dotenv import load_dotenv
load_dotenv(Path("/app/backend/.env"))

import bcrypt
import jwt
from motor.motor_asyncio import AsyncIOMotorClient
from openai import OpenAI

# Colors for output
class C:
    OK = "\033[92m"
    FAIL = "\033[91m"
    INFO = "\033[94m"
    WARN = "\033[93m"
    END = "\033[0m"

def log_pass(msg): print(f"{C.OK}[PASS]{C.END} {msg}")
def log_fail(msg): print(f"{C.FAIL}[FAIL]{C.END} {msg}")
def log_info(msg): print(f"{C.INFO}[INFO]{C.END} {msg}")


# --------------------------------------------------------------------
# TEST 1: OpenAI NPC Generation with Structured Output
# --------------------------------------------------------------------
def test_openai_npc_generation():
    log_info("=== Test 1: OpenAI NPC Generation (Structured Output) ===")
    api_key = os.environ["OPENAI_API_KEY"]
    model = os.environ.get("OPENAI_MODEL", "gpt-4o-mini")

    client = OpenAI(api_key=api_key)

    # Schema for NPC personality/backstory
    npc_schema = {
        "type": "object",
        "properties": {
            "personality": {"type": "string", "description": "1-2 sentence personality summary"},
            "ideal": {"type": "string", "description": "What the NPC believes in"},
            "bond": {"type": "string", "description": "What the NPC cares about"},
            "flaw": {"type": "string", "description": "A weakness or vice"},
            "mannerism": {"type": "string", "description": "A noticeable physical or verbal tic"},
            "backstory": {"type": "string", "description": "1-2 paragraph backstory"},
        },
        "required": ["personality", "ideal", "bond", "flaw", "mannerism", "backstory"],
        "additionalProperties": False,
    }

    prompt = (
        "Generate a D&D 5e NPC. Race: Tiefling. Class: Bard. Level: 4. Alignment: Chaotic Good. "
        "Role hint: traveling storyteller in a port city. "
        "Return STRICTLY valid JSON matching the provided schema."
    )

    try:
        # Use chat.completions with json_object response format (broadly compatible)
        resp = client.chat.completions.create(
            model=model,
            messages=[
                {"role": "system", "content": "You are a D&D 5e NPC generator. Always return valid JSON."},
                {"role": "user", "content": prompt + "\n\nSchema: " + json.dumps(npc_schema)},
            ],
            response_format={"type": "json_object"},
            temperature=0.9,
            max_tokens=600,
        )
        raw = resp.choices[0].message.content
        log_info(f"OpenAI raw response (first 200 chars): {raw[:200]}")
        data = json.loads(raw)

        required = ["personality", "ideal", "bond", "flaw", "mannerism", "backstory"]
        missing = [k for k in required if k not in data or not isinstance(data[k], str) or not data[k].strip()]
        if missing:
            log_fail(f"NPC response missing/empty fields: {missing}")
            return False

        log_pass(f"NPC generated. Personality: {data['personality'][:80]}...")
        log_pass(f"Backstory length: {len(data['backstory'])} chars")
        return True
    except Exception as e:
        log_fail(f"OpenAI NPC generation failed: {e}")
        return False


# --------------------------------------------------------------------
# TEST 2: Bcrypt + JWT Auth Flow
# --------------------------------------------------------------------
def test_auth_flow():
    log_info("=== Test 2: Bcrypt Password Hashing + JWT ===")
    secret = os.environ["JWT_SECRET"]
    algo = os.environ.get("JWT_ALGORITHM", "HS256")

    try:
        password = "test1234"
        hashed = bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt())
        assert bcrypt.checkpw(password.encode("utf-8"), hashed), "bcrypt verify failed"
        assert not bcrypt.checkpw(b"wrong", hashed), "bcrypt should reject wrong pw"
        log_pass("bcrypt hash + verify works")

        payload = {
            "user_id": "user_abc123",
            "email": "dm@test.com",
            "exp": datetime.now(timezone.utc) + timedelta(hours=1),
        }
        token = jwt.encode(payload, secret, algorithm=algo)
        decoded = jwt.decode(token, secret, algorithms=[algo])
        assert decoded["user_id"] == "user_abc123"
        log_pass(f"JWT encode/decode works (token len={len(token)})")
        return True
    except Exception as e:
        log_fail(f"Auth flow failed: {e}")
        return False


# --------------------------------------------------------------------
# TEST 3: MongoDB Connection + CRUD
# --------------------------------------------------------------------
async def test_mongo():
    log_info("=== Test 3: MongoDB Connection + CRUD ===")
    mongo_url = os.environ["MONGO_URL"]
    db_name = os.environ["DB_NAME"]
    try:
        client = AsyncIOMotorClient(mongo_url)
        db = client[db_name]

        # Insert
        doc = {"user_id": "poc_user_1", "name": "POC", "created_at": datetime.now(timezone.utc).isoformat()}
        await db.poc_test.delete_many({"user_id": "poc_user_1"})
        await db.poc_test.insert_one(doc)
        # Read
        found = await db.poc_test.find_one({"user_id": "poc_user_1"}, {"_id": 0})
        assert found is not None and found["name"] == "POC"
        # Update
        await db.poc_test.update_one({"user_id": "poc_user_1"}, {"$set": {"name": "POC2"}})
        found2 = await db.poc_test.find_one({"user_id": "poc_user_1"}, {"_id": 0})
        assert found2["name"] == "POC2"
        # Delete
        await db.poc_test.delete_one({"user_id": "poc_user_1"})
        log_pass("MongoDB insert/read/update/delete all work")

        # Verify db_name
        log_info(f"Connected to db: {db_name}")
        client.close()
        return True
    except Exception as e:
        log_fail(f"MongoDB CRUD failed: {e}")
        return False


# --------------------------------------------------------------------
# TEST 4: WebSocket Basic Mechanics (in-process FastAPI test)
# --------------------------------------------------------------------
async def test_websocket():
    log_info("=== Test 4: WebSocket Connect + Broadcast ===")
    try:
        from fastapi import FastAPI, WebSocket, WebSocketDisconnect
        import uvicorn
        import threading
        import websockets as ws_client
        from typing import Dict, Set

        # Build a tiny FastAPI app with a WS connection manager
        class CM:
            def __init__(self):
                self.channels: Dict[str, Set[WebSocket]] = {}

            async def join(self, ch: str, ws: WebSocket):
                await ws.accept()
                self.channels.setdefault(ch, set()).add(ws)

            def leave(self, ch: str, ws: WebSocket):
                if ch in self.channels:
                    self.channels[ch].discard(ws)

            async def broadcast(self, ch: str, msg: dict):
                if ch not in self.channels:
                    return 0
                count = 0
                for w in list(self.channels[ch]):
                    try:
                        await w.send_json(msg)
                        count += 1
                    except Exception:
                        self.channels[ch].discard(w)
                return count

        cm = CM()
        app = FastAPI()

        @app.websocket("/ws/{ch}")
        async def ws_endpoint(websocket: WebSocket, ch: str):
            await cm.join(ch, websocket)
            try:
                while True:
                    data = await websocket.receive_json()
                    await cm.broadcast(ch, {"echo": data})
            except WebSocketDisconnect:
                cm.leave(ch, websocket)

        # Run uvicorn in background thread
        config = uvicorn.Config(app, host="127.0.0.1", port=8765, log_level="error")
        server = uvicorn.Server(config)

        def run_server():
            asyncio.run(server.serve())

        thread = threading.Thread(target=run_server, daemon=True)
        thread.start()
        await asyncio.sleep(1.0)  # Let server start

        # Connect 2 clients to same channel and verify broadcast
        async with ws_client.connect("ws://127.0.0.1:8765/ws/session1") as c1, \
                   ws_client.connect("ws://127.0.0.1:8765/ws/session1") as c2:
            await c1.send(json.dumps({"action": "hp_change", "combatant": "goblin1", "delta": -5}))
            # Both should receive
            r1 = json.loads(await asyncio.wait_for(c1.recv(), timeout=3))
            r2 = json.loads(await asyncio.wait_for(c2.recv(), timeout=3))
            assert r1["echo"]["action"] == "hp_change"
            assert r2["echo"]["action"] == "hp_change"
            log_pass("WebSocket broadcast works — both clients received the message")

        # Test isolation: session2 shouldn't get session1 messages
        async with ws_client.connect("ws://127.0.0.1:8765/ws/session1") as cA, \
                   ws_client.connect("ws://127.0.0.1:8765/ws/session2") as cB:
            await cA.send(json.dumps({"only": "session1"}))
            rA = json.loads(await asyncio.wait_for(cA.recv(), timeout=3))
            assert rA["echo"]["only"] == "session1"
            try:
                await asyncio.wait_for(cB.recv(), timeout=1)
                log_fail("Session isolation BROKEN — session2 received session1 message")
                return False
            except asyncio.TimeoutError:
                log_pass("WebSocket session isolation works (session2 didn't get session1 msg)")

        # Shutdown
        server.should_exit = True
        await asyncio.sleep(0.3)
        return True
    except Exception as e:
        log_fail(f"WebSocket test failed: {e}")
        import traceback
        traceback.print_exc()
        return False


# --------------------------------------------------------------------
# TEST 5: 5e Combat Math (sanity)
# --------------------------------------------------------------------
def test_combat_math():
    log_info("=== Test 5: 5e Combat Math (initiative sort + death save logic) ===")
    try:
        # Initiative sort: by initiative DESC, dex tiebreaker DESC
        combatants = [
            {"name": "Goblin A", "init": 14, "dex_tb": 13},
            {"name": "Fighter", "init": 18, "dex_tb": 12},
            {"name": "Goblin B", "init": 14, "dex_tb": 16},
            {"name": "Wizard", "init": 14, "dex_tb": 14},
        ]
        sorted_c = sorted(combatants, key=lambda c: (-c["init"], -c["dex_tb"]))
        order = [c["name"] for c in sorted_c]
        assert order == ["Fighter", "Goblin B", "Wizard", "Goblin A"], f"unexpected order: {order}"
        log_pass(f"Initiative sort order: {order}")

        # Death save logic: 3 successes => stable, 3 failures => dead
        def update_death_saves(state, roll):
            """state = {'successes': int, 'failures': int}; returns new state + status"""
            s = dict(state)
            if roll == 1:
                s["failures"] += 2  # Crit fail
            elif roll == 20:
                # Nat 20: regain 1 HP, all death saves reset
                return {"successes": 0, "failures": 0}, "stable_1hp"
            elif roll >= 10:
                s["successes"] += 1
            else:
                s["failures"] += 1

            if s["failures"] >= 3:
                return s, "dead"
            if s["successes"] >= 3:
                return s, "stable"
            return s, "downed"

        s, st = update_death_saves({"successes": 0, "failures": 0}, 15)
        assert st == "downed" and s["successes"] == 1
        s, st = update_death_saves(s, 12); s, st = update_death_saves(s, 18)
        assert st == "stable", f"expected stable, got {st}"
        log_pass("Death save logic (3 successes => stable) works")

        s2, st2 = update_death_saves({"successes": 0, "failures": 2}, 5)
        assert st2 == "dead"
        log_pass("Death save logic (3 failures => dead) works")

        s3, st3 = update_death_saves({"successes": 1, "failures": 1}, 1)
        assert st3 == "dead"  # Crit fail = 2 failures => 3 total
        log_pass("Death save crit fail (rolled 1 = 2 failures) works")
        return True
    except Exception as e:
        log_fail(f"Combat math failed: {e}")
        return False


# --------------------------------------------------------------------
# RUNNER
# --------------------------------------------------------------------
async def main():
    print("\n" + "=" * 70)
    print(" D&D 5e Session Companion — POC Core Test Suite")
    print("=" * 70 + "\n")

    results = {}
    results["openai_npc"] = test_openai_npc_generation()
    print()
    results["auth"] = test_auth_flow()
    print()
    results["mongo"] = await test_mongo()
    print()
    results["websocket"] = await test_websocket()
    print()
    results["combat_math"] = test_combat_math()
    print()

    print("=" * 70)
    print(" SUMMARY")
    print("=" * 70)
    all_pass = True
    for name, ok in results.items():
        status = f"{C.OK}PASS{C.END}" if ok else f"{C.FAIL}FAIL{C.END}"
        print(f"  {name:20s} {status}")
        if not ok:
            all_pass = False
    print("=" * 70)
    print(f"\n{C.OK if all_pass else C.FAIL}OVERALL: {'ALL PASSED' if all_pass else 'FAILURES — FIX BEFORE BUILDING'}{C.END}\n")
    sys.exit(0 if all_pass else 1)


if __name__ == "__main__":
    asyncio.run(main())
