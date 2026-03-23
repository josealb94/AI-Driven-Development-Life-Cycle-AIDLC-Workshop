# Unit 6: Administration & Audit — Logical Components

## Backend Components

### CategoryRepository
- `createCategory(input)` → PutItem to Categories table
- `getCategoryById(categoryId)` → GetItem
- `listCategories(includeInactive?)` → Scan with optional active filter
- `findByName(name)` → Scan with FilterExpression (case-insensitive)
- `updateCategory(categoryId, updates)` → UpdateItem
- `deactivateCategory(categoryId)` → UpdateItem set active=false

### CategoryService
- `createCategory(input)` → validate uniqueness → call repository → return category
- `listCategories(isAdmin)` → call repository (includeInactive=isAdmin)
- `updateCategory(categoryId, input)` → validate exists + uniqueness → call repository
- `deactivateCategory(categoryId)` → idempotent deactivation → audit log

### CategoryHandler (replaces stub)
Routes:
- `POST /categories` → Admin only → categoryService.createCategory
- `GET /categories` → Authenticated → categoryService.listCategories
- `PUT /categories/:categoryId` → Admin only → categoryService.updateCategory
- `PUT /categories/:categoryId/deactivate` → Admin only → categoryService.deactivateCategory

### AuditRepository (new — read-only query layer)
- `queryAuditLog(params)` → multi-partition Query with filters + opaque cursor pagination

### AuditHandler (replaces stub)
Routes:
- `GET /audit` → Admin only → auditRepository.queryAuditLog

---

## Frontend Components

### category-service.ts
- `listCategories()` → GET /categories
- `createCategory(input)` → POST /categories
- `updateCategory(id, input)` → PUT /categories/:id
- `deactivateCategory(id)` → PUT /categories/:id/deactivate

### audit-service.ts (frontend)
- `listAuditLog(filters)` → GET /audit with query params

### AdminPage.tsx (updated)
- New tabs: `categories` and `audit`
- `CategoriesTab` component
- `CategoryModal` component
- `AuditLogTab` component

---

## Infrastructure Dependencies
- DynamoDB: `ideation-categories` table (new), `ideation-audit-log` table (existing)
- Lambda: `CategoryHandler`, `AuditHandler` (both already stubbed in template.yaml)
- API Gateway: routes already defined in template.yaml
