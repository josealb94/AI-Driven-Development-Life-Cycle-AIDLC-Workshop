# Deployment Architecture — Unit 0: Infrastructure Foundation

## Architecture Overview

```
Browser
  |
  |-- HTTPS --> CloudFront (frontend SPA)
  |                 |
  |                 +--> S3 (frontend-bucket, OAC)
  |
  |-- HTTPS --> API Gateway (REST API)
                    |
                    +--> Lambda (AuthHandler)        --> DynamoDB (Users, Sessions)
                    |                                --> Secrets Manager (JWT secret)
                    |
                    +--> Lambda (IdeaHandler)        --> DynamoDB (Ideas, FileMetadata, CoAuthorInvitations)
                    |                                --> S3 (attachments-bucket, presigned URLs)
                    |
                    +--> Lambda (CommentHandler)     --> DynamoDB (Comments)
                    |
                    +--> Lambda (UserHandler)        --> DynamoDB (Users)
                    |
                    +--> Lambda (CycleHandler)       --> DynamoDB (Cycles, CycleAssignments)
                    |
                    +--> Lambda (ScoreHandler)       --> DynamoDB (Scores, BlindLiftStatus)
                    |
                    +--> Lambda (DashboardHandler)   --> DynamoDB (Scores, Ideas, Cycles)
                    |
                    +--> Lambda (AnalyticsHandler)   --> DynamoDB (Scores, Ideas, Cycles, Users)
                    |
                    +--> Lambda (RecognitionHandler) --> DynamoDB (Awards, Cycles, Scores)
                    |
                    +--> Lambda (CategoryHandler)    --> DynamoDB (Categories)
                    |
                    +--> Lambda (AuditHandler)       --> DynamoDB (AuditLog)
                    |
                    All Lambdas --> CloudWatch Logs
                    CloudWatch Logs --> CloudWatch Alarms --> SNS
```

## CI/CD Pipeline

### Backend (ideation-portal-backend)
```
Push to main/feature branch
  --> GitHub Actions
      1. npm ci
      2. npm run lint
      3. npm run test
      4. npm run build (TypeScript compile)
      5. sam build
      6. sam deploy --config-env {dev|staging|prod}
```

### Frontend (ideation-portal-frontend)
```
Push to main/feature branch
  --> GitHub Actions
      1. npm ci
      2. npm run lint
      3. npm run test
      4. npm run build (Vite/CRA production build)
      5. aws s3 sync dist/ s3://{frontend-bucket} --delete
      6. aws cloudfront create-invalidation --paths "/*"
```

## Repository Structure

### ideation-portal-backend
```
ideation-portal-backend/
├── src/
│   ├── handlers/          # Lambda handler entry points
│   ├── services/          # Business logic services
│   ├── repositories/      # DynamoDB data access
│   ├── middleware/        # AuthMiddleware, error handler
│   ├── shared/            # DynamoDBClient, S3Client, Logger
│   └── types/             # TypeScript interfaces and types
├── tests/
│   ├── unit/
│   └── integration/
├── template.yaml          # SAM template
├── samconfig.toml         # SAM deploy config per environment
├── package.json
├── tsconfig.json
└── .github/workflows/
    └── deploy.yml
```

### ideation-portal-frontend
```
ideation-portal-frontend/
├── src/
│   ├── modules/           # Feature modules (Auth, Ideas, Evaluation, etc.)
│   ├── components/        # Shared UI components
│   ├── hooks/             # Custom React hooks
│   ├── services/          # API client functions
│   ├── store/             # State management (React Context or Zustand)
│   └── types/             # TypeScript interfaces
├── tests/
│   ├── unit/
│   └── e2e/
├── public/
├── index.html
├── vite.config.ts
├── package.json
├── tsconfig.json
└── .github/workflows/
    └── deploy.yml
```
