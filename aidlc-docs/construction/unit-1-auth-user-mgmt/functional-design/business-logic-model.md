# Business Logic Model — Unit 1: Authentication & User Management

---

## 1. Authentication Flow

### 1.1 Login Flow

```
POST /auth/login
  │
  ├─ 1. Validate input (username non-empty, password non-empty)
  ├─ 2. Load User record by username from Users table
  │     └─ If not found → return generic error (do NOT reveal "user not found")
  ├─ 3. Check account status
  │     └─ If status = inactive → return generic error
  ├─ 4. Check lockout
  │     └─ If lockedUntil > now → return "Account locked. Contact administrator."
  ├─ 5. Verify password (argon2id hash comparison)
  │     ├─ If FAIL:
  │     │   ├─ Increment failedLoginAttempts counter
  │     │   ├─ If failedLoginAttempts >= 5 → set lockedUntil = MAX_VALUE (admin-only unlock)
  │     │   └─ Return generic error (same message regardless of reason)
  │     └─ If PASS:
  │         ├─ Reset failedLoginAttempts = 0, clear lockedUntil
  │         ├─ Generate access token (JWT, 15 min expiry)
  │         ├─ Generate refresh token (opaque UUID, 7 days expiry)
  │         ├─ Store Session record in Sessions table (sessionId, userId, refreshToken hash, expiresAt TTL)
  │         └─ Return { accessToken, refreshToken, user: { userId, name, role, department, status } }
```

### 1.2 Token Refresh Flow

```
POST /auth/refresh
  │
  ├─ 1. Validate refreshToken present in request body
  ├─ 2. Look up Session by refreshToken hash in Sessions table
  │     └─ If not found or expired (TTL) → return 401
  ├─ 3. Load User record, check status = active
  │     └─ If inactive → delete Session, return 401
  ├─ 4. Issue new access token (JWT, 15 min)
  └─ 5. Return { accessToken }
  (refresh token is NOT rotated — same refresh token valid for 7 days)
```

### 1.3 Logout Flow

```
POST /auth/logout
  │
  ├─ 1. Extract userId from validated JWT (via AuthMiddleware)
  ├─ 2. Delete all Session records for userId from Sessions table
  └─ 3. Return { success: true }
```

### 1.4 JWT Payload Structure

```json
{
  "sub": "<userId>",
  "name": "<user full name>",
  "role": "employee | panel_member | admin",
  "department": "<department name>",
  "iat": <issued-at epoch>,
  "exp": <expiry epoch>
}
```

JWT signed with HS256 using secret from AWS Secrets Manager (`ideation-portal/jwt-secret`).

---

## 2. Session Lifecycle

| Event | Action |
|---|---|
| Successful login | Create Session record (TTL = 7 days) |
| Token refresh | Validate Session exists and not expired |
| Logout | Delete all Sessions for userId |
| User deactivated | Delete all Sessions for userId (immediate force-logout) |
| Session TTL expires | DynamoDB auto-deletes (no application action needed) |

---

## 3. Account Lockout Policy

| Condition | Behavior |
|---|---|
| failedLoginAttempts < 5 | Increment counter, return generic error |
| failedLoginAttempts reaches 5 | Set `lockedUntil` to far-future epoch (effectively permanent) |
| Locked account login attempt | Return "Account locked. Contact administrator." |
| Admin unlocks account | Reset `failedLoginAttempts = 0`, clear `lockedUntil` |
| Successful login | Reset `failedLoginAttempts = 0`, clear `lockedUntil` |

Tracking is **per username only** (no IP tracking).

---

## 4. User Management Flow

### 4.1 Create User

```
POST /users (Admin only)
  │
  ├─ 1. Validate input: name, email, department, role, password (all required)
  ├─ 2. Check email uniqueness in Users table (GSI: email-index)
  │     └─ If duplicate → return 409 Conflict
  ├─ 3. Validate password policy: min 8 chars, ≥1 uppercase, ≥1 number
  ├─ 4. Hash password with argon2id
  ├─ 5. Generate userId (UUID v4)
  ├─ 6. Write User record to Users table (status = active, failedLoginAttempts = 0)
  ├─ 7. Log audit event: { action: USER_CREATED, actorId: adminId, entityId: userId }
  └─ 8. Return { userId, user } (no passwordHash in response)
```

### 4.2 Update User

```
PUT /users/:userId (Admin only)
  │
  ├─ 1. Load User record, verify exists
  ├─ 2. Admin cannot modify their own account → return 403 if userId == requesterId
  ├─ 3. Apply allowed field updates: name, department, role, password
  │     └─ If password provided: validate policy, re-hash with argon2id
  ├─ 4. Update updatedAt timestamp
  ├─ 5. Log audit event: { action: USER_UPDATED, actorId: adminId, entityId: userId, changes }
  └─ 6. Return { user }
```

### 4.3 Deactivate User

```
PUT /users/:userId/deactivate (Admin only)
  │
  ├─ 1. Load User record, verify exists and is currently active
  ├─ 2. Admin cannot deactivate their own account → return 403 if userId == requesterId
  ├─ 3. Set status = inactive
  ├─ 4. Delete all active Sessions for userId (immediate force-logout)
  ├─ 5. Log audit event: { action: USER_DEACTIVATED, actorId: adminId, entityId: userId }
  └─ 6. Return { success: true }
```

### 4.4 Reactivate User

```
PUT /users/:userId/reactivate (Admin only)
  │
  ├─ 1. Load User record, verify exists and is currently inactive
  ├─ 2. Set status = active, reset failedLoginAttempts = 0, clear lockedUntil
  ├─ 3. Log audit event: { action: USER_REACTIVATED, actorId: adminId, entityId: userId }
  └─ 4. Return { success: true }
```

### 4.5 User Anonymization (Data Deletion / PRIVACY)

```
DELETE /users/:userId (Admin only — GDPR right to erasure)
  │
  ├─ 1. Load User record, verify exists
  ├─ 2. Hard delete User record from Users table
  ├─ 3. Hard delete all Session records for userId
  ├─ 4. Anonymize all Ideas authored by userId: set authorName = "Deleted User", authorId = "deleted"
  ├─ 5. Anonymize all Comments by userId: set authorName = "Deleted User", authorId = "deleted"
  ├─ 6. Anonymize all Scores by userId: set panelMemberName = "Deleted User", panelMemberId = "deleted"
  ├─ 7. Log audit event: { action: USER_DELETED, actorId: adminId, entityId: userId }
  └─ 8. Return { success: true }
```

---

## 5. AuthMiddleware Flow (used by all protected handlers)

```
requireAuth(event, allowedRoles)
  │
  ├─ 1. Extract Authorization header → expect "Bearer <token>"
  │     └─ Missing or malformed → throw AppError(401)
  ├─ 2. Verify JWT signature using secret from Secrets Manager
  │     └─ Invalid signature or expired → throw AppError(401)
  ├─ 3. Extract claims: { sub (userId), role, department, name }
  ├─ 4. Check role is in allowedRoles
  │     └─ Not allowed → throw AppError(403)
  └─ 5. Return AuthContext { userId, role, department, name }
```

JWT secret is loaded once per Lambda cold start and cached in module scope.

---

## 6. Role-Based Redirect Logic (Frontend)

| Role | Post-Login Redirect |
|---|---|
| employee | `/` (Idea Feed) |
| panel_member | `/dashboard` |
| admin | `/admin` |
