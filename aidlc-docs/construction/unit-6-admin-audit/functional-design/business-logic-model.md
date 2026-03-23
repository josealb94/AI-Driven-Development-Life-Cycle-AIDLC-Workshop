# Unit 6: Administration & Audit — Business Logic Model

## Overview
Unit 6 provides two capabilities exclusively for Administrators:
1. **Category Management** — CRUD operations on idea categories used across the portal
2. **Audit Log Viewer** — Read-only access to the system-wide audit trail with filtering

---

## Category Management Flow

```
Admin → POST /categories
  → Validate name (unique, non-empty, max 100 chars)
  → Generate categoryId (UUID)
  → Persist to DynamoDB (Categories table)
  → Return { categoryId, category }

Admin → GET /categories
  → Scan Categories table (filter active=true for non-admin callers)
  → Return { categories[] }

Admin → PUT /categories/:categoryId
  → Validate categoryId exists
  → Validate name uniqueness (excluding self)
  → Update name/description
  → Return { category }

Admin → PUT /categories/:categoryId/deactivate
  → Validate categoryId exists and is active
  → Set active=false
  → Log audit event: CATEGORY_DEACTIVATED
  → Return { success: true }
```

### Category Lifecycle
```
active ──deactivate──► inactive
```
- Deactivated categories remain on existing ideas (historical integrity)
- Deactivated categories are hidden from new idea submission dropdowns
- Categories cannot be permanently deleted (referential integrity)

---

## Audit Log Viewer Flow

```
Admin → GET /audit?startDate=&endDate=&actionType=&actorId=&limit=&lastKey=
  → Validate date range (max 90-day window)
  → Query AuditLog table by date (partition key) with optional filters
  → Apply actorId and actionType filters (DynamoDB FilterExpression)
  → Return paginated { entries[], total, lastKey }
```

### Audit Entry Structure
Each entry contains:
- `date` — partition key (YYYY-MM-DD)
- `timestampEventId` — sort key (ISO timestamp + UUID)
- `actorId` — user who performed the action
- `actionType` — enum value (e.g., USER_CREATED, IDEA_SUBMITTED)
- `entityType` — affected entity (User, Idea, Cycle, etc.)
- `entityId` — affected entity ID
- `metadata` — additional context (JSON object)

### Supported Filters
| Filter | Type | Description |
|---|---|---|
| startDate | YYYY-MM-DD | Start of date range (inclusive) |
| endDate | YYYY-MM-DD | End of date range (inclusive) |
| actionType | AuditActionType enum | Filter by action type |
| actorId | string | Filter by actor user ID |
| limit | number (1–100, default 50) | Page size |
| lastKey | string (base64) | Pagination cursor |
