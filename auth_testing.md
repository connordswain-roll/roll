# Auth-Gated App Testing Playbook (Emergent Google OAuth)

This playbook is used by the testing agent and main agent to test auth-gated routes.

## Step 1: Create Test User & Session
```bash
mongosh --eval "
use('test_database');
var userId = 'test-user-' + Date.now();
var sessionToken = 'test_session_' + Date.now();
db.users.insertOne({
  user_id: userId,
  email: 'test.user.' + Date.now() + '@example.com',
  name: 'Test User',
  picture: 'https://via.placeholder.com/150',
  auth_provider: 'google',
  created_at: new Date()
});
db.user_sessions.insertOne({
  user_id: userId,
  session_token: sessionToken,
  expires_at: new Date(Date.now() + 7*24*60*60*1000),
  created_at: new Date()
});
print('Session token: ' + sessionToken);
print('User ID: ' + userId);
"
```

## Step 2: Test Backend API
```bash
# Test auth endpoint
curl -X GET "https://vtt-companion-app.preview.emergentagent.com/api/auth/me" \
  -H "Authorization: Bearer YOUR_SESSION_TOKEN"

# Test protected endpoints
curl -X GET "https://vtt-companion-app.preview.emergentagent.com/api/campaigns" \
  -H "Authorization: Bearer YOUR_SESSION_TOKEN"
```

## Step 3: Browser Testing
```javascript
await page.context.add_cookies([{
  "name": "session_token",
  "value": "YOUR_SESSION_TOKEN",
  "domain": "vtt-companion-app.preview.emergentagent.com",
  "path": "/",
  "httpOnly": true,
  "secure": true,
  "sameSite": "None"
}]);
await page.goto("https://vtt-companion-app.preview.emergentagent.com/dashboard");
```

## Email/Password Bypass for Testing
The app supports both Google OAuth and Email/Password login. For backend testing
without browser, use the email/password endpoints.

Test accounts seeded automatically (see /app/backend/scripts/seed.py):
- DM:        dm@test.com        / test1234
- Player:    player@test.com    / test1234
- Observer:  observer@test.com  / test1234

```bash
# Login (returns JWT)
curl -X POST "https://vtt-companion-app.preview.emergentagent.com/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"dm@test.com","password":"test1234"}'

# Use JWT
curl -X GET "https://vtt-companion-app.preview.emergentagent.com/api/auth/me" \
  -H "Authorization: Bearer <JWT_FROM_LOGIN>"
```

## Quick Debug
```bash
mongosh --eval "
use('test_database');
db.users.find().limit(2).pretty();
db.user_sessions.find().limit(2).pretty();
"

# Clean test data
mongosh --eval "
use('test_database');
db.users.deleteMany({email: /test\.user\./});
db.user_sessions.deleteMany({session_token: /test_session/});
"
```

## Checklist
- [ ] User document has `user_id` field (custom UUID)
- [ ] Session `user_id` matches user's `user_id` exactly
- [ ] All MongoDB queries use `{"_id": 0}` projection
- [ ] Backend queries use `user_id` (not `_id` or `id`)
- [ ] `/api/auth/me` returns user data via cookie OR Bearer token
- [ ] Browser loads dashboard (not login page) when cookie is set
