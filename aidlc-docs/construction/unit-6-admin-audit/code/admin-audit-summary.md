# Unit 6: Administration & Audit — Code Summary

## Backend Files

| File | Description |
|---|---|
| `src/types/category.ts` | Category, CreateCategoryInput, UpdateCategoryInput interfaces |
| `src/repositories/category-repository.ts` | DynamoDB CRUD for Categories table (create, getById, list, findByName, update, deactivate) |
| `src/services/category-service.ts` | Business logic: uniqueness validation, idempotent deactivation, audit logging |
| `src/handlers/category-handler.ts` | Replaces stub — routes POST/GET/PUT /categories with Zod validation + Admin auth |
| `src/repositories/audit-repository.ts` | Read-only multi-partition Query with opaque cursor pagination |
| `src/handlers/audit-handler.ts` | Replaces stub — GET /audit with date range validation (max 90 days) + Admin auth |

## Frontend Files

| File | Description |
|---|---|
| `src/services/category-service.ts` | listCategories, createCategory, updateCategory, deactivateCategory |
| `src/services/audit-service.ts` | listAuditLog with query params |
| `src/modules/admin/AdminPage.tsx` | Updated — added CategoriesTab, CategoryModal, AuditLogTab; AdminTab type extended |

## Key Design Decisions
- Category list uses DynamoDB Scan (acceptable — bounded small dataset)
- Audit log uses multi-partition Query iterating date range partitions (max 90 days)
- Pagination cursor is opaque base64-encoded DynamoDB LastEvaluatedKey
- Category deactivation is idempotent (already-inactive returns success)
- All mutation endpoints enforce Admin role via AuthMiddleware
- Audit log entries are read-only — no write operations in AuditHandler
