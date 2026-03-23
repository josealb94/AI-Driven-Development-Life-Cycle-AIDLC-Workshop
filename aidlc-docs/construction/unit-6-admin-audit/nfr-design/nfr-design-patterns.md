# Unit 6: Administration & Audit — NFR Design Patterns

## Pattern 1: Deny-by-Default Admin Authorization
All category mutation and audit log endpoints verify `role === 'admin'` via AuthMiddleware before any business logic executes. Non-admin requests receive `403 Forbidden` immediately.

## Pattern 2: Opaque Pagination Cursor
DynamoDB `LastEvaluatedKey` is base64-encoded before returning to the client. On subsequent requests, the cursor is base64-decoded and passed as `ExclusiveStartKey`. This prevents clients from constructing or manipulating DynamoDB key structures.

```typescript
// Encode
const cursor = Buffer.from(JSON.stringify(lastEvaluatedKey)).toString('base64');
// Decode
const exclusiveStartKey = JSON.parse(Buffer.from(cursor, 'base64').toString('utf-8'));
```

## Pattern 3: Multi-Partition Audit Query
Audit log is partitioned by date (YYYY-MM-DD). Queries spanning a date range iterate over each date partition sequentially, collecting results up to the requested page size. This bounds query cost and prevents full-table scans.

```typescript
// Iterate dates in range, query each partition, stop when limit reached
for (const date of dateRange) {
  const result = await queryPartition(date, filters, remaining);
  entries.push(...result.items);
  remaining -= result.items.length;
  if (remaining <= 0) { lastKey = result.lastKey; break; }
}
```

## Pattern 4: Idempotent Category Deactivation
Deactivating an already-inactive category returns `{ success: true }` without error. The handler checks current state and short-circuits if already inactive, ensuring safe retry behavior.

## Pattern 5: Server-Side Name Uniqueness Check
Category name uniqueness is enforced server-side via a Scan with FilterExpression on `name` (case-insensitive via `lower_case` normalization stored alongside). Client-side validation is UX-only and not trusted.

## Pattern 6: Zod Input Validation
All inputs validated with Zod schemas before any DynamoDB operation:
- `CreateCategorySchema`: `{ name: z.string().min(1).max(100), description: z.string().max(500).optional() }`
- `AuditQuerySchema`: `{ startDate, endDate, actionType?, actorId?, limit?, lastKey? }`
