# Security Specification — Muse Education App

## Data Invariants
1. Every document under `/users/{userId}` and its subcollections (`notes`, `homework`, `quizResults`) is strictly private to the authenticated, email-verified user whose `request.auth.uid == userId`.
2. Every document's `ownerId` must equal `request.auth.uid` on creation and cannot be mutated on update.
3. No shadow fields or unexpected keys are accepted on `create` or `update`.
4. All document IDs (`userId`, `noteId`, `homeworkId`, `resultId`) must match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters.
5. Every string field enforces strict `.size()` bounds matching `firebase-blueprint.json`.
6. Every timestamp (`createdAt`, `updatedAt`) must equal `request.time`. `createdAt` is immutable on update.
7. `quizResults` are immutable once created (`allow update: if false`), and `score` must be between `0` and `totalQuestions` (where `totalQuestions` is between `1` and `25`).
8. No `allow list` rule delegates security to the client; every list check enforces `userId == request.auth.uid` and `resource.data.ownerId == request.auth.uid`.

## Dirty Dozen Payloads (Must All Yield PERMISSION_DENIED)
1. **Cross-user read**: User A calls `get('/users/userB/notes/note1')`.
2. **Cross-user list**: User A lists `/users/userB/homework`.
3. **Owner spoofing on create**: User A creates `/users/userA/notes/note1` with `ownerId: "userB"`.
4. **Owner hijack on update**: User A updates `/users/userA/notes/note1` changing `ownerId` to `"userB"`.
5. **Shadow field injection**: User A creates a note with extra field `isAdmin: true`.
6. **Unverified email write**: User with `email_verified: false` attempts to create a homework item.
7. **Invalid subject enum**: Creating a note with `subject: "chemistry"`.
8. **Client-forged timestamp**: Creating a homework task with `createdAt: "2020-01-01T00:00:00Z"`.
9. **String overflow (Denial of Wallet)**: Creating a note with `title` length 500 or `content` length 30000.
10. **Invalid ID poisoning**: Creating `/users/userA/notes/bad$id%with spaces`.
11. **Mutating quiz score**: Updating `/users/userA/quizResults/res1` to raise `score` from `2` to `5`.
12. **Score out of bounds**: Creating a quiz result with `score: 10, totalQuestions: 5`.
