# Logical Components — Unit 1: Authentication & User Management

---

## Component Map

```
┌─────────────────────────────────────────────────────────────────┐
│                    API Gateway (REST)                           │
│  POST /auth/login   POST /auth/logout   POST /auth/refresh      │
│  POST /users   GET /users   PUT /users/:id   DELETE /users/:id  │
└────────────────────────┬────────────────────────────────────────┘
                         │
          ┌──────────────┴──────────────┐
          │                             │
┌─────────▼──────────┐       ┌──────────▼──────────┐
│   AuthHandler      │       │    UserHandler       │
│   Lambda (512MB)   │       │    Lambda (256MB)    │
│                    │       │                      │
│  ┌──────────────┐  │       │  ┌───────────────┐   │
│  │ Zod Schemas  │  │       │  │  Zod Schemas  │   │
│  └──────┬───────┘  │       │  └──────┬────────┘   │
│         │          │       │         │             │
│  ┌──────▼───────┐  │       │  ┌──────▼────────┐   │
│  │  AuthService │  │       │  │  UserService  │   │
│  └──────┬───────┘  │       │  └──────┬────────┘   │
└─────────┼──────────┘       └─────────┼─────────────┘
          │                            │
          └──────────┬─────────────────┘
                     │
        ┌────────────┼────────────────┐
        │            │                │
┌───────▼──────┐ ┌───▼──────────┐ ┌──▼────────────┐
│  UserRepo    │ │  SessionRepo │ │  AuditService │
│  (DynamoDB)  │ │  (DynamoDB)  │ │  (DynamoDB)   │
└───────┬──────┘ └───┬──────────┘ └───────────────┘
        │            │
┌───────▼────────────▼──────────────────────────────┐
│                  DynamoDBClient                    │
│           (shared, Unit 0 — with retry)            │
└───────────────────────────────────────────────────┘

┌───────────────────────────────────────────────────┐
│              AWS Secrets Manager                  │
│         ideation-portal/jwt-secret                │
│    (cached in Lambda module scope at cold start)  │
└───────────────────────────────────────────────────┘
```

---

## Logical Component Descriptions

### AuthHandler (Lambda — 512MB, 10s timeout)
Entry point for all auth routes. Responsibilities:
- Parse and validate request body with Zod schemas
- Route to correct AuthService method based on HTTP method + path
- Apply `withErrorHandler` wrapper
- Format and return API Gateway proxy response

### UserHandler (Lambda — 256MB, 10s timeout)
Entry point for all user management routes. Responsibilities:
- Apply `requireAuth(event, ['admin'])` via AuthMiddleware
- Parse and validate request body/path params with Zod schemas
- Route to correct UserService method
- Apply `withErrorHandler` wrapper

### AuthService
Pure business logic — no HTTP concerns. Responsibilities:
- `authenticate(username, password)` — full login flow
- `refreshSession(refreshToken)` — token refresh
- `invalidateSession(userId)` — logout
- `recordFailedAttempt(userId)` — lockout counter
- JWT generation and verification (uses cached secret)
- argon2id hash verification

### UserService
Pure business logic — no HTTP concerns. Responsibilities:
- `createUser(data, actorId)` — create + audit
- `updateUser(userId, data, actorId)` — update + audit
- `deactivateUser(userId, actorId)` — deactivate + session invalidation + audit
- `reactivateUser(userId, actorId)` — reactivate + audit
- `deleteUser(userId, actorId)` — hard delete + anonymization + audit
- Password hashing (argon2id) and policy validation

### UserRepository
DynamoDB data access for Users table. Responsibilities:
- `findById(userId)` → GetItem
- `findByEmail(email)` → Query GSI email-index
- `create(user)` → PutItem (condition: userId not exists)
- `update(userId, fields)` → UpdateItem
- `list(page, limit)` → Scan with pagination
- `incrementFailedAttempts(userId)` → atomic ADD
- `lockAccount(userId)` → UpdateItem SET lockedUntil
- `unlockAccount(userId)` → UpdateItem REMOVE lockedUntil, SET failedLoginAttempts=0

### SessionRepository
DynamoDB data access for Sessions table. Responsibilities:
- `create(session)` → PutItem
- `findByTokenHash(hash)` → Scan (small table)
- `deleteByUserId(userId)` → Query GSI userId-index + BatchDelete
- `deleteById(sessionId)` → DeleteItem

### AuditService (shared — from Unit 0 stub, implemented here)
- `logEvent(actorId, actionType, entityType, entityId, metadata)` → PutItem to AuditLog table
- Used by both AuthService and UserService for all state-changing operations

### AuthMiddleware (full implementation — replaces Unit 0 stub)
- `requireAuth(event, allowedRoles)` → validates JWT, returns AuthContext
- Loads JWT secret from Secrets Manager (cached)
- Enforces deny-by-default role check

---

## Infrastructure Components Used

| Component | Source | Usage in Unit 1 |
|---|---|---|
| DynamoDBClient | Unit 0 shared | All repository operations |
| Logger | Unit 0 shared | Structured logging with PII scrubbing |
| withErrorHandler | Unit 0 middleware | Wraps all Lambda handlers |
| AppError | Unit 0 middleware | Typed HTTP errors |
| AWS Secrets Manager | Unit 0 SAM template | JWT secret storage |
| ideation-users table | Unit 0 SAM template | User persistence |
| ideation-sessions table | Unit 0 SAM template | Session persistence |
| ideation-audit-log table | Unit 0 SAM template | Audit event persistence |

---

## Layer Boundaries

```
Handler Layer    → HTTP parsing, Zod validation, response formatting
Service Layer    → Business logic, orchestration, no DynamoDB knowledge
Repository Layer → DynamoDB access patterns, no business logic
Shared Layer     → DynamoDBClient, Logger, AppError (cross-cutting)
```

No layer may skip a level — handlers never call repositories directly, services never parse HTTP events.
