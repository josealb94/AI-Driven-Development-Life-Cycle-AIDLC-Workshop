# Logical Components — Unit 3: Evaluation

---

## Backend Components

### EvaluationCycleHandler (`src/handlers/cycle-handler.ts`)
- **Layer**: Handler (HTTP boundary)
- **Responsibilities**: Parse requests, validate with Zod, call EvaluationCycleService, format responses
- **Routes**: POST /cycles, GET /cycles, GET /cycles/:id, PUT /cycles/:id/open|close|archive, GET /cycles/:id/progress
- **Auth**: requireAuth(['admin']) for all write operations; requireAuth(['admin','panel_member']) for reads
- **Dependencies**: EvaluationCycleService, requireAuth middleware

### ScoreHandler (`src/handlers/score-handler.ts`)
- **Layer**: Handler (HTTP boundary)
- **Responsibilities**: Parse score requests, validate with Zod, call ScoringService, apply blind-aware response filtering
- **Routes**: POST /cycles/:id/ideas/:ideaId/scores, GET /cycles/:id/ideas/:ideaId/scores, PUT .../scores/:scoreId/unlock
- **Auth**: requireAuth(['panel_member']) for submit; requireAuth(['panel_member','admin']) for get; requireAuth(['admin']) for unlock
- **Dependencies**: ScoringService, requireAuth middleware

### EvaluationCycleService (`src/services/evaluation-cycle-service.ts`)
- **Layer**: Service (business logic)
- **Responsibilities**: Cycle lifecycle management, assignment creation, progress aggregation
- **Dependencies**: EvaluationCycleRepository, CycleAssignmentRepository, IdeaRepository (status update), AuditService

### ScoringService (`src/services/scoring-service.ts`)
- **Layer**: Service (business logic)
- **Responsibilities**: Score submission, blind lift check (atomic transaction), score retrieval with blind enforcement, aggregation calculation, admin unlock
- **Dependencies**: ScoreRepository, BlindLiftRepository, CycleAssignmentRepository, AuditService

### EvaluationCycleRepository (`src/repositories/evaluation-cycle-repository.ts`)
- **Layer**: Repository (DynamoDB access)
- **Table**: `ideation-evaluation-cycles`
- **Operations**: create, getById, listByStatus, updateStatus

### CycleAssignmentRepository (`src/repositories/cycle-assignment-repository.ts`)
- **Layer**: Repository (DynamoDB access)
- **Table**: `ideation-cycle-assignments`
- **Operations**: createBatch, getByCycle, getByPanelMember, checkAssigned

### ScoreRepository (`src/repositories/score-repository.ts`)
- **Layer**: Repository (DynamoDB access)
- **Table**: `ideation-scores`
- **Operations**: create (conditional), getByCycleIdea, getByPanelMember, updateVisibilityBatch, resetSubmission

### BlindLiftRepository (`src/repositories/blind-lift-repository.ts`)
- **Layer**: Repository (DynamoDB access)
- **Table**: `ideation-blind-lift-status`
- **Operations**: get, setLifted (transact with score visibility), resetLifted

---

## Frontend Components

### EvaluationPage (`src/modules/evaluation/EvaluationPage.tsx`)
- **Role**: Panel Member scoring interface
- **Dependencies**: cycle-service.ts, score-service.ts, idea-service.ts (for idea details)

### AdminPage — EvaluationCyclesTab (in `src/modules/admin/AdminPage.tsx`)
- **Role**: Admin cycle management
- **Dependencies**: cycle-service.ts, idea-service.ts (for idea selector), user-service.ts (for panel member selector)

### cycle-service.ts (`src/services/cycle-service.ts`)
- **Role**: Frontend API client for /cycles endpoints
- **Methods**: listCycles, getCycle, createCycle, openCycle, closeCycle, archiveCycle, getCycleProgress

### score-service.ts (`src/services/score-service.ts`)
- **Role**: Frontend API client for /scores endpoints
- **Methods**: submitScore, getScores, unlockScore

---

## Infrastructure Dependencies

| Component | AWS Service | Table / Resource |
|---|---|---|
| EvaluationCycleRepository | DynamoDB | ideation-evaluation-cycles |
| CycleAssignmentRepository | DynamoDB | ideation-cycle-assignments |
| ScoreRepository | DynamoDB | ideation-scores |
| BlindLiftRepository | DynamoDB | ideation-blind-lift-status |
| AuditService | DynamoDB | ideation-audit-log |
| CycleHandler | API Gateway | /cycles/* |
| ScoreHandler | API Gateway | /cycles/*/ideas/*/scores/* |

All tables and API Gateway routes are defined in `template.yaml` (Unit 0).
