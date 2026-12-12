# Security Specification & Dirty Dozen Payloads

## 1. Data Invariants
1. A `UserState` document at `/users/{userId}` can only be read, created, updated, or deleted by the verified authenticated user whose `request.auth.uid == userId` and `data.ownerId == request.auth.uid`.
2. `UserState` must contain strictly the allowed schema fields with enforced types, enum values (`theme`, `wallpaper`, `proxyCodec`), string length bounds, and server timestamps (`createdAt == request.time` on create; `createdAt` immutable and `updatedAt == request.time` on update).
3. `installedApps` is strictly bounded to `<= 10` elements and validated as strings.
4. `EdgeBookmark` documents at `/users/{userId}/bookmarks/{bookmarkId}` require parent `/users/{userId}` ownership verified via `get()` (Master Gate), valid IDs, and bounded `title` (`1..120`) and `url` (`1..2048`).
5. No `list` queries are allowed on `/users` (prevents scraping user states); `list` on `/users/{userId}/bookmarks` strictly enforces `resource.data.ownerId == request.auth.uid`.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated read/write**: `auth == null` reading or writing `/users/u1`.
2. **Unverified email write**: `auth.uid == 'u1'`, `auth.token.email_verified == false` writing `/users/u1`.
3. **Cross-user access (PII/State leak)**: `auth.uid == 'u2'` reading `/users/u1`.
4. **Identity spoofing**: `auth.uid == 'u1'` creating `/users/u1` with `ownerId: 'u2'`.
5. **Shadow field injection**: Creating `/users/u1` with extra ghost field `isAdmin: true`.
6. **ID poisoning**: Creating `/users/bad$id!` or bookmark ID exceeding 128 chars or containing invalid symbols.
7. **Oversized string DoW**: Updating `firstName` to a 500-char string (`> 60`).
8. **Invalid enum injection**: Updating `proxyCodec` to `'malicious'` (not in `['xor', 'plain', 'base64']`).
9. **Unbounded array injection**: Updating `installedApps` to an array of 25 items (`> 10`).
10. **Immutable field tampering**: Updating `ownerId` or `createdAt` on an existing `/users/u1` document.
11. **Client timestamp forgery**: Sending `updatedAt` that does not match `request.time`.
12. **Orphaned subcollection write**: Creating `/users/u1/bookmarks/b1` when parent `/users/u1` does not exist or belongs to another user.
