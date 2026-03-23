# Code Summary — Unit 1: Authentication & User Management

## Files Created / Modified

### Backend (`ideation-portal-backend/`)

| File | Status | Description |
|---|---|---|
| `package.json` | Modified | Added `@node-rs/argon2`, `zod` |
| `template.yaml` | Modified | AuthHandler memory → 512MB; added DELETE /users/:userId route |
| `src/types/user.ts` | Modified | Added `refreshTokenHash` to Session interface |
| `src/types/audit.ts` | Modified | Added `user.updated`, `user.deleted` action types |
| `src/repositories/user-repository.ts` | Created | Full DynamoDB access: findById, findByEmail, create, update, list, lockout ops |
| `src/repositories/session-repository.ts` | Created | Session CRUD + bulk delete by userId via GSI |
| `src/services/audit-service.ts` | Created | Append-only audit log writer using AuditLogEntry composite key |
| `src/services/auth-service.ts` | Created | Login (argon2id verify, lockout, JWT issue), refresh, logout, verifyToken |
| `src/services/user-service.ts` | Created | Full user lifecycle: create, update, deactivate, reactivate, delete + argon2id hashing |
| `src/middleware/auth-middleware.ts` | Replaced | Full JWT validation via authService.verifyToken; deny-by-default role check |
| `src/handlers/auth-handler.ts` | Replaced | POST /auth/login, /auth/refresh, /auth/logout with Zod validation |
| `src/handlers/user-handler.ts` | Replaced | Full admin CRUD: list, get, create, update, deactivate, reactivate, delete |

### Frontend (`ideation-portal-frontend/`)

| File | Status | Description |
|---|---|---|
| `src/services/auth-service.ts` | Created | login(), logout(), refresh() — wraps api-client |
| `src/services/user-service.ts` | Created | listUsers, createUser, updateUser, deactivate, reactivate, deleteUser |
| `src/modules/auth/LoginPage.tsx` | Replaced | Full login form: branding, validation, show/hide password, role-based redirect, error display |
| `src/modules/admin/AdminPage.tsx` | Replaced | User management: paginated table, CreateUserModal, EditUserModal, deactivate/reactivate confirmation |

## Key Implementation Notes

- **argon2id** via `@node-rs/argon2` (native bindings) — 512MB Lambda memory for AuthHandler
- **JWT secret** cached in Lambda module scope (loaded once from Secrets Manager per cold start)
- **Refresh tokens** stored as SHA-256 hash in Sessions table — raw token never persisted
- **Bulk session invalidation** on logout and deactivation via GSI `userId-index` + BatchDelete
- **Atomic lockout counter** using DynamoDB `ADD` expression — no race condition
- **Zod schemas** validate all request bodies at handler boundary before reaching service layer
- **passwordHash** never returned in any API response (`toPublic()` strips sensitive fields)
- **Self-modification guard** — admins cannot modify/deactivate/delete their own account
- **AuditService** called on every state-changing user operation
