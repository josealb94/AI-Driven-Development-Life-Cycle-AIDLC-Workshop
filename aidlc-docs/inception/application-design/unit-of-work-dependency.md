# Unit of Work Dependencies — Ideation Portal

## Dependency Matrix

| Unit | Depends On | Reason |
|---|---|---|
| Unit 0: Infrastructure | — | Foundation; no dependencies |
| Unit 1: Auth & User Mgmt | Unit 0 | Needs DynamoDB tables, API Gateway, Lambda scaffolding |
| Unit 2: Idea Submission | Unit 0, Unit 1 | Needs auth middleware; ideas linked to users |
| Unit 3: Evaluation | Unit 0, Unit 1, Unit 2 | Cycles reference ideas; scoring requires auth |
| Unit 4: Dashboards & Analytics | Unit 0, Unit 1, Unit 3 | Dashboard reads scores from Unit 3 |
| Unit 5: Recognition | Unit 0, Unit 1, Unit 3 | Awards derived from closed cycle scores |
| Unit 6: Administration & Audit | Unit 0, Unit 1 | Categories used by Unit 2+; audit log written by all units |

## Critical Path

```
Unit 0 → Unit 1 → Unit 2 → Unit 3 → Unit 4
                                  → Unit 5
         Unit 1 → Unit 6
```

Unit 3 (Evaluation) is the critical dependency for both Unit 4 and Unit 5. Units 4, 5, and 6 can be developed in any order once their respective dependencies are met.

## Shared Components (Cross-Unit)

| Component | Produced In | Consumed By |
|---|---|---|
| AuthMiddleware | Unit 1 | Units 2, 3, 4, 5, 6 |
| DynamoDBClient | Unit 1 | Units 2, 3, 4, 5, 6 |
| Logger | Unit 1 | Units 2, 3, 4, 5, 6 |
| S3Client | Unit 2 | Unit 5 (certificate storage) |
| AuditService (write) | Unit 1 | Units 2, 3, 5, 6 |
| AuditService (read endpoint) | Unit 6 | — |
| Categories table | Unit 6 | Unit 2 (idea submission form) |

> Note: Categories (Unit 6) are needed by Unit 2's submission form. To unblock Unit 2, seed the Categories table with default values during Unit 0 infrastructure setup, and implement the full CategoryHandler in Unit 6.
