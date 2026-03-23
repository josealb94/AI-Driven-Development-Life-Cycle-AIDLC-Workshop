# Tech Stack Decisions — Unit 2: Idea Submission

## Inherited from Unit 0/1 (No Change)
Node.js 20.x, TypeScript strict, DynamoDB PAY_PER_REQUEST, AWS SAM, Zod validation, structured logging, `withErrorHandler`.

## Unit 2 Specific

### S3 Presigned URLs: `@aws-sdk/s3-request-presigner`
Already in `package.json` from Unit 0. `PutObjectCommand` with `ContentLengthRange` condition policy.
Presigned URL TTL: **15 minutes**.

### Lambda Configuration (Unit 2 Handlers)
| Handler | Memory | Timeout |
|---|---|---|
| IdeaHandler | 256MB | 10s |
| CommentHandler | 256MB | 10s |

### Frontend: Custom Hook `useFileUpload`
Encapsulates: file validation → presigned URL request → S3 PUT → state update.
No additional libraries needed — uses native `fetch` for S3 PUT.

### No New Backend Dependencies
All required libraries already present from Unit 0/1 (`@aws-sdk/*`, `zod`, `uuid`).
