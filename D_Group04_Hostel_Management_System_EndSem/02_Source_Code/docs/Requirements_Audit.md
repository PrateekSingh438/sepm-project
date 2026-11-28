# Requirements audit

The final matrix is in 03_Testing/Requirements_Traceability.pdf.

| ID | Initial | Final | Implementation | Test evidence |
|---|---|---|---|---|
| FR1 | Incomplete: token role/account state could become stale; login source existed; runtime unrecorded. | Implemented; API verified; browser acceptance unexecuted | 02_Source_Code/backend/src/modules/auth/ | AUTH01, AUTH02, AUTH03, AUTH04, AUTH05, REG05, REG06, REG07 |
| FR2 | Incomplete: create/update API present; account list and usable UI edit workflow missing. | Implemented; API verified; browser acceptance unexecuted | 02_Source_Code/backend/src/modules/users/ | ACC01 |
| FR3 | Incomplete: room APIs present; hostel editing and UI room edits missing. | Implemented; API verified; browser acceptance unexecuted | 02_Source_Code/backend/src/modules/rooms/ | ROOM01, ROOM02, ROOM03 |
| FR4 | Incomplete: profile source present; own-profile endpoint/page and personal-detail editing missing. | Implemented; API verified; browser acceptance unexecuted | 02_Source_Code/backend/src/modules/students/ | PRIV01, STU01, PRIV02 |
| FR5 | Incomplete: hostel/vacancy API filters present; floor/capacity and UI filtering missing. | Implemented; API verified; browser acceptance unexecuted | 02_Source_Code/backend/src/modules/rooms/ | ROOM01, ROOM02, ROOM03 |
| FR6 | Implemented service present; full transaction/concurrency behavior unverified in supplied draft. | Implemented; API verified; browser acceptance unexecuted | 02_Source_Code/backend/src/modules/allotments/ | ALLOT01, ALLOT02, ALLOT03, REG01, REG02, REG08 |
| FR7 | Incomplete: gender rule present; optional year eligibility missing. | Implemented; API verified; browser acceptance unexecuted | 02_Source_Code/backend/src/modules/allotments/ | ROOM01, ROOM02, ALLOT01, ALLOT02, ROOM03, ALLOT03, REG01, REG02, REG08 |
| FR8 | Incomplete: request/decision source present; student-scoped change history missing. | Implemented; API verified; browser acceptance unexecuted | 02_Source_Code/backend/src/modules/allotments/ | CHANGE01, CHANGE02, CHANGE03 |
| FR9 | Incomplete: vacate API present; active-allotment list/vacate UI missing. | Implemented; API verified; browser acceptance unexecuted | 02_Source_Code/backend/src/modules/allotments/ | VACATE01 |
| FR10 | Implemented menu source present; runtime unverified in supplied draft. | Implemented; API verified; browser acceptance unexecuted | 02_Source_Code/backend/src/modules/mess/ | MENU01 |
| FR11 | Incomplete: enrolment source present; plan choices/lookup and dated-period handling needed completion. | Implemented; API verified; browser acceptance unexecuted | 02_Source_Code/backend/src/modules/mess/ | MESS01, MESS02, MESS03, MESS04 |
| FR12 | Implemented attendance source present; read/list interface and interaction verification missing. | Implemented; API verified; browser acceptance unexecuted | 02_Source_Code/backend/src/modules/mess/ | ATT01 |
| FR13 | Unverified: rebate logic present; database-backed date handling needed correction. | Implemented; API verified; browser acceptance unexecuted | 02_Source_Code/backend/src/modules/mess/ | LEAVE01, LEAVE02, BILL01, BILL02, UNIT01, UNIT02, UNIT03, UNIT04 |
| FR14 | Incomplete: billing date conversion and selection of only latest enrolment period needed correction. | Implemented; API verified; browser acceptance unexecuted | 02_Source_Code/backend/src/modules/mess/ | MESS01, MESS02, BILL01, BILL02, MESS03, MESS04, UNIT01, UNIT02, UNIT03, UNIT04 |
| FR15 | Incomplete: fee payment did not synchronise linked bill; precision handling needed validation. | Implemented; API verified; browser acceptance unexecuted | 02_Source_Code/backend/src/modules/fees/ | PAY01, PAY02, REG04, UNIT07, UNIT08 |
| FR16 | Implemented leave workflow source present; actual outcomes unrecorded in supplied draft. | Implemented; API verified; browser acceptance unexecuted | 02_Source_Code/backend/src/modules/leaves/ | LEAVE01, LEAVE02, OUT01, REG03, UNIT05, UNIT06 |
| FR17 | Implemented visitor workflow source present; actual outcomes unrecorded. | Implemented; API verified; browser acceptance unexecuted | 02_Source_Code/backend/src/modules/visitors/ | VIS01 |
| FR18 | Incomplete: missing-profile ownership guard and usable maintenance selection needed completion. | Implemented; API verified; browser acceptance unexecuted | 02_Source_Code/backend/src/modules/complaints/ | PRIV01, COMP01, PRIV02 |
| FR19 | Incomplete: notice publication source present; unread notification indicator missing. | Implemented; API verified; browser acceptance unexecuted | 02_Source_Code/backend/src/modules/notices/ | NOTICE01 |
| FR20 | Incomplete: feedback creation source present; listing and missing-profile guard needed completion. | Implemented; API verified; browser acceptance unexecuted | 02_Source_Code/backend/src/modules/mess/ | PRIV01, FB01, PRIV02 |
| FR21 | Incomplete: report API present; UI filters and CSV export missing. | Implemented; API verified; browser acceptance unexecuted | 02_Source_Code/backend/src/modules/reports/ | REPORT01 |
| NFR1 | Target specified; measured evidence not recorded | Partial: local API timings only; page-load target unverified | 02_Source_Code/frontend/src/ | See verification limit |
| NFR2 | Target specified; measured evidence not recorded | Auth/current role/inactive account assertions passed | 02_Source_Code/backend/src/ | AUTH01, AUTH02, AUTH03, AUTH04, AUTH05, REG05, REG06, REG07 |
| NFR3 | Target specified; measured evidence not recorded | Role/ownership and missing-profile assertions passed | 02_Source_Code/backend/src/ | PRIV01, COMP01, PRIV02 |
| NFR4 | Target specified; measured evidence not recorded | UI implemented; browser/user usability unexecuted | 02_Source_Code/frontend/src/ | DASH01 |
| NFR5 | Target specified; measured evidence not recorded | Transaction/concurrency and simulated recovery assertions passed | 02_Source_Code/backend/src/ | REC01, REC02, ALLOT01, ALLOT02, ALLOT03, CHANGE01, CHANGE02, CHANGE03, BILL01, BILL02, PAY01, PAY02 |
| NFR6 | Target specified; measured evidence not recorded | Unverified: no deployment uptime observation | 02_Source_Code/backend/src/ | See verification limit |
| NFR7 | Target specified; measured evidence not recorded | Partial: pagination passed; volume/load study unexecuted | 02_Source_Code/backend/src/ | PAGE01 |
| NFR8 | Target specified; measured evidence not recorded | Modular source, version history, build/lint/format verified | 02_Source_Code/backend/src/ | See verification limit |
| NFR9 | Target specified; measured evidence not recorded | Partial: Windows runtime/build passed; cross-browser/OS checks unexecuted | 02_Source_Code/frontend/src/ | See verification limit |
| NFR10 | Target specified; measured evidence not recorded | Audit persistence passed; retention policy not evaluated | 02_Source_Code/backend/src/ | VACATE01, PAY01, PAY02 |