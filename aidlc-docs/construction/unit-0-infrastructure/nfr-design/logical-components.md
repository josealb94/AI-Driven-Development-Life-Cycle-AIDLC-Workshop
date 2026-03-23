# Logical Components — Unit 0: Infrastructure Foundation

## Compute
- **API Lambda Functions**: One Lambda function per handler group (Auth, User, Idea, Comment, Cycle, Score, Dashboard, Analytics, Recognition, Category, Audit)
- **Provisioned Concurrency**: AuthHandler only (reduces cold start on login)

## Storage
- **DynamoDB**: 13 tables, on-demand capacity, encryption at rest, PITR enabled
- **S3 Attachments Bucket**: Private, versioning enabled, lifecycle policy (delete incomplete multipart uploads after 7 days)
- **S3 Frontend Bucket**: Private, static website hosting disabled (served via CloudFront only)

## Networking / API
- **API Gateway REST API**: Single regional API, all Lambda integrations, CORS configured
- **CloudFront Distribution**: Frontend SPA origin (S3 + OAC), HTTPS only, HTTP→HTTPS redirect, custom error pages (404→index.html for SPA routing)

## Security
- **Secrets Manager**: JWT secret per environment
- **IAM Roles**: One per Lambda function group (11 roles total)
- **CloudWatch Log Groups**: One per Lambda function, 90-day retention

## Observability
- **CloudWatch Alarms**: Lambda errors, API Gateway 4xx/5xx, DynamoDB throttling
- **SNS Topic**: Alert notifications from CloudWatch Alarms

## CI/CD
- **GitHub Actions — Backend**: lint → test → build → SAM deploy
- **GitHub Actions — Frontend**: lint → test → build → S3 sync → CloudFront invalidation
