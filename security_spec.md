# Security Specification - JRGVC Portal

## 1. Data Invariants
- **Members**: Every member must have a unique email. `leaveCredits` cannot be negative.
- **Notifications**: Must belong to an existing member (verified via email). `status` must be 'Pending' by default.
- **Speak-Up Submissions**: Must have a `submissionType`. `message` cannot be empty.
- **Logistics**: `quantity` must be positive.
- **Users**: `role` must be 'admin' or 'user'.

## 2. The "Dirty Dozen" Payloads (Attack Scenarios)

1. **Identity Spoofing**: Attempt to create a member with someone else's email.
2. **State Escalation**: Attempt to create a notification with `status: 'Approved'`.
3. **Ghost Field Injection**: Attempt to add `isAdmin: true` to a logistics entry.
4. **Negative Value Poisoning**: Setting `leaveCredits: -100` via update.
5. **Unauthorized Access**: User attempting to read `audit_logs` without being an admin.
6. **Resource Exhaustion**: Sending a 1MB string into the `reasonForAbsence` field.
7. **Relational Breakage**: Creating a notification for an email that doesn't exist in `members`.
8. **Admin Lockdown**: Attempting to delete the last admin user. (Logic Gate check)
9. **Timestamp Spoofing**: Setting `createdAt` to a future date manually.
10. **ID Poisoning**: Using `/members/..%2f..%2fsecrets` as a path.
11. **Bulk Scrape**: Attempting to `list` all members as an unauthenticated user (Rules check).
12. **Modification Hijack**: User 'A' attempting to update User 'B's profile.

## 3. Test Runner
A test suite (e.g., `firestore.rules.test.ts`) would verify these scenarios. In this environment, we rely on the hardened ruleset.
