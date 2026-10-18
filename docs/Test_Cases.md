# Test Cases

| ID | Feature | Input | Expected | Actual | Status |
|---|---|---|---|---|---|
| UNIT-MESS-01 | Full-month mess bill | January, 31 enrolled days, rate 100 | 31 billable days; total 3100 | Covered by unit test | Not run |
| UNIT-MESS-02 | Leave rebate | February 2024, four covered leave days, rate 80, extras 5 | 25 billable days; rebate 320; total 2005 | Covered by unit test | Not run |
| UNIT-MESS-03 | Mid-month enrolment | September 15–20, rate 20 | 6 billable days; total 120 | Covered by unit test | Not run |
| UNIT-MESS-04 | No enrolment | Missing start date | 0 enrolled and billable days; total 0 | Covered by unit test | Not run |
| UNIT-LEAVE-01 | Leave date validation | Past start or reversed date range | Validation error | Covered by unit test | Not run |
| UNIT-LEAVE-02 | Leave overlap | Inclusive overlap with pending/approved request | Overlap detected | Covered by unit test | Not run |
| UNIT-FEE-01 | Payment amount | Positive partial payment within balance | Accepted | Covered by unit test | Not run |
| UNIT-FEE-02 | Payment amount | Zero or amount above balance | Rejected | Covered by unit test | Not run |
| INT-AUTH-01 | Login | Valid email and password | 200 with access token and public user | Covered by integration test | Not run |
| INT-AUTH-02 | Login | Incorrect password | 401 | Covered by integration test | Not run |
| INT-AUTH-03 | Role access | Student requests room administration | 403 | Covered by integration test | Not run |
| INT-ROOM-01 | Room allotment | Matching student and available room | Allotment created and occupancy incremented | Covered by integration test | Not run |
| INT-ROOM-02 | Duplicate allotment | Student already has an active room | 409 | Covered by integration test | Not run |
| INT-ROOM-03 | Room capacity | Room at capacity | 409 | Covered by integration test | Not run |
| INT-ROOM-04 | Room gender | Female student requests a male hostel room | 409 | Covered by integration test | Not run |
| INT-LEAVE-01 | Leave workflow | Submit overlapping date range and decide request | Overlap returns 409; warden decision succeeds | Covered by integration test | Not run |
| INT-FEE-01 | Payment workflow | Partial, over, and exact remaining balance | Overpayment returns 409; fee becomes paid | Covered by integration test | Not run |

Run the integration cases against a disposable PostgreSQL database configured with `DATABASE_URL_TEST`. The test suite creates and removes its own login fixture.
