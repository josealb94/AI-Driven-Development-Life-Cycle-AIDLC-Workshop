# NFR Requirements — Unit 1: Authentication & User Management

---

## NFR-U1-01: Security

### Authentication Security
- Passwords hashed with **argon2id** (memory: 64MB, iterations: 3, parallelism: 4) — OWASP recommended
- JWT signed with **HS256** using a 256-bit secret stored in AWS Secrets Manager (`ideation-portal/jwt-secret`)
- JWT secret loaded once per Lambda cold start and cached in module scope (never re-fetched per request)
- Refresh tokens stored as **SHA-256 hash** in DynamoDB — raw token never persisted
- All auth endpoints enforce **HTTPS only** (CloudFront + API Gateway TLS termination)

### Brute-Force Protection
- Account lockout after **5 consecutive failed attempts** (per username)
- Lockout is permanent until admin manually unlocks — no time-based auto-unlock
- Generic error messages on all login failures (no enumeration of users or accounts)

### Session Security
- Access token TTL: **15 minutes**
- Refresh token TTL: **7 days** (DynamoDB TTL auto-expires)
- Logout invalidates **all sessions** for the user (all devices)
- Deactivation immediately invalidates all sessions

### HTTP Security Headers
Applied by CloudFront and API Gateway on all responses:
- `Strict-Transport-Security: max-age=31536000; includeSubDomains`
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Content-Security-Policy` on frontend (managed by CloudFront)

---

## NFR-U1-02: Performance

### Login Latency
- argon2id hashing is intentionally CPU-intensive (~200–400ms on Lambda 512MB)
- **Target P95 login latency**: ≤ 1500ms (including argon2id + DynamoDB reads)
- Lambda memory for AuthHandler: **512MB** (balances argon2id speed vs. cost)
- Cold start mitigation: Lambda provisioned concurrency NOT required at this scale (≤200 users)

### Token Validation Latency
- JWT validation is in-memory (no DynamoDB read) — **target: ≤ 5ms**
- Secrets Manager secret cached in Lambda module scope — no per-request latency

### User Management Latency
- User list (≤200 users): DynamoDB scan acceptable — **target P95: ≤ 300ms**
- Single user CRUD: DynamoDB GetItem/PutItem — **target P95: ≤ 100ms**

---

## NFR-U1-03: Scalability

### Expected Load
- Max concurrent users: **200** (small organization)
- Peak auth load: estimated **20 concurrent logins** (10% of users simultaneously)
- Lambda auto-scales to handle burst — no pre-warming needed at this scale

### DynamoDB Capacity
- Users table: **PAY_PER_REQUEST** (on-demand) — consistent with Unit 0 template
- Sessions table: **PAY_PER_REQUEST** — session writes spike on login bursts
- TTL-based session cleanup: automatic, no application-level cleanup needed

---

## NFR-U1-04: Availability

### Sessions Table Availability
- Sessions table is on the **critical path** for all authenticated requests (token refresh)
- DynamoDB SLA: **99.999% availability** — meets the portal's 99.5% uptime target
- No additional caching layer needed at this scale

### Auth Lambda Availability
- Lambda SLA: **99.95%** — sufficient for internal tooling
- API Gateway SLA: **99.95%**
- No multi-region failover required

---

## NFR-U1-05: Data Privacy (PRIVACY extension)

### PII in Auth Unit
- PII fields in Users table: `name`, `email`
- `passwordHash` is sensitive but not PII — never returned in API responses
- **Logging**: userId and role only in structured logs — name and email MUST NOT appear in logs
- **Session records**: contain only `userId` and `refreshTokenHash` — no PII

### Data Retention
- Sessions: auto-deleted by DynamoDB TTL after 7 days
- User records: retained until admin explicitly deletes (GDPR erasure endpoint)
- On deletion: user record hard-deleted, content anonymized (see BR-USER-09)

### Right to Erasure
- `DELETE /users/:userId` endpoint implements GDPR right to erasure
- Anonymizes ideas, comments, scores — does not cascade-delete content

---

## NFR-U1-06: Reliability & Error Handling

- All Lambda handlers wrapped with `withErrorHandler` — no unhandled exceptions reach API Gateway
- `AppError` with appropriate HTTP status codes for all known error conditions
- Unknown errors return 500 with generic message (no stack traces)
- DynamoDB client configured with **3 retries** with exponential backoff (configured in Unit 0 shared client)
- Structured logs with correlation ID on every request for CloudWatch tracing

---

## NFR-U1-07: Maintainability

- Full TypeScript strict mode — no `any` types in auth/user code
- argon2 library: `@node-rs/argon2` (native bindings, faster than pure-JS alternatives)
- jsonwebtoken library: `jsonwebtoken` with `@types/jsonwebtoken`
- All business rules documented in `business-rules.md` and enforced in service layer
- Unit tests required for: password hashing, JWT generation/validation, lockout logic, session management
