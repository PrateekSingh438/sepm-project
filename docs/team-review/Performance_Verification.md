# Performance verification

Status: Planned. This document contains no completed measurements.

Requirement: NFR1 (common pages within 3 seconds under normal load); NFR7 (growth without redesign).

## Procedure

1. Start the seeded application using `node scripts/demo.mjs` from the project root.
2. Record browser/version, OS, hardware, seed size and date below.
3. Open browser developer tools, disable cache and use the Network panel.
4. For each page, measure navigation until its records finish loading. Record three runs and their median. API response time alone is not page-load time.
5. Test Overview, Rooms, Students, Mess menu and Fees with their authorised roles.
6. Record the student/room counts used. A small seeded run does not establish scalability or production capacity.

| Environment field | Actual value |
|---|---|
| Tester and date | Pending |
| OS/browser | Pending |
| CPU/RAM | Pending |
| Student/room counts | Pending |

| Page / role | Run 1 ms | Run 2 ms | Run 3 ms | Median ms | Within 3000 ms? | Evidence path |
|---|---|---|---|---|---|---|
| Overview / admin | Pending | Pending | Pending | Pending | Unexecuted | Pending |
| Rooms / warden | Pending | Pending | Pending | Pending | Unexecuted | Pending |
| Students / admin | Pending | Pending | Pending | Pending | Unexecuted | Pending |
| Mess menu / student | Pending | Pending | Pending | Pending | Unexecuted | Pending |
| Fees / student | Pending | Pending | Pending | Pending | Unexecuted | Pending |

## Conclusion

Record observed limits, failures and retest results after execution. Do not infer the 99% availability target from a short local test.
