# Usage guide

Installation and startup: see `../README.md` in the source snapshot. All described sample records are synthetic.

## Administrator

Use Students to register a resident, then Users to manage staff access. Hostels and Rooms hold block, floor, capacity and optional year restrictions. Allotments assigns or vacates a bed. Fees creates hostel/mess/fine records and records payments against a selected fee. Reports shows occupancy, attendance counts, defaulters and leave decisions; Export CSV downloads the currently filtered report. Audit log shows recorded workflow events. Disabling an account invalidates existing sessions on the next API request.

## Warden

Filter Rooms by block, floor, bed count and vacancy. In Allotments, choose a student and a free room; the API validates capacity, gender and optional year restriction. Review Room changes and Leave approvals through their row actions. Only pending requests can be decided. Assign an open complaint to an active maintenance colleague. Publish notices through Notices. Approved leave becomes visible to security on the relevant date and reduces calendar-day mess charges.

## Student

Overview shows your room, dues, pending leave and unresolved complaints. My profile and My room show registered details. Room change submits a preferred available room and a reason; its status stays visible. Mess enrolment offers named plans with daily prices and an action to end your current enrolment. Mess menu can be filtered by date. Mess bills lists charges and rebates; Fees includes paid and remaining amounts. Submit a leave request with dates and track its decision. Report a repair through Complaints and follow its status. Mess feedback accepts one rating per meal per day. The Notices count highlights notices not yet opened on this browser.

## Mess manager

Menu saves a date/meal combination; saving it again updates that entry. Enrolments adds or ends a student's plan. Attendance chooses a student, date/meal entry and present/absent status; repeat submission updates the existing marking. Generate bills creates one bill per student/month and its linked fee. The total uses each enrolment period and approved leave plus extras. Feedback lists residents' ratings and comments.

## Security

Visitor log records an arrival and later its exit through the row action. Exited visitors cannot be exited again. Today's outpasses contains approved leave valid on the server's current date. Student selectors expose only resident name and registration reference, not guardian/contact data.

## Maintenance

Assigned complaints shows your own assignments. Mark resolved is available for in-progress work. Another colleague cannot resolve a complaint assigned to you.

## Common controls

Use the page's main button to open a form. Named selections replace manual ID entry. Required fields are marked with *. Cancel closes the form. Action forms are populated from the selected row. Filters apply when Apply filters is pressed; Reset clears them. Previous/Next changes record pages. Refresh reloads current records. Error messages explain validation or workflow conflicts; retry after correcting the details. Monetary amounts are INR, dates are displayed in the browser's locale, and statuses include text as well as color.

## Verification limit

These instructions describe the implemented UI and API contract. Automated API tests and production compilation passed. Interactive browser execution, responsive visual inspection and a user study remain unexecuted because browser/computer access was unavailable during preparation. Complete the demonstration checklist before claiming browser acceptance.
