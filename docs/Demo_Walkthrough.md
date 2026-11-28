# Final demonstration walkthrough

This is a script for a genuine live demonstration, not a claim that a video or presentation has been recorded. Setup and account details are in the source README.

1. Introduce HostelDesk, Group 4, Section D, the problem and the six operational roles. Explain that runtime sample records are synthetic.
2. Sign in as admin. Show Overview, register a new synthetic student, filter Rooms, and show reports and CSV export. Explain the UI color roles and status labels.
3. Sign in as warden. Allot the student to a matching vacant room. Attempt an invalid gender/year/full-room allocation and show the business error. Vacate a demo allocation or review the student's pending room change.
4. Sign in as student. Show My room, the named meal plans, bill and fee balance. Submit a future leave request and a maintenance complaint. Show a notice and the unread indicator.
5. Sign in as warden. Approve the leave and assign the complaint. Sign in as maintenance and resolve only the assigned complaint. Return to student and show the updated status.
6. Sign in as mess manager. Publish/update a meal, mark attendance twice to demonstrate idempotent marking, and generate a monthly bill for an enrolled student without an existing bill. Explain enrolled days, approved leave rebate and extras. Use a different month if the seed already created the selected bill.
7. Sign in as admin. Record partial and final payment on the linked fee. Show that the mess bill is now paid. Open Audit log and the defaulters report.
8. Sign in as security. Record a visitor entry and exit, then show today's approved outpasses.
9. Run the test suite, show the detailed test evidence and requirement matrix, and explain the database transaction/row-lock design.
10. State limitations: local API verification only during preparation; browser acceptance, cross-browser checks, deployment uptime/load measurements, team contribution confirmation and this live demonstration must be completed by the group. Payments are recorded externally; email/SMS, swaps, waiting list and online gateways are excluded.

The end-semester PDF specifies a final working demonstration but gives no final video duration or additional video folder. It also says five deliverables while explicitly describing three submission locations. The package follows those three locations and does not resubmit the mid-semester video.
