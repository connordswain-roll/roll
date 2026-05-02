# plan.md — D&D 5e Session Companion (FastAPI + React + MongoDB)

## 1) Objectives
- Deliver a **real-time** D&D 5e session workspace where a DM can run combat + loot and players can manage sheets/spells.
- Prove the riskiest integrations early: **WebSockets multi-user sync**, **OpenAI NPC generation**, and **Google OAuth**.
- Build an MVP with tight RBAC (DM/Player/Observer) and SRD seeded data (monsters/spells subset).

---

## 2) Implementation Steps

### Phase 1 — Core POC (Isolation) 
**Goal:** Prove end-to-end real-time + AI + OAuth core works before building full UI.

**Websearch (best practices/playbook)**
- WebSockets auth patterns in FastAPI (JWT via query param vs header).
- OpenAI structured outputs JSON schema + python SDK usage.
- Emergent Managed Google OAuth flow + callback handling.

**POC-1: WebSocket real-time state**
- Minimal FastAPI app with:
  - `POST /api/poc/session` (creates session doc)
  - `WS /api/ws/poc/{session_id}?token=...` (auth required)
  - `POST /api/poc/broadcast` updates a simple `encounter_state` doc and broadcasts.
- Verify with 2 browser tabs: update propagates instantly; reconnect resync works.

**POC-2: OpenAI NPC generator**
- Standalone python script + FastAPI endpoint:
  - `POST /api/poc/npc_generate` → returns **validated JSON** `{name, appearance, mannerism, bond, flaw, hook}`.
- Add retries + JSON parse validation; store result in Mongo.

**POC-3: Google OAuth login (Emergent managed)**
- Minimal frontend page with “Continue with Google”.
- Backend callback exchanges token → creates/gets user → returns JWT.

**Exit criteria (don’t proceed until true)**
- WebSockets: multi-tab sync stable (join/leave/presence), no auth bypass.
- OpenAI: 10 consecutive generations validate against schema.
- Google OAuth: sign-in works and returns usable JWT.

**User stories (Phase 1)**
1. As a DM, I can open two tabs and see a test “encounter state” update in real time.
2. As a user, I can sign in with Google and receive a session token.
3. As a DM, I can call “Generate NPC” and receive valid structured output every time.
4. As a user, when I refresh, my client resyncs to the latest server state.
5. As a user, I can see who is connected to a session (presence join/leave).

---

### Phase 2 — V1 App Development (MVP, core flows; keep auth minimal or dev-bypass first)
**Goal:** Build the working app around proven realtime + AI.

**Backend (FastAPI + Motor)**
- Project skeleton: settings, db, models (Pydantic), repos, routers.
- Dev seed:
  - users: dm@test.com, player@test.com, observer@test.com
  - SRD subsets: monsters (~150), spells (~300)
- Core entities + CRUD:
  - campaigns, campaign_members (invite code join)
  - sessions
  - characters (PC sheet essentials)
  - prepared_spell_lists + slot tracking
  - loot_items + inventory_items
  - encounters + combatants (initiative + combat state)
- RBAC dependency/decorators enforcing DM/Player/Observer access.
- WebSocket channels per session: broadcast events for loot/encounter/combatants/presence.

**Frontend (React + Tailwind + shadcn/ui)**
- Routes: login/register, dashboard, campaign detail, session workspace, character sheet, spells, monsters (DM), NPC generator (DM), encounter tracker.
- Session workspace tabs: Encounters / Loot / Pinned (monsters+npcs) / Players.
- Minimal “command-ish” inputs:
  - Loot add supports `/loot Item xN` parse.
- UI themes: Dark default + Parchment toggle (simple CSS variables).

**V1 flows to implement first (in this order)**
1. Campaign join/create + session create/list.
2. Character create + sheet view/edit (HP, AC, conditions, spell slots).
3. Spell lookup + prepared list + slot tracker + long rest.
4. Loot add + claim + inventory + real-time conflict handling.
5. Encounter create + initiative list + next turn + HP/conditions + death saves + concentration.

**Phase 2 test checkpoint**
- Run `testing_agent_v3` end-to-end on: create campaign → join → create session → create character → prepare spell → add loot → claim loot → start encounter → run 1 round.

**User stories (Phase 2)**
1. As a DM, I can create a campaign, create a session, and invite a player via invite code.
2. As a player, I can create my character and update HP/conditions and see it auto-save.
3. As a player, I can search spells, add to my prepared list, and spend/restore spell slots.
4. As a DM, I can add loot and players can claim it; double-claim is prevented server-side.
5. As a DM, I can create an encounter and advance turns while all players see updates live.

---

### Phase 3 — Add Auth (full), AI NPCs (productionized), and Combat depth
**Goal:** Harden multi-user usage and complete “weekly session” experience.

**Auth hardening**
- Enable Email/Password registration + login (bcrypt + JWT).
- Enable Google OAuth alongside email accounts; account-linking rules.
- Replace dev-bypass seed path with dev-only seed script.

**AI NPC generator (full feature)**
- DM form: race/class/level/alignment/role hint; optional name.
- Deterministic stat stub builder + OpenAI for personality/backstory; store to `npcs_generated`.
- Pin NPCs to session “prep rail”; add NPC to encounter as combatant.

**Initiative tracker upgrades (most complex)**
- Legendary actions counter reset per round.
- Hidden HP for monsters (players see Healthy/Wounded/Bloodied).
- Auto prompts: concentration CON save on damage.
- Combat log + archive encounter.

**Phase 3 test checkpoint**
- Run `testing_agent_v3` with real auth: DM google login + player email login; run combat + loot + NPC.

**User stories (Phase 3)**
1. As a user, I can register by email/password and later also sign in with Google.
2. As a DM, I can generate an NPC and pin it to my session for quick reuse.
3. As a DM, I can toggle hidden HP so players can’t see exact monster HP.
4. As a player, when my character takes damage while concentrating, I get a save prompt.
5. As a DM, I can end an encounter and later review a basic combat log.

---

### Phase 4 — Polish + Reliability + Comprehensive Testing
- Responsive improvements (tablet-first), empty states, toasts.
- Connection indicator + basic offline buffering for local edits.
- Keyboard shortcuts (next turn, search focus) + command palette (optional).
- Activity feed (audit_log) for loot claims/encounter changes.
- Performance: indexes in Mongo (campaign_id, session_id, encounter_id, text search).

**Phase 4 test checkpoint**
- Run `testing_agent_v3` + manual multi-tab concurrency tests (loot claim + turn advance).

**User stories (Phase 4)**
1. As a user, I can see my connection state and recover gracefully after reconnect.
2. As a DM, I can run a full session on a tablet without layout breaking.
3. As a player, I can quickly find spells with filters and keep my prepared list tidy.
4. As a DM, I can review a simple activity log to understand what changed.
5. As a user, I can use keyboard shortcuts to advance turns faster.

---

## 3) Next Actions
1. Implement Phase 1 POCs in backend + minimal frontend pages.
2. Validate POC exit criteria (WS sync, OpenAI JSON validity, Google OAuth JWT).
3. Once stable, build Phase 2 MVP flows in the order listed and run `testing_agent_v3`.

---

## 4) Success Criteria
- DM can: create campaign → invite players → create session → generate NPC → start encounter → run combat (HP/conditions/death saves) → award loot.
- Player can: join session → manage character + prepared spells/slots → see live combat + claim loot.
- Real-time sync is reliable across multiple clients; conflict cases (loot claim) are handled server-side.
- Google OAuth + Email/Password both work; RBAC prevents cross-role edits.
- `testing_agent_v3` passes all Phase 2–4 checkpoints without regressions.
