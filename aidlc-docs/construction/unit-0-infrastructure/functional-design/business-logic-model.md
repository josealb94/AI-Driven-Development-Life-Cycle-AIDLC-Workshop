# Business Logic Model — Unit 0: Infrastructure Foundation

## Overview

Unit 0 has no application business logic. Its purpose is to provision all AWS resources that subsequent units depend on. The "logic" here is the infrastructure provisioning sequence and configuration rules.

## Provisioning Sequence

1. **IAM Roles & Policies** — must be created first; all other resources reference them
2. **DynamoDB Tables** — all 13 tables provisioned with correct key schemas and indexes
3. **S3 Buckets** — attachments bucket + frontend hosting bucket
4. **Secrets Manager** — JWT secret, any future credentials
5. **CloudWatch Log Groups** — one per Lambda function group, 90-day retention
6. **Lambda Functions** — scaffolded with entry points, environment variables, IAM role bindings
7. **API Gateway** — REST API definition, resource paths, CORS, stage deployment
8. **CloudFront Distribution** — frontend SPA delivery, S3 origin, HTTPS enforcement
9. **CI/CD Pipeline** — build, test, deploy pipeline for both repositories

## Environment Strategy

Three environments: `dev`, `staging`, `prod`. Each environment is an independent stack with its own resources. Environment is passed as a parameter to the IaC stack.

## Category Seed Data

To unblock Unit 2 (Idea Submission), the Categories table is seeded with default categories during infrastructure provisioning:
- Technology & Innovation
- Process Improvement
- Customer Experience
- People & Culture
- Cost Reduction
- Other
