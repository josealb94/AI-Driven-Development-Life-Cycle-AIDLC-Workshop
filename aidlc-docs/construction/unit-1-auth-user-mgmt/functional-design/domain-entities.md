# Domain Entities — Unit 1: Authentication & User Management

---

## Entity: User

**DynamoDB Table**: `ideation-users`
**Primary Key**: `userId` (PK)
**GSI**: `email-index` (email → userId, for uniqueness check and lookup)

| Field | Type | Required | Notes |
|---|---|---|---|
| userId | string (UUID v4) | Yes | Partition key |
| name | string | Yes | Full name, max 100 chars |
| email | string | Yes | Unique, lowercase-normalized |
| department | string | Yes | Auto-tagged on ideas |
| role | UserRole | Yes | `employee` \| `panel_member` \| `admin` |
| status | UserStatus | Yes | `active` \| `inactive` |
| passwordHash | string | Yes | argon2id hash — NEVER returned in API responses |
| failedLoginAttempts | number | Yes | Default 0; incremented on failed login |
| lockedUntil | number (epoch ms) | No | Set on lockout; cleared on successful login or admin unlock |
| createdAt | string (ISO 8601) | Yes | Set on creation |
| updatedAt | string (ISO 8601) | Yes | Updated on every write |

**Indexes**:
- GSI `email-index`: PK = `email` → enables O(1) email uniqueness check

---

## Entity: Session

**DynamoDB Table**: `ideation-sessions`
**Primary Key**: `sessionId` (PK)
**GSI**: `userId-index` (userId → sessionId, for bulk delete on logout/deactivation)
**TTL Attribute**: `expiresAt` (epoch seconds — DynamoDB auto-deletes expired sessions)

| Field | Type | Required | Notes |
|---|---|---|---|
| sessionId | string (UUID v4) | Yes | Partition key |
| userId | string | Yes | FK → User.userId |
| refreshTokenHash | string | Yes | SHA-256 hash of the raw refresh token |
| expiresAt | number (epoch seconds) | Yes | TTL attribute — 7 days from creation |
| createdAt | string (ISO 8601) | Yes | Set on creation |

**Indexes**:
- GSI `userId-index`: PK = `userId` → enables bulk delete of all sessions for a user (logout, deactivation)

---

## Value Objects

### UserRole
```typescript
type UserRole = 'employee' | 'panel_member' | 'admin';
```

### UserStatus
```typescript
type UserStatus = 'active' | 'inactive';
```

### AuthContext (runtime — not persisted)
```typescript
interface AuthContext {
  userId: string;
  name: string;
  role: UserRole;
  department: string;
}
```

### LoginResponse
```typescript
interface LoginResponse {
  accessToken: string;   // JWT, 15 min
  refreshToken: string;  // opaque UUID, 7 days
  user: {
    userId: string;
    name: string;
    role: UserRole;
    department: string;
    status: UserStatus;
  };
}
```

### UserResponse (API — no passwordHash)
```typescript
interface UserResponse {
  userId: string;
  name: string;
  email: string;
  department: string;
  role: UserRole;
  status: UserStatus;
  createdAt: string;
  updatedAt: string;
}
```

---

## Entity Relationships

```
User (1) ──────────── (N) Session
  │                         └─ userId FK
  │                         └─ TTL auto-expiry
  │
  └─ (1) ──── (N) AuditLog entries  [written by AuditService]
```

---

## DynamoDB Access Patterns

| Operation | Access Pattern | Index Used |
|---|---|---|
| Login — load user by username | Query by `email` (username = email) | GSI `email-index` |
| Load user by userId | GetItem by `userId` | Primary key |
| List all users (admin) | Scan with optional filters | Table scan (≤200 users) |
| Create session | PutItem | Primary key |
| Validate refresh token | Query by `refreshTokenHash` (scan or GSI) | Table scan (small table) |
| Delete sessions by userId | Query GSI `userId-index`, then BatchDelete | GSI `userId-index` |
| Auto-expire sessions | DynamoDB TTL on `expiresAt` | Built-in TTL |
