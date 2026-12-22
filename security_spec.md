# Security Specification: SIMPRODI Pascasarjana UNIMEN

## 1. Data Invariants
- Users can only read and modify their own user profile under `/users/{userId}` where `userId == request.auth.uid`.
- Self-assigned roles or role escalations are strictly forbidden; users cannot elevate their own role.
- All IDs must pass `isValidId()` regex guard to prevent ID poisoning attacks.
- `/test/{testId}` is open for read probes to support `getDocFromServer` offline/online validation.
- Catch-all default deny closes any unspecified paths.

## 2. The Dirty Dozen Security Payloads
1. **Ghost Field Injection**: User sends `{ uid, email, role: 'admin', isSuperAdmin: true }` -> REJECTED by strict key allowlist.
2. **Identity Spoofing**: User A writes to `/users/{userB}` with `request.auth.uid == userA` -> REJECTED (`userId != request.auth.uid`).
3. **Role Escalation**: Student updates their role to `'kaprodi'` -> REJECTED by immutable role constraint.
4. **ID Poisoning**: Malicious client submits 2KB ID path with path traversal `/users/../../system` -> REJECTED by `isValidId()`.
5. **Denial of Wallet Long String**: Injecting 500KB string into `nama` -> REJECTED by `.size() <= 100`.
6. **Unauthenticated Write**: Direct write without Firebase token -> REJECTED by `isSignedIn()`.
7. **Unverified Email Modification**: Attempting write with unverified email account -> REJECTED by verification rules.
8. **Blanket Query Scraping**: Malicious query on `/users` -> REJECTED by rule requiring owner verification on query resource.
9. **Course Tampering**: Student updates course SKS or code -> REJECTED; non-admin write forbidden.
10. **BAP Status Bypass**: Student tries to change meeting status or signature -> REJECTED.
11. **Test Collection Write Attack**: User tries to write malicious payloads into `/test/connection` -> REJECTED (read-only probe).
12. **Catch-All Path Access**: Request to `/secrets/api-keys` -> REJECTED by default deny `/{document=**}`.
