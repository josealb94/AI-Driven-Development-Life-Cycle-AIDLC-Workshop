# Logical Components — Unit 5: Recognition

## Backend

### RecognitionHandler (`src/handlers/recognition-handler.ts`)
- Routes: GET /recognition, GET /cycles/:cycleId/recognition/top, POST /cycles/:cycleId/recognition/award
- Auth: all authenticated for GET /recognition; admin for others
- Dependencies: RecognitionService

### RecognitionService (`src/services/recognition-service.ts`)
- getTopIdeas, awardRecognition, getRecognitionWall
- Dependencies: AwardRepository, EvaluationCycleRepository, BlindLiftRepository, IdeaRepository, UserRepository, AuditService

### AwardRepository (`src/repositories/award-repository.ts`)
- Table: `ideation-awards`
- Operations: create, getByCycle, getByRecipient, listAll

## Frontend

### RecognitionPage (`src/modules/recognition/RecognitionPage.tsx`)
- Recognition wall + admin award section
- Dependencies: recognition-service.ts (frontend), cycle-service.ts

### recognition-service.ts (`src/services/recognition-service.ts`)
- getRecognitionWall, getTopIdeas, awardRecognition
