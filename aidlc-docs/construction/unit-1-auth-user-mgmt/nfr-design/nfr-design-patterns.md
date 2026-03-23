# NFR Design Patterns — Unit 1: Authentication & User Management

---

## Pattern 1: Secrets Caching (Cold Start Optimization)

**Addresses**: NFR-U1-01 (Security), NFR-U1-02 (Performance)

JWT secret and argon2id parameters are loaded from AWS Secrets Manager **once per Lambda cold start** and cached in module scope. Subsequent invocations within the same container reuse the cached value — no per-request Secrets Manager API call.

```
Lambda Container Lifecycle:
  Cold Start → load secret from Secrets Manager → cache in module scope
  Warm Invocation 1 → use cached secret
  Warm Invocation 2 → use cached secret
  ...
  Container recycled → next cold start reloads secret
```

**Implementation**: Module-level `let cachedSecret: string | null = null` with lazy initialization on first invocation.

---

## Pattern 2: Secure Token Exchange (Refresh Token Rotation Guard)

**Addresses**: NFR-U1-01 (Security)

Refresh tokens are opaque UUIDs stored as SHA-256 hashes in DynamoDB. The exchange flow ensures:

1. Raw token returned to client at login — never stored server-side
2. Only the hash is persisted — DynamoDB breach does not expose valid tokens
3. Logout deletes all session records — tokens become immediately invalid regardless of TTL

```
Login:
  raw_token = crypto.randomUUID()
  hash = SHA-256(raw_token)
  DynamoDB.put({ refreshTokenHash: hash, expiresAt: now + 7days })
  return raw_token to client

Refresh:
  hash = SHA-256(incoming_token)
  session = DynamoDB.scan({ refreshTokenHash: hash })
  if not found or expired → 401
```

---

## Pattern 3: Fail-Safe Authorization (Deny by Default)

**Addresses**: NFR-U1-01 (Security)

AuthMiddleware uses an explicit allowlist of permitted roles. Any request that fails validation at any step returns an error — there is no fallthrough to a permissive state.

```
requireAuth(event, allowedRoles):
  step 1: missing/malformed header → throw 401  (STOP)
  step 2: invalid/expired JWT     → throw 401  (STOP)
  step 3: role not in allowedRoles → throw 403  (STOP)
  step 4: return AuthContext       (ONLY path to success)
```

No partial auth states. Every protected handler either gets a valid `AuthContext` or throws before executing any business logic.

---

## Pattern 4: Structured Error Responses (No Information Leakage)

**Addresses**: NFR-U1-01 (Security), NFR-U1-06 (Reliability)

All auth errors return the same generic message regardless of the actual failure reason:

| Actual Failure | Response to Client |
|---|---|
| User not found | `"Invalid credentials."` |
| Wrong password | `"Invalid credentials."` |
| Account inactive | `"Invalid credentials."` |
| Account locked | `"Account locked. Contact administrator."` |
| Expired JWT | `"Authentication required."` |
| Wrong role | `"Access denied."` |

Internal error details are logged (with correlation ID) but never surfaced to the client.

---

## Pattern 5: Atomic Lockout Counter (Optimistic Locking)

**Addresses**: NFR-U1-01 (Security), NFR-U1-04 (Availability)

DynamoDB `UpdateItem` with `ADD failedLoginAttempts :1` is atomic — no read-modify-write race condition. The lockout check uses a conditional expression:

```
UpdateItem:
  Key: { userId }
  UpdateExpression: ADD failedLoginAttempts :1
  ConditionExpression: attribute_exists(userId)
  
If failedLoginAttempts reaches 5:
  UpdateItem:
    SET lockedUntil = :farFuture, failedLoginAttempts = :5
```

This prevents a race condition where two simultaneous failed logins both read `attempts=4` and neither triggers lockout.

---

## Pattern 6: Bulk Session Invalidation (GSI Fan-Out Delete)

**Addresses**: NFR-U1-01 (Security), NFR-U1-04 (Availability)

On logout or user deactivation, all sessions for a user are deleted in a single operation:

```
1. Query GSI userId-index → get all sessionIds for userId
2. BatchWriteItem (delete) → delete all sessions in parallel (max 25 per batch)
3. For >25 sessions: chunk into batches of 25
```

At ≤200 users with one session each, a single batch is always sufficient. The pattern is correct for future scale.

---

## Pattern 7: PII Scrubbing in Logger

**Addresses**: NFR-U1-05 (Privacy), BR-SECURITY-03

The shared Logger from Unit 0 is extended with a PII scrubber applied before any log output:

```
Fields NEVER logged:
  - email, name, passwordHash, refreshToken, accessToken
  - Any field matching: /email|password|token|secret|hash/i

Fields ALWAYS safe to log:
  - userId, role, department, statusCode, correlationId, duration
```

The scrubber runs as a transform on the structured log object before serialization to JSON.

---

## Pattern 8: Input Sanitization with Zod (Defense in Depth)

**Addresses**: NFR-U1-01 (Security)

Every handler parses and validates the request body with a Zod schema before passing data to the service layer. Invalid input is rejected at the handler boundary — the service layer never receives unvalidated data.

```
Handler:
  const body = parseBody(event)           // JSON.parse with try/catch
  const input = LoginSchema.parse(body)   // Zod validation → throws ZodError on failure
  const result = await authService.authenticate(input)

ZodError → caught by withErrorHandler → returns 400 Bad Request
```
