# Frontend Components — Unit 1: Authentication & User Management

---

## 1. LoginPage (`src/modules/auth/LoginPage.tsx`)

### Responsibility
Full login form with validation, error display, branding, and role-based redirect on success.

### Component Hierarchy
```
LoginPage
  └─ LoginForm
       ├─ BrandingHeader (portal name + tagline)
       ├─ UsernameField (input)
       ├─ PasswordField (input, toggle visibility)
       ├─ ErrorMessage (conditional)
       └─ SubmitButton (loading state)
```

### Props
None — standalone page component.

### State
```typescript
interface LoginFormState {
  username: string;
  password: string;
  isLoading: boolean;
  errorMessage: string | null;
}
```

### User Interaction Flow
1. User enters username and password
2. Clicks "Sign In" → sets `isLoading = true`, disables button
3. Calls `POST /auth/login`
4. On success:
   - Calls `authStore.setAuth(user, accessToken)` — stores token + user in Zustand + localStorage
   - Stores `refreshToken` in localStorage (`refresh_token` key)
   - Redirects based on role:
     - `employee` → `/`
     - `panel_member` → `/dashboard`
     - `admin` → `/admin`
5. On error:
   - Sets `errorMessage` from response (or generic fallback)
   - Sets `isLoading = false`, re-enables button
   - Does NOT clear password field

### Form Validation (client-side, pre-submit)
- Username: non-empty
- Password: non-empty
- Both fields required before submit button is enabled

### API Integration
- `POST /auth/login` → `{ username, password }` → `LoginResponse`

### Accessibility Notes
- Form uses `<form>` element with `onSubmit`
- All inputs have associated `<label>` elements
- Error message uses `role="alert"` for screen reader announcement
- Submit button shows visible loading indicator (spinner + "Signing in..." text)
- Password field has show/hide toggle with `aria-label`

---

## 2. AuthModule — Token Refresh & Session Management

### `src/services/api-client.ts` (already created in Unit 0 — extended here)

The Axios interceptor handles token refresh transparently:
1. On 401 response: attempt `POST /auth/refresh` with stored `refreshToken`
2. On refresh success: update `accessToken` in localStorage + Zustand, retry original request
3. On refresh failure (expired/invalid): call `authStore.clearAuth()`, redirect to `/login`

---

## 3. AdminModule — User Management Section (`src/modules/admin/AdminPage.tsx` → UserManagementTab)

### Responsibility
Admin CRUD interface for user accounts: list, create, edit, deactivate, reactivate.

### Component Hierarchy
```
UserManagementTab
  ├─ UserListToolbar
  │    ├─ SearchInput (filter by name/email)
  │    └─ CreateUserButton → opens CreateUserModal
  ├─ UserTable
  │    ├─ UserTableRow (per user)
  │    │    ├─ Name, Email, Department, Role, Status columns
  │    │    └─ ActionMenu (Edit | Deactivate/Reactivate)
  │    └─ PaginationControls (20 per page)
  ├─ CreateUserModal
  │    ├─ NameField
  │    ├─ EmailField
  │    ├─ DepartmentField
  │    ├─ RoleSelect (Employee | Panel Member | Administrator)
  │    ├─ PasswordField
  │    ├─ ConfirmPasswordField
  │    └─ SaveButton / CancelButton
  └─ EditUserModal
       ├─ NameField (pre-filled)
       ├─ DepartmentField (pre-filled)
       ├─ RoleSelect (pre-filled)
       ├─ PasswordField (optional — leave blank to keep current)
       └─ SaveButton / CancelButton
```

### State
```typescript
interface UserManagementState {
  users: UserResponse[];
  total: number;
  page: number;           // current page (1-indexed)
  searchQuery: string;
  isLoading: boolean;
  modalState: 'closed' | 'create' | 'edit';
  selectedUser: UserResponse | null;  // for edit modal
  errorMessage: string | null;
}
```

### User Interaction Flows

**List Users**:
1. On mount: `GET /users?page=1&limit=20`
2. Renders table with Name, Email, Department, Role, Status columns
3. Search input filters client-side (re-fetches on debounce if server-side needed)
4. Pagination: prev/next buttons, shows "Page X of Y"

**Create User**:
1. Click "Create User" → opens `CreateUserModal`
2. Fill form → client-side validation (all fields required, password policy)
3. Submit → `POST /users`
4. On success: close modal, refresh user list, show success toast
5. On error: show error in modal

**Edit User**:
1. Click "Edit" in row action menu → opens `EditUserModal` pre-filled
2. Modify fields → submit → `PUT /users/:userId`
3. On success: close modal, refresh user list

**Deactivate / Reactivate**:
1. Click "Deactivate" or "Reactivate" in action menu
2. Confirmation dialog: "Are you sure you want to deactivate [name]?"
3. On confirm → `PUT /users/:userId/deactivate` or `/reactivate`
4. On success: update row status in-place

### Form Validation (client-side)
| Field | Rule |
|---|---|
| Name | Required, max 100 chars |
| Email | Required, valid email format |
| Department | Required |
| Role | Required, one of three options |
| Password (create) | Required, min 8 chars, ≥1 uppercase, ≥1 number |
| Password (edit) | Optional — if provided, same policy as create |

### API Integration
| Action | Endpoint |
|---|---|
| List users | `GET /users?page=&limit=20` |
| Get user | `GET /users/:userId` |
| Create user | `POST /users` |
| Update user | `PUT /users/:userId` |
| Deactivate | `PUT /users/:userId/deactivate` |
| Reactivate | `PUT /users/:userId/reactivate` |

### Accessibility Notes
- Table uses `<table>`, `<th scope="col">`, `<td>` with proper semantics
- Modals use `role="dialog"`, `aria-modal="true"`, `aria-labelledby`
- Focus is trapped inside open modals
- Confirmation dialogs use `role="alertdialog"`
- Action menu uses `aria-haspopup="menu"` and `aria-expanded`
- Status badges use `aria-label` (e.g., `aria-label="Status: Active"`)
