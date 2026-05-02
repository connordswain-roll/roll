# plan.md — D&D 5e Session Companion (FastAPI + React + MongoDB)

## 1) Objectives
- Deliver a **real-time** D&D 5e session workspace where a DM can run combat + loot and players can manage sheets/spells.
- Prove and productionize the core integrations: **WebSockets multi-user sync**, **OpenAI NPC generation**, and **Google OAuth**.
- Build an MVP with tight RBAC (DM/Player/Observer) and SRD seeded data.
- **Current status update:** Phase 1 POC is complete and Phase 2 (main app build) is complete for both backend and frontend. Remaining work is primarily **E2E testing, bugfixing, and polish**.

---

## 2) Implementation Steps

### Phase 1 — Core POC (Isolation) ✅ COMPLETED
**Goal:** Prove end-to-end real-time + AI + OAuth core works before building full UI.

**What was done (validated in `/app/poc_test_core.py`):**
- ✅ OpenAI NPC generation returns valid structured JSON.
- ✅ bcrypt password hashing + JWT encoding/decoding.
- ✅ MongoDB (Motor) connection + CRUD.
- ✅ WebSocket multi-client broadcast + per-channel isolation.
- ✅ 5e combat math sanity checks (initiative sorting, death save logic).

**Exit criteria:**
- ✅ WebSockets multi-tab sync stable.
- ✅ OpenAI generation schema-valid.
- ✅ Google OAuth implemented in main app and queued for browser testing in Phase 2/4 E2E.

**User stories (Phase 1):** Completed via POC and verified again in Phase 2 app wiring.

---

### Phase 2 — V1 App Development (MVP) ✅ IMPLEMENTED (Backend + Frontend)
**Goal:** Build the working app around proven realtime + AI.

#### Backend (FastAPI + Motor + MongoDB) ✅
**Infrastructure:**
- ✅ FastAPI server mounted on `/api` with CORS and lifespan boot.
- ✅ MongoDB indexes created on startup.
- ✅ Seed pipeline on startup.

**Auth (Email/Password + Emergent Google OAuth):**
- ✅ Email/password register + login (bcrypt + JWT).
- ✅ Emergent Managed Google OAuth session exchange (`/api/auth/google/session`) which sets httpOnly `session_token` cookie.
- ✅ `/api/auth/me` supports both cookie session and Bearer JWT.
- ✅ `/api/auth/logout` clears cookie + deletes session.

**RBAC & Membership:**
- ✅ Campaign membership with roles: `dm`, `player`, `observer`.
- ✅ FastAPI dependencies enforce role-based access (RLS-equivalent middleware pattern).

**Core entities & routers:**
- ✅ Campaigns + members + invite codes
- ✅ Sessions (create/list/status)
- ✅ Characters CRUD + long rest
- ✅ Prepared spells (bookmark/unbookmark) + inventory CRUD
- ✅ SRD spells/monsters search APIs
- ✅ NPC generator (deterministic stat block + OpenAI personality/backstory)
- ✅ Encounters + combatants + initiative flow
- ✅ Combat actions: next turn, auto-roll monsters, HP change, death saves
- ✅ Loot system: add, slash command, atomic claim with 409 conflict, unclaim, delete

**Real-time WebSockets:**
- ✅ `/api/ws/sessions/{session_id}?token=...` with auth via JWT or session token.
- ✅ Presence init/join/leave.
- ✅ Broadcast events for loot and combat changes.

**SRD dataset:**
- ✅ Seeded from open5e wotc-srd subset on first boot:
  - ✅ 319 spells
  - ✅ 322 monsters

**Test users:**
- ✅ dm@test.com / test1234
- ✅ player@test.com / test1234
- ✅ observer@test.com / test1234

#### Frontend (React + Tailwind + shadcn/ui) ✅
**Design system / themes:**
- ✅ Dark default theme + Light + Parchment theme using CSS variables.
- ✅ Fonts loaded: Cinzel (display), Spectral (body), Manrope (UI), IBM Plex Mono (mono).
- ✅ Theme cycle button in header.

**Auth UX:**
- ✅ Login, Register, and OAuth callback handling.
- ✅ `AuthContext` handles the Emergent OAuth `session_id` hash race condition.

**Navigation & shell:**
- ✅ AppShell header with navigation (Campaigns / Spells / Join), theme toggle, user menu.

**Pages implemented:**
- ✅ Dashboard (hero + campaign cards)
- ✅ New campaign, Join campaign
- ✅ Campaign detail (Sessions/Members/Characters/NPCs/Monsters tabs + invite copy + member role mgmt)
- ✅ Session workspace (Encounters/Loot/Pinned/Party tabs) with:
  - ✅ Connection status banner
  - ✅ Presence stack
  - ✅ Loot add + `/loot Item xN` slash input
