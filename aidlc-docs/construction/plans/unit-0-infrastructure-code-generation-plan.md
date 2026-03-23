# Code Generation Plan — Unit 0: Infrastructure Foundation

## Unit Context
- **Unit**: Unit 0 — Infrastructure Foundation
- **Stories**: None (foundational infrastructure)
- **Dependencies**: None
- **Repositories**: ideation-portal-backend, ideation-portal-frontend
- **Output**: Project scaffolding, SAM template, DynamoDB table definitions, CI/CD pipelines, shared infrastructure components

---

## Generation Steps

- [x] Step 1: Create backend repository structure (`ideation-portal-backend/`)
  - `src/handlers/`, `src/services/`, `src/repositories/`, `src/middleware/`, `src/shared/`, `src/types/`
  - `tests/unit/`, `tests/integration/`
  - `package.json` (TypeScript, AWS SDK v3, Jest, ESLint)
  - `tsconfig.json`
  - `.eslintrc.json`
  - `.gitignore`

- [x] Step 2: Create backend SAM template (`template.yaml`)
  - All 11 Lambda function definitions
  - API Gateway REST API resource
  - All 13 DynamoDB table resources with key schemas, GSIs, TTL, encryption, PITR
  - S3 buckets (attachments + frontend)
  - CloudFront distribution
  - IAM roles per Lambda function group
  - Secrets Manager resource (JWT secret)
  - CloudWatch log groups (90-day retention)
  - CloudWatch alarms + SNS topic
  - Parameter overrides for environments

- [x] Step 3: Create `samconfig.toml` with dev/staging/prod environment configs

- [x] Step 4: Create shared backend infrastructure components
  - `src/shared/logger.ts` — structured JSON logger (PII-masked)
  - `src/shared/dynamodb-client.ts` — DynamoDB DocumentClient wrapper
  - `src/shared/s3-client.ts` — S3 client with presigned URL helper
  - `src/middleware/auth-middleware.ts` — JWT validation middleware (stub — full implementation in Unit 1)
  - `src/middleware/error-handler.ts` — global error handler wrapper

- [x] Step 5: Create backend TypeScript types/interfaces
  - `src/types/user.ts`
  - `src/types/idea.ts`
  - `src/types/cycle.ts`
  - `src/types/score.ts`
  - `src/types/award.ts`
  - `src/types/audit.ts`
  - `src/types/api.ts` (request/response envelope types)

- [x] Step 6: Create Lambda handler stubs for all 11 handlers
  - Each handler: entry point file with global error handler wrapper applied
  - Returns 501 Not Implemented for all routes (to be implemented in domain units)

- [x] Step 7: Create DynamoDB seed script
  - `scripts/seed-categories.ts` — seeds default categories into `ideation-categories` table

- [x] Step 8: Create backend GitHub Actions workflow
  - `.github/workflows/deploy.yml` — lint, test, build, SAM deploy

- [x] Step 9: Create frontend repository structure (`ideation-portal-frontend/`)
  - `src/modules/`, `src/components/`, `src/hooks/`, `src/services/`, `src/store/`, `src/types/`
  - `tests/unit/`, `tests/e2e/`
  - `package.json` (React 18, TypeScript, Vite, React Router, Axios, Vitest)
  - `tsconfig.json`
  - `vite.config.ts`
  - `.eslintrc.json`
  - `.gitignore`
  - `index.html`

- [x] Step 10: Create frontend API client base
  - `src/services/api-client.ts` — Axios instance with base URL, JWT interceptor, error handling

- [x] Step 11: Create frontend routing scaffold
  - `src/App.tsx` — React Router setup with route definitions and role-based guards (stubs)
  - `src/store/auth-store.ts` — auth state (user, token, role)

- [x] Step 12: Create frontend GitHub Actions workflow
  - `.github/workflows/deploy.yml` — lint, test, build, S3 sync, CloudFront invalidation

- [x] Step 13: Generate infrastructure documentation summary
  - `aidlc-docs/construction/unit-0-infrastructure/code/infrastructure-summary.md`
