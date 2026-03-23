# Domain Entities — Unit 4: Dashboards & Analytics

Unit 4 is read-only — it does not create new DynamoDB tables. It reads from existing tables created in Units 2 and 3.

---

## Data Sources (Read-Only)

| Table | Source Unit | Used For |
|---|---|---|
| `ideation-evaluation-cycles` | Unit 3 | Cycle metadata, ideaIds, panelMemberIds |
| `ideation-blind-lift-status` | Unit 3 | Aggregated scores (feasibilityAvg, impactAvg, innovationAvg, totalScore) |
| `ideation-ideas` | Unit 2 | Idea metadata (title, department, categoryId, authorId) |

---

## Response Shapes (Value Objects)

```typescript
interface RankedIdea {
  rank: number;
  ideaId: string;
  title: string;
  department: string;
  categoryId: string;
  authorId: string;
  feasibilityAvg: number;
  impactAvg: number;
  innovationAvg: number;
  totalScore: number;
  panelMemberCount: number;
}

interface LeaderboardResponse {
  cycleId: string;
  cycleName: string;
  rankedIdeas: RankedIdea[];
}

interface CriteriaComparison {
  cycleId: string;
  cycleName: string;
  avgFeasibility: number;
  avgImpact: number;
  avgInnovation: number;
  avgTotal: number;
  ideaCount: number;
}

interface DepartmentBreakdown {
  department: string;
  ideaCount: number;
  avgTotalScore: number;
  avgFeasibility: number;
  avgImpact: number;
  avgInnovation: number;
}

interface AnalyticsResponse {
  topIdeas: RankedIdea[];           // top 5 by totalScore
  criteriaComparison: CriteriaComparison[];
  departmentBreakdown: DepartmentBreakdown[];
}
```

---

## DynamoDB Access Patterns

| Operation | Table | Pattern |
|---|---|---|
| Get cycle | ideation-evaluation-cycles | GetItem by cycleId |
| List all cycles | ideation-evaluation-cycles | Query status-index (all statuses) |
| Get blind lift for idea | ideation-blind-lift-status | GetItem by cycleId + ideaId |
| Get all lifted scores for cycle | ideation-blind-lift-status | Query by cycleId (scan + filter lifted=true) |
| Get idea metadata | ideation-ideas | GetItem by ideaId |