- ✅ Encounter page (Initiative Tracker marquee feature):
  - ✅ Active turn highlight + pulse
  - ✅ HP +/- + delta input
  - ✅ Conditions dialog + pills
  - ✅ Concentration indicator
  - ✅ Hidden HP toggle (players see Healthy/Wounded/Bloodied labels)
  - ✅ Death saves UI + d20 roll dialog
  - ✅ Legendary action chips/counter
  - ✅ Surprise + lair action badges
  - ✅ Keyboard shortcut: `n` for next turn
- ✅ Character sheet (HP edits, conditions, prepared spells, slot pips, Long Rest, inventory equip/delete)
- ✅ Spell library (search + filters + prepare/unprepare to selected character)
- ✅ Monster browser (search + CR/type filters + canonical stat block in Sheet)
- ✅ NPC generator (form + AI output + recents + pin toggle)

**Components implemented:**
- ✅ Canonical-ish StatBlock component (red header, ability scores, actions/legendary actions)
- ✅ SpellCard, LootCard
- ✅ ConnectionBanner, PresenceStack
- ✅ WebSocket hook `useSessionWs`

#### Phase 2 user stories coverage
- ✅ Campaign join/create + sessions + members/roles
- ✅ Character creation + sheet edits
- ✅ Spell search + prepared list + slot tracking + long rest
- ✅ Loot add/claim with race-safe server-side conflict handling
- ✅ Encounter creation + combatant add + initiative + next turn + HP/conditions + death saves + legendary + hidden HP
- ✅ Real-time sync via WebSockets for core session events

**Known partials / follow-ups identified during build:**
- ⚠️ “Pin monsters/NPCs to session” exists in data model and NPC pinning UI exists, but session-level pin rail management is only partially wired (monsters pinning UI not fully present).

---

### Phase 3 — Post-MVP Hardening (Polish + Reliability + Completeness) ⏳ NEXT
**Goal:** Stabilize for real tables and fill remaining gaps from the original spec.

**Auth hardening / account linking:**
- ⏳ Define account-linking rules (same email via Google + email/password).
- ⏳ Add optional “remember me” for JWT-based flows (or pivot fully to cookie sessions).

**Real-time reliability improvements:**
- ⏳ Add reconnect resync endpoint(s) for encounter/session snapshot to guarantee full consistency after reconnect.
- ⏳ Add basic offline buffering (localStorage queue) for non-critical edits.

**Session pin rail completion:**
- ⏳ Add UI controls to pin/unpin monsters and NPCs per session (currently partly implemented).
- ⏳ Add pinned rail selection in Encounter “Add combatant” dialog beyond existing session model.

**Initiative tracker depth upgrades:**
- ⏳ Concentration CON save prompt modal on damage (currently manual toggle).
- ⏳ Combat log / activity timeline (server `audit_log` + UI drawer).

**Testing checkpoint:**
- ⏳ Run `testing_agent_v3` with:
  - Google OAuth login
  - Email/password login
  - Multi-user WebSocket sync verification (2 sessions)

---

### Phase 4 — Comprehensive Testing + QA ✅/⏳ IN PROGRESS
- ✅ Manual smoke tests via curl and browser screenshots.
- ⏳ Run full `testing_agent_v3` end-to-end:
  1) Login
  2) Create campaign
  3) Join with invite
  4) Create session
  5) Create character
  6) Prepare spell
  7) Add loot
  8) Claim loot
  9) Create encounter
  10) Add combatants
  11) Start encounter
  12) Run a round (HP changes, death saves)
- ⏳ Fix any bugs found and re-run until green.

---

## 3) Next Actions
1. Complete `testing_agent_v3` run(s) and capture failures in `/app/test_reports/`.
2. Fix issues found (priority: auth gating, encounter flow, loot claim race, WebSocket reconnect).
3. Finish session-level pin rail UI (monsters + NPCs) to match the spec.
4. Run final regression pass (desktop + iPad breakpoints 768/1024 + reduced motion).

---

## 4) Success Criteria (Updated)
- ✅ DM can run a full session end-to-end: campaign → session → encounter → combat → loot.
- ✅ Player can: join → manage character sheet → prepare spells → claim loot.
- ✅ Real-time sync works for encounter and loot across multiple clients.
- ✅ SRD spell + monster lookup is seeded and searchable.
- ⏳ Google OAuth verified via browser E2E.
- ⏳ `testing_agent_v3` passes all checkpoints without regressions.
