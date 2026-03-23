# Unit 6: Administration & Audit — Tech Stack Decisions

## No New Packages Required
All dependencies are already present from prior units:
- `@aws-sdk/lib-dynamodb` — DynamoDB operations (GetItem, PutItem, UpdateItem, Scan, Query)
- `zod` — input validation for category name/description and audit filter params
- `jsonwebtoken` — JWT auth (via existing AuthMiddleware)
- `react` / `axios` — frontend (existing)

## DynamoDB Access Patterns
- **Categories table**: Scan-based (small bounded dataset, no GSI needed)
- **Audit log table**: Query by date PK + FilterExpression (existing table, existing access pattern)

## Pagination Strategy
- Audit log: DynamoDB native pagination via `ExclusiveStartKey` / `LastEvaluatedKey`
- Cursor encoded as `Buffer.from(JSON.stringify(lastEvaluatedKey)).toString('base64')`
- Decoded on next request before passing to DynamoDB

## Lambda Configuration
- `CategoryHandler`: 256 MB, 10s timeout (Scan is fast on small table)
- `AuditHandler`: 512 MB, 15s timeout (multi-partition query may span up to 90 days)
