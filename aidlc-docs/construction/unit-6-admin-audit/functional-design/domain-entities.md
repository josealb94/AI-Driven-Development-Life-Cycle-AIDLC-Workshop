# Unit 6: Administration & Audit — Domain Entities

## Category Entity

```typescript
interface Category {
  categoryId: string;       // PK: "CAT#<uuid>"
  name: string;             // unique, max 100 chars
  description?: string;     // optional, max 500 chars
  active: boolean;          // true = available for use
  createdAt: string;        // ISO 8601
  updatedAt: string;        // ISO 8601
}
```

### DynamoDB Table: `ideation-categories`
| Attribute | Type | Role |
|---|---|---|
| categoryId | String | PK |
| name | String | — |
| description | String | — |
| active | Boolean | — |
| createdAt | String | — |
| updatedAt | String | — |

### Access Patterns
| Pattern | Operation |
|---|---|
| Get category by ID | GetItem by categoryId |
| List all categories | Scan (filter active=true for non-admin) |
| Check name uniqueness | Scan with FilterExpression on name |

---

## AuditLogEntry Entity (existing — read-only in this unit)

```typescript
interface AuditLogEntry {
  date: string;                    // PK: YYYY-MM-DD
  timestampEventId: string;        // SK: ISO#UUID
  actorId: string;
  actionType: AuditActionType;
  entityType: string;
  entityId: string;
  metadata: Record<string, unknown>;
}
```

### DynamoDB Table: `ideation-audit-log`
| Attribute | Type | Role |
|---|---|---|
| date | String | PK |
| timestampEventId | String | SK |
| actorId | String | filter |
| actionType | String | filter |
| entityType | String | — |
| entityId | String | — |
| metadata | Map | — |

### Access Patterns
| Pattern | Operation |
|---|---|
| Query by date range | Query PK=date for each date in range |
| Filter by actorId | FilterExpression on actorId |
| Filter by actionType | FilterExpression on actionType |
| Paginate | ExclusiveStartKey / LastEvaluatedKey |
