# Domain Entities — Unit 5: Recognition

---

## Entity: Award

**Table**: `ideation-awards`
**PK**: `cycleId` (HASH), **SK**: `awardId` (RANGE)
**GSI**: `recipient-index` (PK=`recipientId`) — all awards for a user
**GSI**: `awardedAt-index` (PK=`cycleId`, SK=`awardedAt`) — awards by cycle ordered by time

| Field | Type | Notes |
|---|---|---|
| cycleId | string | PK |
| awardId | string (UUID) | SK |
| ideaId | string | |
| rank | number | 1, 2, or 3 |
| recipientId | string | userId of author or co-author |
| recipientName | string | Denormalized for display |
| ideaTitle | string | Denormalized for display |
| cycleName | string | Denormalized for display |
| awardedAt | string (ISO 8601) | |
| awardedBy | string | Admin userId |

---

## DynamoDB Access Patterns

| Operation | Pattern | Index |
|---|---|---|
| Get all awards for cycle | Query by cycleId | PK |
| Get all awards for user | Query recipient-index | GSI |
| Get all awards (wall) | Scan + sort by awardedAt | Table scan |
| Check cycle already awarded | Query by cycleId, count > 0 | PK |

---

## Data Sources (Read-Only from Prior Units)

| Table | Used For |
|---|---|
| `ideation-evaluation-cycles` | Cycle name, ideaIds, status |
| `ideation-blind-lift-status` | totalScore for ranking |
| `ideation-ideas` | authorId, coAuthorIds, title |
| `ideation-users` | recipientName lookup |
