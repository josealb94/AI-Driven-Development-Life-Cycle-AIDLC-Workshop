# Domain Entities — Unit 3: Evaluation

---

## Entity: EvaluationCycle

**Table**: `ideation-evaluation-cycles`
**PK**: `cycleId`
**GSI**: `status-index` (PK=`status`) — list cycles by status

| Field | Type | Notes |
|---|---|---|
| cycleId | string (UUID) | PK |
| name | string | Max 200 chars |
| status | CycleStatus | `scheduled` \| `open` \| `closed` \| `archived` |
| startDate | string (ISO date) | |
| endDate | string (ISO date) | |
| ideaIds | string[] | Ideas assigned to this cycle |
| panelMemberIds | string[] | Panel members assigned |
| createdBy | string | Admin userId |
| createdAt | string (ISO 8601) | |
| updatedAt | string (ISO 8601) | |

---

## Entity: CycleAssignment

**Table**: `ideation-cycle-assignments`
**PK**: `assignmentId` (composite: `cycleId#ideaId#panelMemberId`)
**GSI**: `cycle-index` (PK=`cycleId`) — all assignments for a cycle
**GSI**: `panelMember-cycle-index` (PK=`panelMemberId`, SK=`cycleId`) — panel member's cycles

| Field | Type | Notes |
|---|---|---|
| assignmentId | string | `cycleId#ideaId#panelMemberId` |
| cycleId | string | |
| ideaId | string | |
| panelMemberId | string | |

---

## Entity: Score

**Table**: `ideation-scores`
**PK**: `scoreId` (UUID)
**GSI**: `cycle-idea-index` (PK=`cycleId`, SK=`ideaId`) — all scores for an idea in a cycle
**GSI**: `panel-member-index` (PK=`panelMemberId`, SK=`cycleId`) — panel member's submissions

| Field | Type | Notes |
|---|---|---|
| scoreId | string (UUID) | PK |
| cycleId | string | |
| ideaId | string | |
| panelMemberId | string | |
| feasibility | number | 0–100 |
| impact | number | 0–100 |
| innovation | number | 0–100 |
| justification | string | Max 2000 chars |
| visible | boolean | false until blind lifts |
| createdAt | string (ISO 8601) | |

---

## Entity: BlindLiftStatus

**Table**: `ideation-blind-lift-status`
**PK**: `cycleId`, **SK**: `ideaId` — composite key

| Field | Type | Notes |
|---|---|---|
| cycleId | string | PK |
| ideaId | string | SK |
| lifted | boolean | true when all panel members submitted |
| feasibilityAvg | number | Computed on lift |
| impactAvg | number | Computed on lift |
| innovationAvg | number | Computed on lift |
| totalScore | number | (feasibilityAvg + impactAvg + innovationAvg) / 3 |
| updatedAt | string (ISO 8601) | |

---

## Value Objects

```typescript
type CycleStatus = 'scheduled' | 'open' | 'closed' | 'archived';

interface AggregatedScore {
  feasibilityAvg: number;
  impactAvg: number;
  innovationAvg: number;
  totalScore: number;
}
```

---

## DynamoDB Access Patterns

| Operation | Pattern | Index |
|---|---|---|
| Get cycle | GetItem by cycleId | PK |
| List cycles | Query status-index | GSI |
| Get all assignments for cycle | Query cycle-index | GSI |
| Check panel member assigned | GetItem assignmentId = cycleId#ideaId#panelMemberId | PK |
| Get score by panel member+idea+cycle | Query cycle-idea-index + filter panelMemberId | GSI |
| Get all scores for idea in cycle | Query cycle-idea-index | GSI |
| Get blind lift status | GetItem cycleId + ideaId | PK+SK |
| Count submitted scores for idea | Query cycle-idea-index + count | GSI |
