# Security Specification — StoryCode Firestore Rules

## 1. Data Invariants
1. **Strict Owner Isolation**: `/users/{userId}` can only be read, created, updated, or deleted by the authenticated user whose `request.auth.uid == userId`.
2. **PII-Free Public Leaderboard**: `/leaderboard/{userId}` stores only public nickname, initial, XP, solved count, streak, badge count, `isPublic`, and timestamp. No email, phone, address, or tokens are permitted.
3. **Key Allowlisting**: Both `create` and `update` reject shadow/ghost keys via `hasAll`/`hasOnly` on create and `affectedKeys().hasOnly(...)` on update.
4. **Type & Size Bounds**: Every string has min/max `.size()` bounds; arrays (`completedIds`, `earnedBadgeIds`) are bounded to `<= 32` items with first-element string check when non-empty; numbers are non-negative integers within realistic bounds (`xp <= 1000000`, `solvedCount <= 500`, `streak <= 10000`, `badgesCount <= 100`).
5. **Path ID Hardening**: Single-document operations validate `isValidId(userId)` matching `^[a-zA-Z0-9_\-]+$` with length `<= 128`.
6. **Temporal Integrity**: `updatedAt` must equal `request.time`.

## 2. Adversarial Test Payloads ("Dirty Dozen")
1. **Cross-user private read**: User A calls `get /users/userB` -> DENIED.
2. **Cross-user private write**: User A calls `set /users/userB` -> DENIED.
3. **Identity spoofing**: User A writes `/users/userA` with `uid: "userB"` -> DENIED.
4. **Ghost field injection**: User A writes `/users/userA` with extra `isAdmin: true` -> DENIED.
5. **Leaderboard spoofing**: User A updates `/leaderboard/userB` -> DENIED.
6. **Unverified email write**: Unverified token writes `/users/userA` -> DENIED.
7. **ID poisoning**: User A writes `/users/` + 200-char ID -> DENIED.
8. **Type poisoning**: `xp: "9999"` string instead of integer -> DENIED.
9. **Score overflow**: `xp: 999999999` exceeding cap -> DENIED.
10. **Array flooding**: `completedIds` with 500 items -> DENIED.
11. **Timestamp forgery**: `updatedAt` not matching `request.time` -> DENIED.
12. **PII leak attempt**: User A adds `email: "a@b.com"` to `/leaderboard/userA` -> DENIED.

## 3. Rules Verification Checklist
- Default-deny catch-all at top of `match /databases/{database}/documents`.
- Standalone `isValidUserProgress` and `isValidLeaderboardEntry` helpers invoked on both `create` and `update`.
- `allow list` on `/leaderboard/{userId}` explicitly evaluates `resource.data.isPublic == true && resource.data.xp >= 0`.
- No `incoming()` or `request.resource` referenced inside `allow read` or `allow delete`.
