# NFR Requirements — Unit 0: Infrastructure Foundation

## Scalability
- DynamoDB on-demand capacity mode — auto-scales with zero configuration
- Lambda concurrency scales automatically; reserved concurrency set per function group to prevent runaway costs
- CloudFront CDN handles frontend traffic globally with edge caching

## Performance
- API Gateway + Lambda cold start mitigation: provisioned concurrency for AuthHandler (most latency-sensitive)
- DynamoDB single-digit millisecond reads/writes
- CloudFront cache TTL: 1 year for static assets (hashed filenames), no-cache for index.html

## Availability
- Target: 99.5% uptime (AWS managed services SLA exceeds this)
- Multi-AZ by default for all AWS managed services (DynamoDB, API Gateway, Lambda)
- No single points of failure in the infrastructure layer

## Security (SECURITY extension — all rules apply)
- SECURITY-01: DynamoDB encryption at rest enabled (AWS managed key); all API traffic over TLS 1.2+ via API Gateway
- SECURITY-02: API Gateway access logging enabled to CloudWatch
- SECURITY-03: Structured logging via Logger component to CloudWatch; PII masked
- SECURITY-06: IAM roles per Lambda function group with least-privilege policies; no wildcard actions or resources
- SECURITY-07: No public inbound except API Gateway (managed by AWS); S3 buckets block public access except frontend hosting bucket (CloudFront OAC only)
- SECURITY-09: No default credentials; all secrets in Secrets Manager; S3 public access blocked on attachments bucket
- SECURITY-10: Lock files committed; dependency scanning in CI/CD; pinned versions in all configs
- SECURITY-14: CloudWatch alarms for Lambda error rates, API Gateway 4xx/5xx rates; log retention 90 days minimum

## Compliance
- PRIVACY-05: CloudWatch log groups configured to exclude PII fields
- GIT-01/GIT-02: All IaC commits and branch names follow Conventional Commits and kebab-case conventions

## Maintainability
- IaC tool: AWS SAM (Serverless Application Model) — native AWS, no additional tooling required
- All resources tagged with: `Project=ideation-portal`, `Environment={env}`, `Unit=infrastructure`
- Separate SAM templates per environment (dev, staging, prod) via parameter overrides
