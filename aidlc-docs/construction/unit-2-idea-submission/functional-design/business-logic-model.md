# Business Logic Model — Unit 2: Idea Submission

---

## 1. Idea Lifecycle

```
[Draft] ──submit()──► [Submitted] ──assigned to cycle──► [In Evaluation]
                                                               │
                                              (managed by Unit 3 — EvaluationCycleService)
```

State transitions:
- `Draft` → `Submitted`: triggered by owner via `POST /ideas/:ideaId/submit`
- `Submitted` → `InEvaluation`: triggered by Unit 3 when idea is added to an open cycle
- No reverse transitions — once submitted, always submitted (no un-submit)

---

## 2. Idea Creation & Draft Flow

```
POST /ideas
  │
  ├─ 1. requireAuth(event, ['employee', 'panel_member', 'admin'])
  ├─ 2. Validate input (Zod schema)
  ├─ 3. Validate categoryId exists and is active (query Categories table)
  ├─ 4. Generate ideaId (UUID v4)
  ├─ 5. Set status = 'draft', authorId = ctx.userId, department = ctx.department
  ├─ 6. Write Idea record to Ideas table
  └─ 7. Return { ideaId, idea }
  (No audit log on draft creation — only on submission)
```

```
PUT /ideas/:ideaId  (update draft)
  │
  ├─ 1. requireAuth
  ├─ 2. Load idea, verify exists
  ├─ 3. Verify status = 'draft' → else 409 "Idea cannot be edited after submission"
  ├─ 4. Verify requester is owner OR co-author → else 403
  ├─ 5. If categoryId changed: validate new category exists and is active
  ├─ 6. Apply field updates, set updatedAt
  └─ 7. Return { idea }
```

---

## 3. Idea Submission Flow

```
POST /ideas/:ideaId/submit
  │
  ├─ 1. requireAuth
  ├─ 2. Load idea, verify exists
  ├─ 3. Verify requester is OWNER (not co-author) → else 403
  ├─ 4. Verify status = 'draft' → else 409 "Idea already submitted"
  ├─ 5. Validate required fields all present: title, description, categoryId, expectedImpact
  ├─ 6. Set status = 'submitted', submittedAt = now
  ├─ 7. Log audit event: { action: 'idea.submitted', actorId, entityId: ideaId }
  └─ 8. Return { idea }
```

---

## 4. File Attachment Flow (S3 Presigned URL)

```
POST /ideas/:ideaId/attachments/upload-url
  │
  ├─ 1. requireAuth
  ├─ 2. Load idea, verify exists
  ├─ 3. Verify requester is owner or co-author
  ├─ 4. Verify status = 'draft' (attachments only on drafts)
  ├─ 5. Count existing FileMetadata records for ideaId
  │     └─ If count >= 5 → 409 "Maximum 5 attachments per idea"
  ├─ 6. Validate contentType is in allowed list
  ├─ 7. Generate S3 key: `attachments/{ideaId}/{uuid}-{filename}`
  ├─ 8. Generate presigned PUT URL (15 min expiry)
  ├─ 9. Write FileMetadata record (status = 'pending')
  └─ 10. Return { uploadUrl, fileKey, fileId }

  (Client uploads directly to S3 using the presigned URL)
  (FileMetadata status updated to 'uploaded' via separate confirmation endpoint — or on idea load)
```

Allowed MIME types: `application/pdf`, `image/jpeg`, `image/png`, `image/gif`,
`application/msword`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document`,
`application/vnd.ms-excel`, `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`,
`application/vnd.ms-powerpoint`, `application/vnd.openxmlformats-officedocument.presentationml.presentation`

---

## 5. Co-Author Invitation Flow

```
POST /ideas/:ideaId/co-authors  (invite)
  │
  ├─ 1. requireAuth
  ├─ 2. Load idea, verify exists and status = 'draft'
  ├─ 3. Verify requester is OWNER → else 403
  ├─ 4. Verify inviteeId != ownerId → else 400
  ├─ 5. Verify invitee exists and is active (load from Users table)
  ├─ 6. Check no existing active invitation for this ideaId+inviteeId
  ├─ 7. Create CoAuthorInvitation record (status='pending', expiresAt = now + 7 days)
  └─ 8. Return { invitation }

POST /ideas/:ideaId/co-authors/accept
  │
  ├─ 1. requireAuth
  ├─ 2. Load invitation by invitationId, verify exists
  ├─ 3. Verify requester = inviteeId → else 403
  ├─ 4. Verify invitation status = 'pending' and not expired
  ├─ 5. Update invitation status = 'accepted'
  ├─ 6. Add inviteeId to idea's coAuthorIds list (DynamoDB SET ADD)
  └─ 7. Return { success: true }

DELETE /ideas/:ideaId/co-authors/:userId  (remove)
  │
  ├─ 1. requireAuth
  ├─ 2. Load idea, verify exists and status = 'draft'
  ├─ 3. Verify requester is OWNER → else 403
  ├─ 4. Remove userId from idea's coAuthorIds (DynamoDB DELETE from set)
  ├─ 5. Update any pending invitations for this user to status='revoked'
  └─ 6. Return { success: true }
```

---

## 6. Comment Flow

```
POST /ideas/:ideaId/comments
  │
  ├─ 1. requireAuth (all roles)
  ├─ 2. Load idea, verify exists and status = 'submitted' or 'inEvaluation'
  │     └─ Draft ideas cannot be commented on
  ├─ 3. Validate content: non-empty, max 1000 chars
  ├─ 4. Create Comment record
  └─ 5. Return { commentId, comment }

GET /ideas/:ideaId/comments
  │
  ├─ 1. requireAuth (all roles)
  ├─ 2. Load idea, verify exists and not draft (or requester is owner/co-author)
  ├─ 3. Query Comments by ideaId (GSI), order by createdAt ASC
  └─ 4. Return { comments[] }

DELETE /ideas/:ideaId/comments/:commentId
  │
  ├─ 1. requireAuth
  ├─ 2. Load comment, verify exists
  ├─ 3. Verify requester is comment author OR admin → else 403
  └─ 4. Delete comment record
```

---

## 7. Idea Feed & Detail

```
GET /ideas  (feed)
  │
  ├─ 1. requireAuth (all roles)
  ├─ 2. Query Ideas table: status IN ['submitted', 'inEvaluation']
  │     (Draft ideas excluded from feed)
  ├─ 3. Apply optional filters: categoryId, department
  ├─ 4. Sort by submittedAt DESC (newest first)
  ├─ 5. Paginate: default 20 per page
  └─ 6. Return { ideas[], total }

GET /ideas/:ideaId  (detail)
  │
  ├─ 1. requireAuth
  ├─ 2. Load idea
  ├─ 3. If status = 'draft': verify requester is owner or co-author → else 404
  └─ 4. Return { idea } (includes coAuthorIds, fileMetadata[])
```
