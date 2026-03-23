# Unit 6: Administration & Audit — Business Rules

## Category Management Rules

| ID | Rule |
|---|---|
| CAT-01 | Category name must be non-empty and max 100 characters |
| CAT-02 | Category name must be unique (case-insensitive) across active categories |
| CAT-03 | Only Administrators may create, update, or deactivate categories |
| CAT-04 | All authenticated users may list categories (active only for non-admins) |
| CAT-05 | Deactivated categories cannot be reactivated via API (admin must contact support) |
| CAT-06 | Categories with existing ideas cannot be permanently deleted |
| CAT-07 | Deactivated categories must not appear in idea submission dropdowns |
| CAT-08 | Category description is optional, max 500 characters |

## Audit Log Rules

| ID | Rule |
|---|---|
| AUD-01 | Only Administrators may access the audit log |
| AUD-02 | Audit log is read-only — no entries may be modified or deleted via API |
| AUD-03 | Date range filter is required; maximum window is 90 days |
| AUD-04 | Default page size is 50 entries; maximum is 100 |
| AUD-05 | Pagination uses opaque cursor (base64-encoded DynamoDB LastEvaluatedKey) |
| AUD-06 | actorId filter must match an existing userId (validated before query) |
| AUD-07 | actionType filter must be a valid AuditActionType enum value |
| AUD-08 | Audit entries are immutable once written |
