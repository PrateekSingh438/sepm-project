# Compatibility and recovery verification

Status: Planned. No cross-browser, cross-OS or availability target is claimed.

Requirements: NFR5 (reliability), NFR6 (availability), NFR9 (portability).

## Browser matrix

Record actual versions. Use a second browser only if it is available; mark unavailable combinations unexecuted.

| Browser / OS / version | Login and role navigation | Create/read workflow | Date/INR formatting | CSV download | Result / evidence |
|---|---|---|---|---|---|
| To be recorded | Pending | Pending | Pending | Pending | Unexecuted |
| To be recorded | Pending | Pending | Pending | Pending | Unexecuted |

## Recovery scenarios

Use an isolated synthetic development database. Do not interrupt shared services or production data.

| Scenario | Steps | Expected result | Actual result | Evidence |
|---|---|---|---|---|
| API restart | Save a demo record; restart only the demo API; sign in and reload | Persisted record remains available | Pending | Pending |
| Invalid operation | Attempt overpayment or duplicate bill, then read affected records | Clear rejection and no unintended data change | Pending | Pending |
| Repeat action | Try deciding an already-decided request | Conflict reported without duplicate processing | Pending | Pending |
| Database recovery | In an isolated environment, stop its database, check readiness, restore database and retry | Unavailable state then recovered readiness; existing records intact | Pending | Pending |

## Availability target

A brief local demonstration cannot establish 99% uptime. Record the actual monitoring interval, outage duration and calculation only if a deployment is monitored. Otherwise leave this target unverified.

Reviewer/date/environment: Pending.

## Recorded integration evidence

On 2 December 2026 the current 69-test suite passed on the local Windows/PostgreSQL environment, including transaction/rejection behavior and simulated readiness recovery. This does not establish cross-browser compatibility, a real database-restart scenario, 99% uptime or a completed manual review. The original checklist remains Pending.
