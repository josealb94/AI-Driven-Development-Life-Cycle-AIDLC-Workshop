# Tech Stack Decisions — Unit 0: Infrastructure Foundation

## IaC Tool
**Decision**: AWS SAM (Serverless Application Model)
**Rationale**: Native AWS tooling, no extra dependencies, excellent Lambda + API Gateway support, built-in local testing with `sam local`

## CI/CD
**Decision**: GitHub Actions
**Rationale**: Integrates with separate repos (frontend + backend), free for public/private repos, wide ecosystem of actions

## Package Manager (Backend)
**Decision**: npm with package-lock.json
**Rationale**: Consistent with TypeScript/Node.js ecosystem; lock file committed for SECURITY-10 compliance

## Package Manager (Frontend)
**Decision**: npm with package-lock.json
**Rationale**: Same as backend for consistency

## Secrets Management
**Decision**: AWS Secrets Manager
**Rationale**: Native AWS, automatic rotation support, IAM-controlled access, no hardcoded credentials

## Logging
**Decision**: AWS CloudWatch Logs
**Rationale**: Native AWS, zero configuration with Lambda, supports log insights queries, retention policies

## Monitoring & Alerting
**Decision**: AWS CloudWatch Alarms + SNS
**Rationale**: Native AWS, covers Lambda errors, API Gateway metrics, DynamoDB throttling

## DNS / Domain
**Decision**: AWS Route 53 (optional, configured per environment)
**Rationale**: Native AWS, integrates with CloudFront and ACM certificates
