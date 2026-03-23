# NFR Requirements — Unit 2: Idea Submission

---

## NFR-U2-01: Security

- All endpoints protected by `requireAuth` — no anonymous access
- File upload uses S3 presigned URLs with `ContentLengthRange` policy (max 10MB enforced by S3)
- S3 presigned URLs expire after **15 minutes** — short window prevents URL sharing abuse
- S3 attachment bucket is **private** — no public access; downloads served via separate presigned GET URLs
- MIME type validation enforced server-side (not just client-side) before generating presigned URL
- Co-author operations validate ownership server-side — no client-supplied role claims trusted
- Idea content (description, expectedImpact) sanitized to prevent XSS on render (frontend escapes all user content)

## NFR-U2-02: Performance

- Idea feed query target P95: **≤ 300ms** (DynamoDB GSI query, 20 items)
- Presigned URL generation target P95: **≤ 200ms** (S3 SDK call)
- Idea detail load (including file metadata): **≤ 300ms**
- Comment list load (≤50 comments): **≤ 200ms**
- File upload to S3 (browser-direct): not counted in Lambda latency — depends on client network

## NFR-U2-03: Scalability

- DynamoDB PAY_PER_REQUEST on all Unit 2 tables — handles burst submissions
- S3 scales automatically — no capacity planning needed
- Feed pagination (20/page) prevents large response payloads

## NFR-U2-04: Data Privacy (PRIVACY extension)

- Idea content may contain employee PII (names in descriptions) — not masked in storage, but PII not logged
- `authorName` is denormalized — on user deletion (Unit 1 anonymization), ideas must update `authorName = "Deleted User"`
- File attachments may contain PII — stored in private S3 bucket, access controlled via presigned URLs
- S3 bucket has server-side encryption (SSE-S3) enabled (configured in Unit 0 template)

## NFR-U2-05: Reliability

- S3 presigned URL generation failure returns 503 with retry guidance
- DynamoDB conditional writes prevent duplicate idea creation
- File metadata written before presigned URL returned — ensures metadata exists even if upload fails
- `withErrorHandler` wraps all handlers — no unhandled exceptions

## NFR-U2-06: Maintainability

- Allowed MIME types defined as a constant array — easy to extend
- IdeaService, CommentHandler kept separate — no cross-contamination of concerns
- Frontend file upload logic isolated in a custom hook `useFileUpload`
