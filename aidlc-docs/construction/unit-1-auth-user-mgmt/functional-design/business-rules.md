# Business Rules — Unit 1: Authentication & User Management

---

## BR-AUTH-01: Generic Error Messages on Login Failure
All login failures (wrong password, unknown user, inactive account) MUST return the same generic message: `"Invalid credentials."` — never reveal which field is wrong or whether the account exists.

## BR-AUTH-02: Account Lockout Threshold
After **5 consecutive failed login attempts** for a username, the account is locked. The `lockedUntil` field is set to a far-future epoch (effectively permanent). Only an admin can unlock it.

## BR-AUTH-03: Lockout Tracking Scope
Failed attempts are tracked **per username only**. IP address is not tracked or used in lockout decisions.

## BR-AUTH-04: Lockout Reset on Success
A successful login resets `failedLoginAttempts = 0` and clears `lockedUntil`.

## BR-AUTH-05: Access Token Expiry
Access tokens (JWT) expire after **15 minutes**. Clients must use the refresh token to obtain a new access token.

## BR-AUTH-06: Refresh Token Expiry
Refresh tokens expire after **7 days**. After expiry, the user must log in again.

## BR-AUTH-07: Session Invalidation on Logout
Logout deletes **all active sessions** for the user from the Sessions table. All devices are logged out simultaneously.

## BR-AUTH-08: Session Invalidation on Deactivation
When an admin deactivates a user, **all active sessions** for that user are immediately deleted. The user is force-logged out.

## BR-AUTH-09: Refresh Token Storage
Refresh tokens are stored as a **hash** (SHA-256) in the Sessions table. The raw token is only returned to the client at login time and never stored in plaintext.

---

## BR-USER-01: Email Uniqueness
Each user account must have a **unique email address**. Duplicate email on create or update returns 409 Conflict.

## BR-USER-02: Password Policy
Passwords must meet all of the following:
- Minimum **8 characters**
- At least **1 uppercase letter**
- At least **1 number**
- No maximum length restriction (up to 128 chars recommended)

## BR-USER-03: Password Hashing Algorithm
All passwords are hashed using **argon2id** with OWASP-recommended parameters (memory: 64MB, iterations: 3, parallelism: 4). Plain-text passwords are never stored or logged.

## BR-USER-04: Admin Self-Modification Restriction
An admin **cannot modify their own account** (role change, deactivation, or deletion). This prevents accidental lockout of the last admin. Returns 403 Forbidden.

## BR-USER-05: Role Assignment Scope
Valid roles are: `employee`, `panel_member`, `admin`. Any other value is rejected with 400 Bad Request.

## BR-USER-06: Deactivated User Login
A user with `status = inactive` cannot log in. The login attempt returns the generic error message (BR-AUTH-01).

## BR-USER-07: Password Not Returned
The `passwordHash` field is **never included** in any API response. All User response objects must explicitly exclude it.

## BR-USER-08: Admin Password Reset
An admin can set a new password for any user (except themselves — BR-USER-04). The new password must pass the password policy (BR-USER-02). No temporary password or forced-change flow.

## BR-USER-09: Anonymization on Deletion
When a user account is hard-deleted (GDPR erasure), their content (ideas, comments, scores) is **anonymized** — `authorId` / `panelMemberId` set to `"deleted"`, display name set to `"Deleted User"`. Content is not deleted.

## BR-USER-10: Audit Log on All User Changes
Every user management action (create, update, deactivate, reactivate, delete) MUST produce an audit log entry via AuditService. The entry includes: actorId, actionType, entityId, timestamp, and a changes summary.

---

## BR-VALIDATION-01: Input Validation Rules

| Field | Rule |
|---|---|
| username (login) | Non-empty string, max 100 chars |
| password (login) | Non-empty string, max 128 chars |
| name (user) | Non-empty string, max 100 chars |
| email (user) | Valid email format (RFC 5322), max 254 chars |
| department (user) | Non-empty string, max 100 chars |
| role (user) | One of: `employee`, `panel_member`, `admin` |
| password (create/update) | Passes BR-USER-02 policy |

All inputs are trimmed of leading/trailing whitespace before validation.

---

## BR-SECURITY-01: JWT Claims Validation
On every protected request, the AuthMiddleware validates:
- Signature (HS256 with Secrets Manager key)
- `exp` claim (not expired)
- `sub` claim (non-empty userId)
- `role` claim (valid role value)

## BR-SECURITY-02: Deny by Default
If `allowedRoles` is not specified, the middleware defaults to allowing all authenticated roles. If specified, any role not in the list is rejected with 403.

## BR-SECURITY-03: No PII in Logs
The Logger MUST mask or omit: email addresses, passwords, tokens, and names from all log output. Only userId and role are permitted in structured log fields.
