# Code Generation Plan — Unit 1: Authentication & User Management

## Unit Context
- **Unit**: Unit 1 — Authentication & User Management
- **Stories**: US-01 (User Login), US-02 (User Account Management)
- **Dependencies**: Unit 0 (shared infrastructure, DynamoDB tables, Lambda stubs)
- **Repositories**: ideation-portal-backend, ideation-portal-frontend

---

## Generation Steps

- [x] Step 1: Update `package.json` — add Unit 1 dependencies
  - `@node-rs/argon2`, `jsonwebtoken`, `zod`, `uuid`
  - `@types/jsonwebtoken`, `@types/uuid` (devDependencies)

- [x] Step 2: Update `template.yaml` — override Lambda memory for AuthHandler (512MB)

- [x] Step 3: Implement `src/repositories/user-repository.ts`
  - `findById`, `findByEmail`, `create`, `update`, `list`
  - `incrementFailedAttempts`, `lockAccount`, `unlockAccount`

- [x] Step 4: Implement `src/repositories/session-repository.ts`
  - `create`, `findByTokenHash`, `deleteByUserId`, `deleteById`

- [x] Step 5: Implement `src/services/audit-service.ts`
  - `logEvent(actorId, actionType, entityType, entityId, metadata)`
  - `queryAuditLog(filters)` — stub (full read endpoint in Unit 6)

- [x] Step 6: Implement `src/services/auth-service.ts`
  - `authenticate`, `refreshSession`, `invalidateSession`, `recordFailedAttempt`
  - JWT generation/verification with Secrets Manager cached secret
  - argon2id hash verification

- [x] Step 7: Implement `src/services/user-service.ts`
  - `createUser`, `updateUser`, `deactivateUser`, `reactivateUser`, `deleteUser`
  - Password hashing (argon2id) and policy validation
  - Calls AuditService on every state change

- [x] Step 8: Replace `src/middleware/auth-middleware.ts` stub with full JWT implementation
  - Load secret from Secrets Manager (cached)
  - Verify signature, expiry, role claims
  - Return `AuthContext`

- [x] Step 9: Implement `src/handlers/auth-handler.ts` (replace stub)
  - `POST /auth/login`, `POST /auth/logout`, `POST /auth/refresh`
  - Zod input schemas, `withErrorHandler` wrapper

- [x] Step 10: Implement `src/handlers/user-handler.ts` (replace stub)
  - `POST /users`, `GET /users`, `GET /users/:userId`
  - `PUT /users/:userId`, `PUT /users/:userId/deactivate`
  - `PUT /users/:userId/reactivate`, `DELETE /users/:userId`
  - Admin-only via `requireAuth(event, ['admin'])`

- [x] Step 11: Implement frontend `src/modules/auth/LoginPage.tsx` (replace stub)
  - Branding header, form with validation, role-based redirect
  - Token storage in localStorage + Zustand auth store
  - Refresh token stored separately

- [x] Step 12: Implement frontend `src/modules/admin/AdminPage.tsx` — User Management tab (replace stub)
  - UserTable with pagination (20/page), search
  - CreateUserModal, EditUserModal
  - Deactivate/Reactivate with confirmation dialog

- [x] Step 13: Create frontend `src/services/auth-service.ts`
  - `login(username, password)`, `logout()`, `refreshToken()`
  - Wraps api-client calls

- [x] Step 14: Create frontend `src/services/user-service.ts`
  - `listUsers(page)`, `createUser(data)`, `updateUser(id, data)`
  - `deactivateUser(id)`, `reactivateUser(id)`, `deleteUser(id)`

- [x] Step 15: Generate code summary
  - `aidlc-docs/construction/unit-1-auth-user-mgmt/code/auth-user-mgmt-summary.md`
