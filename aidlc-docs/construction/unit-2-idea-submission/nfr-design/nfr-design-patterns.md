# NFR Design Patterns — Unit 2: Idea Submission

---

## Pattern 1: Browser-Direct S3 Upload (Presigned URL)

**Addresses**: Performance, Cost

Lambda never proxies file bytes. Flow:
```
Browser → POST /ideas/:id/attachments/upload-url → Lambda generates presigned PUT URL
Browser → PUT <s3-presigned-url> (direct, bypasses Lambda entirely)
Browser → confirms upload success to app state
```
Lambda execution time for file operations: ~100ms (URL generation only). No 10MB payload through API Gateway.

---

## Pattern 2: S3 Content Policy Enforcement

**Addresses**: Security (BR-ATTACH-02)

Presigned URL includes a policy condition:
```json
{ "content-length-range": [1, 10485760] }
```
S3 rejects uploads exceeding 10MB at the storage layer — no application code needed for size enforcement after URL generation.

---

## Pattern 3: Optimistic Draft Auto-Save (Frontend)

**Addresses**: UX, Data Loss Prevention

Frontend debounces field changes (1.5s) and auto-saves draft silently:
```
User types → debounce 1500ms → PUT /ideas/:ideaId (silent, no loading spinner)
                                → on error: show "Draft save failed" toast
```
First save creates the idea (`POST /ideas`), subsequent saves update it (`PUT /ideas/:ideaId`).

---

## Pattern 4: Denormalized Author Name

**Addresses**: Performance (avoids join on feed query)

`authorName` is stored directly on the Idea record at creation time (copied from JWT `name` claim). Feed queries return author name without a secondary User lookup. Trade-off: if user changes their name, existing ideas retain the old name (acceptable for this use case).

---

## Pattern 5: DynamoDB Conditional Write for Submission

**Addresses**: Reliability (prevents double-submit race condition)

```
UpdateItem:
  ConditionExpression: #status = :draft
  UpdateExpression: SET #status = :submitted, submittedAt = :now
```
If two simultaneous submit requests arrive, only one succeeds. The second gets a `ConditionalCheckFailedException` → returns 409 to client.

---

## Pattern 6: Attachment Count Guard

**Addresses**: BR-ATTACH-01 (max 5 files)

Before generating a presigned URL, query FileMetadata GSI `idea-index` and count records. If count ≥ 5, return 409. This is a read-before-write but acceptable at this scale (≤5 files per idea, small table).
