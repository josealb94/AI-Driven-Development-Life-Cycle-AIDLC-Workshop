# Functional Design Plan — Unit 1: Authentication & User Management

## Unit Context
- **Unit**: Unit 1 — Authentication & User Management
- **Stories**: US-01 (User Login), US-02 (User Account Management)
- **Backend**: AuthHandler, UserHandler, AuthService, UserService, AuditService, AuthMiddleware
- **Frontend**: AuthModule (LoginPage), AdminModule — User Management section
- **DynamoDB Tables**: Users, Sessions

---

## Generation Steps

- [x] Step 1: Generate `business-logic-model.md` — auth flows, session lifecycle, user lifecycle
- [x] Step 2: Generate `business-rules.md` — validation rules, lockout policy, password policy, role constraints
- [x] Step 3: Generate `domain-entities.md` — User, Session entity schemas with all fields
- [x] Step 4: Generate `frontend-components.md` — LoginPage, UserManagement section component hierarchy, props, state, forms

---

## Clarifying Questions

Please fill in the `[Answer]:` tags below before proceeding.

---

### Business Logic — Authentication

**Q1**: What is the configurable idle session timeout? Is there a default value, and can it be configured per-role or only globally?

[Answer]: 30 minutes idle timeout, global (same for all roles). Access token: 15 min. Refresh token: 7 days.

---

**Q2**: When an account is locked after 5 failed attempts, how is it unlocked? Only by admin manually, or also automatically after a cooldown period?

[Answer]: Admin only. No automatic unlock.

---

**Q3**: For the JWT, what claims should be included in the token payload? At minimum we need `userId`, `role`, `department` — are there any additional claims needed (e.g., `name`, `email`, `sessionId`)?

[Answer]: userId, role, department, name. No email in token.

---

**Q4**: Should the refresh token be stored in DynamoDB (Sessions table) for server-side revocation on logout, or is it stateless (only validated by signature + expiry)?

[Answer]: Store in DynamoDB Sessions table. Logout must invalidate the session server-side.

---

**Q5**: On login, should the system return the full user profile (name, department, role) alongside the token, or just the token?

[Answer]: Return token + full user profile (userId, name, role, department, status).

---

### Business Logic — User Management

**Q6**: When an admin creates a new user, how is the initial password set? Options:
- A) Admin sets a temporary password that the user must change on first login
- B) System generates a random password and emails it to the user
- C) Admin sets the password directly (no forced change)

[Answer]: C — Admin sets the password directly. No email system, no forced change.

---

**Q7**: Can an admin change their own role or deactivate their own account? Or is self-modification restricted?

[Answer]: No. Admins cannot modify their own account (role change or deactivation).

---

**Q8**: When a user is deactivated, should their active sessions be immediately invalidated (force logout), or do existing sessions remain valid until they expire naturally?

[Answer]: Immediate invalidation. Deactivated users must be logged out instantly.

---

**Q9**: Is there a minimum password length or complexity requirement (e.g., uppercase, number, special character)?

[Answer]: Minimum 8 characters, at least 1 uppercase, 1 number. No special character requirement.

---

**Q10**: Can an admin change another user's password directly, or only reset it (e.g., set a new temporary password)?

[Answer]: Admin can set a new password directly for any user (no temporary password flow).

---

### Frontend — Login Page

**Q11**: After a successful login, where should the user be redirected based on role?
- Employee → Idea Feed (`/`)
- Panel Member → Dashboard (`/dashboard`)
- Admin → Admin Panel (`/admin`)

Or should all roles go to the same landing page?

[Answer]: Role-based redirect as described above. Employee → `/`, Panel Member → `/dashboard`, Admin → `/admin`.

---

**Q12**: Should the login page show any branding (logo, portal name, tagline), or is it a minimal form only?

[Answer]: Show portal name "Ideation Portal" and a tagline "Share your ideas. Shape the future." No logo needed for now.

---

### Frontend — User Management (Admin)

**Q13**: In the user list (admin view), what columns should be displayed by default? Suggested: Name, Email, Department, Role, Status (Active/Inactive), Created Date. Any additions or removals?

[Answer]: Name, Email, Department, Role, Status. No Created Date column needed.

---

**Q14**: Should the user management UI support inline editing (edit directly in the table row) or a separate edit form/modal?

[Answer]: Separate modal for create and edit. Not inline.

---

**Q15**: Should the admin user list support pagination, or is a full list acceptable given the small scale (~200 users)?

[Answer]: Simple pagination, 20 users per page.

---

### Security & Privacy (SECURITY + PRIVACY extensions)

**Q16**: For password hashing, should we use bcrypt or argon2? Both are acceptable — argon2id is the current OWASP recommendation.

[Answer]: argon2id.

---

**Q17**: Should failed login attempts be tracked per username (regardless of IP) or per username+IP combination?

[Answer]: Per username only. IP tracking is not needed.

---

**Q18**: The PRIVACY extension requires a data deletion capability. For the auth/user unit specifically: when a user account is deleted (not just deactivated), should their ideas, comments, and scores be anonymized or hard-deleted?

[Answer]: Anonymize — replace name/email with "Deleted User" but keep the content. Hard delete only the user record and sessions.

