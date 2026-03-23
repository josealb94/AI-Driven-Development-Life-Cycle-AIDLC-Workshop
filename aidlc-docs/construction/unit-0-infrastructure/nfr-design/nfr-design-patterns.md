# NFR Design Patterns — Unit 0: Infrastructure Foundation

## Security Patterns

### Least-Privilege IAM (SECURITY-06)
Each Lambda function group gets its own IAM execution role with only the DynamoDB tables and S3 buckets it needs. No shared "super role". Example:
- `AuthLambdaRole`: `dynamodb:GetItem`, `dynamodb:PutItem`, `dynamodb:UpdateItem` on `Users` and `Sessions` tables only
- `IdeaLambdaRole`: `dynamodb:*` on `Ideas`, `Comments`, `FileMetadata`, `CoAuthorInvitations` + `s3:PutObject` presigned URL generation on attachments bucket

### S3 Bucket Security (SECURITY-07, SECURITY-09)
- Attachments bucket: `BlockPublicAcls: true`, `BlockPublicPolicy: true`, `IgnorePublicAcls: true`, `RestrictPublicBuckets: true`. Access only via Lambda presigned URLs.
- Frontend bucket: Public access blocked; served exclusively via CloudFront with Origin Access Control (OAC).

### API Gateway Security (SECURITY-02, SECURITY-04)
- Access logging enabled on all stages → CloudWatch log group
- CORS configured with explicit allowed origins (no wildcard on authenticated endpoints)
- HTTP security headers injected via Lambda response (HSTS, CSP, X-Content-Type-Options, X-Frame-Options, Referrer-Policy)

### Secrets Pattern (SECURITY-12)
- JWT secret stored in Secrets Manager: `ideation-portal/{env}/jwt-secret`
- Lambda reads secret at cold start and caches in memory (not logged)
- Secret rotation supported via Secrets Manager rotation Lambda

## Resilience Patterns

### Lambda Error Handling (SECURITY-15)
- Global error handler wrapper applied to all Lambda handlers
- Unhandled exceptions caught, logged (without PII), and return HTTP 500 with generic message
- DynamoDB calls wrapped in try/catch with exponential backoff retry (AWS SDK built-in)

### DynamoDB On-Demand
- No capacity planning required; auto-scales on traffic spikes
- Point-in-time recovery (PITR) enabled on all tables for data protection

## Observability Patterns

### Structured Logging (SECURITY-03)
All Lambda functions use the shared Logger component:
```json
{
  "timestamp": "ISO8601",
  "level": "INFO|WARN|ERROR",
  "correlationId": "request-id-from-api-gateway",
  "service": "handler-name",
  "message": "...",
  "userId": "uuid-only (no email/name)"
}
```

### CloudWatch Alarms (SECURITY-14)
- Lambda error rate > 1% → SNS alert
- API Gateway 5xx rate > 1% → SNS alert
- API Gateway 4xx rate > 10% → SNS alert (potential auth abuse)
- DynamoDB throttled requests > 0 → SNS alert
