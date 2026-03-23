# Tech Stack Decisions — Unit 1: Authentication & User Management

---

## Decisions Inherited from Unit 0 (No Change)

| Concern | Decision | Rationale |
|---|---|---|
| Runtime | Node.js 20.x (Lambda) | Established in Unit 0 |
| Language | TypeScript (strict) | Established in Unit 0 |
| Database | DynamoDB (PAY_PER_REQUEST) | Established in Unit 0 |
| IaC | AWS SAM | Established in Unit 0 |
| Secrets | AWS Secrets Manager | Established in Unit 0 |
| Logging | Structured JSON → CloudWatch | Established in Unit 0 |
| API | REST via API Gateway | Established in Unit 0 |

---

## Unit 1 Specific Decisions

### Password Hashing: `@node-rs/argon2`

| Option | Decision |
|---|---|
| Library | `@node-rs/argon2` |
| Algorithm | argon2id |
| Memory | 65536 KB (64MB) |
| Iterations | 3 |
| Parallelism | 4 |
| Hash length | 32 bytes |

**Rationale**: `@node-rs/argon2` uses native Rust bindings compiled for Lambda's Amazon Linux 2 environment — significantly faster than pure-JS `argon2` package. argon2id is the OWASP-recommended variant (combines argon2i and argon2d protections). Parameters meet OWASP minimum recommendations.

**Lambda Memory**: AuthHandler set to **512MB** to ensure argon2id completes within acceptable latency (≤400ms for hashing step).

---

### JWT: `jsonwebtoken`

| Concern | Decision |
|---|---|
| Library | `jsonwebtoken` v9 |
| Algorithm | HS256 |
| Secret source | AWS Secrets Manager |
| Access token TTL | 15 minutes (`exp` claim) |
| Refresh token | Opaque UUID v4 (not JWT) |

**Rationale**: `jsonwebtoken` is the de-facto standard for Node.js JWT. HS256 is sufficient for a single-service backend (no need for RS256 asymmetric keys). Refresh tokens are opaque UUIDs (not JWTs) to enable server-side revocation via DynamoDB.

---

### Refresh Token Storage: SHA-256 Hash in DynamoDB

| Concern | Decision |
|---|---|
| Storage | SHA-256 hash of raw token |
| Lookup | Scan by `refreshTokenHash` (Sessions table is small) |
| Expiry | DynamoDB TTL (`expiresAt` epoch seconds) |

**Rationale**: Storing the hash (not the raw token) means a DynamoDB breach does not expose valid refresh tokens. The Sessions table will have at most ~200 active records (one per active user) — a scan is acceptable.

---

### UUID Generation: `crypto.randomUUID()`

Node.js 20 built-in `crypto.randomUUID()` — no external dependency needed for UUID v4 generation.

---

### Input Validation: `zod`

| Concern | Decision |
|---|---|
| Library | `zod` v3 |
| Usage | Schema validation for all request bodies in handlers |

**Rationale**: `zod` provides TypeScript-first schema validation with excellent type inference. Replaces manual validation boilerplate. Already a common choice in the TypeScript ecosystem.

---

## Lambda Configuration (Unit 1 Handlers)

| Handler | Memory | Timeout | Notes |
|---|---|---|---|
| AuthHandler | 512MB | 10s | argon2id requires higher memory |
| UserHandler | 256MB | 10s | Standard CRUD operations |

These override the default values in `template.yaml` for these specific functions.

---

## New Dependencies to Add to `package.json`

```json
{
  "dependencies": {
    "@node-rs/argon2": "^1.7.0",
    "jsonwebtoken": "^9.0.2",
    "zod": "^3.22.4",
    "uuid": "^9.0.0"
  },
  "devDependencies": {
    "@types/jsonwebtoken": "^9.0.5",
    "@types/uuid": "^9.0.7"
  }
}
```
