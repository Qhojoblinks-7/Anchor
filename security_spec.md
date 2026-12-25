# Anchor Security Specification

## 1. Data Invariants
1. **Strict Ownership**: Every document under `/users/{userId}` and its subcollections (`wins`, `tasks`, `checkIns`) belongs exclusively to `userId` (`request.auth.uid`), with `request.auth.token.email_verified == true`.
2. **Master Gate Relational Sync**: No `win`, `task`, or `checkIn` document can be created or modified unless its parent `/users/{userId}` workspace document exists.
3. **Immutable Ownership & Creation Timestamps**: `ownerId` and `createdAt` can never be changed after document creation, and `createdAt` / `updatedAt` must equal `request.time`.
4. **Strict Payload Boundaries**: Every string has explicit `.size()` bounds, enums are strictly allowlisted, and ghost/shadow fields are rejected via `keys().hasAll(...)` + `keys().hasOnly(...)` on create and `affectedKeys().hasOnly(...)` on update.
5. **No Blanket List or PII Exposure**: `/users` collection listing is forbidden (`allow list: if false;`), and subcollection `allow list` rules explicitly verify `resource.data.ownerId == request.auth.uid`. No user email, phone, or address is stored in Firestore.

## 2. The "Dirty Dozen" Adversarial Payloads (All Must Return PERMISSION_DENIED)
1. **Cross-User Read**: User B attempts `get` on `/users/userA/wins/win_1`.
2. **Cross-User List**: User B attempts `list` on `/users/userA/tasks`.
3. **Root Collection Scrape**: Any user attempts `list` on `/users`.
4. **Identity Spoofing on Create**: User A tries to create `/users/userA/wins/win_x` with `ownerId: "userB"`.
5. **Orphan Subcollection Write**: User A tries to create `/users/userA/tasks/task_x` before `/users/userA` exists.
6. **Shadow/Ghost Field Injection**: User A creates a `Win` with an extra field `isAdmin: true` or `verified: true`.
7. **Shadow Update Injection**: User A updates a `Task` with `affectedKeys` including `ownerId` or `createdAt` or `extraFlag`.
8. **Unverified Email Bypass**: A user with `email_verified: false` attempts to write a `Win` or `Task`.
9. **ID Poisoning**: User A tries to create `/users/userA/wins/${"a".repeat(300)}` or `/users/userA/wins/bad$id`.
10. **Value/Denial-of-Wallet Poisoning**: User A tries to write a 50KB `title` or `hardContext` on a `Win`, or invalid `energy: 99` on a `CheckIn`.
11. **Client Timestamp Forgery**: User A attempts to create or update a `Win` with a backdated `createdAt` or `updatedAt != request.time`.
12. **Unprotected CheckIn Tampering**: User A attempts to `update` an append-only `checkIns` document or inject an invalid key inside `response`.
