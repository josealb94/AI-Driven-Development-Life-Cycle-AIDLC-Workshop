# Tech Stack Decisions — Unit 3: Evaluation

---

## Inherited from Unit 0 / Unit 1 / Unit 2

All infrastructure, runtime, and framework decisions carry forward:
- **Runtime**: Node.js 20.x on AWS Lambda
- **Language**: TypeScript (strict mode)
- **Validation**: Zod (already installed)
- **Auth Middleware**: `requireAuth()` from `src/middleware/auth-middleware.ts`
- **Audit Logging**: `AuditService.logEvent()` from `src/services/audit-service.ts`
- **DynamoDB Client**: `@aws-sdk/client-dynamodb` + `@aws-sdk/lib-dynamodb` (DocumentClient)
- **HTTP Framework**: AWS Lambda Proxy Integration (no Express)
- **IaC**: AWS SAM (`template.yaml`)

---

## Unit 3 Specific Decisions

### DynamoDB Transactions for Blind Lift
- **Decision**: Use `TransactWriteItems` when triggering blind lift
- **Rationale**: Blind lift involves updating BlindLiftStatus + all Score records atomically. A partial update would expose scores prematurely or leave inconsistent state.
- **Constraint**: DynamoDB transactions limited to 100 items — within cycle size limits (max 20 panel members per idea).

### No Additional npm Packages Required
- All required packages (Zod, DynamoDB SDK, UUID) are already installed from Units 0–2
- No new Lambda layers needed

### Lambda Memory Configuration
- `CycleHandler`: 256 MB (cycle creation involves batch writes)
- `ScoreHandler`: 256 MB (blind lift transaction can involve up to 20 score updates)
- Both handlers inherit the 30-second timeout from Unit 0 template

### DynamoDB Table Names (Environment Variables)
| Variable | Table |
|---|---|
| `EVALUATION_CYCLES_TABLE` | `ideation-evaluation-cycles` |
| `CYCLE_ASSIGNMENTS_TABLE` | `ideation-cycle-assignments` |
| `SCORES_TABLE` | `ideation-scores` |
| `BLIND_LIFT_TABLE` | `ideation-blind-lift-status` |

These are already declared in `template.yaml` from Unit 0 infrastructure.
