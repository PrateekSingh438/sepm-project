# Security and privacy review

Status: Planned. Existing automated checks are evidence of their recorded run; the review below has not been performed.

Requirements: NFR2 (authentication/access), NFR3 (privacy), NFR10 (auditability).

Use only the local synthetic demo accounts. Do not test third-party systems or include passwords, JWTs, private configuration or real student information in evidence.

| Review item | How to check | Actual result | Evidence |
|---|---|---|---|
| Protected endpoints | Request a protected endpoint without a token; expect 401 | Pending | Pending |
| Role restrictions | Student requests staff account administration; expect 403 | Pending | Pending |
| Ownership | Student cannot read another student's private profile/fees/complaints | Pending | Pending |
| Inactive account | Disable a disposable demo account, then retry its session; expect rejection | Pending | Pending |
| Password storage | Inspect schema/repository and local database; confirm hashes rather than plaintext, without exporting hashes | Pending | Pending |
| Input handling | Submit invalid dates, negative amounts and blank required fields | Pending | Pending |
| Secret exclusion | Check Git-tracked files and submission ZIP for private environment files or tokens | Pending | Pending |
| Audit evidence | Perform an allocation/leave decision/payment and inspect its actor/timestamp event | Pending | Pending |
| Dependencies | Run npm audit in backend and frontend; save dated output | Pending | Pending |

## Findings

| Finding ID | Description | Severity and rationale | File/module | Correction or limitation | Retest evidence |
|---|---|---|---|---|---|
| To be recorded after review | Pending | Pending | Pending | Pending | Pending |

Reviewer/date: Pending.

Record the scope accurately: this checklist is not a penetration test or a security certification.

## Recorded integration evidence

Automated integration evidence on 2 December 2026: AUTH01-03, PRIV01-02, LEAVE02, PAY02 and VACATE01 passed in the 69-test suite. These verify token/role/ownership, invalid-input and allocation-audit behavior. Manual checklist results and reviewer sign-off remain Pending; the integration run is not attributed to this document author.
