# David On Cloud - Projects (Markdown)
> Project portfolio in Markdown format for AI agents and lightweight text processing workflows.

## Source of Truth
- [Projects JSON](https://davidoncloud.com/js/projects.json): Canonical project content managed through CMS data files.

## From a support email to a resolved ticket
- Category: support
- Work type: Employer project
- Work period: Sept 2025 – Sept 2026
- Updated: 2026-12-21
- Tags: Ticket triage, Email integration, Incident support, Kanban
- Deliverable Link: [Read the case notes](docs/case-studies/support-ticket-workflow.md)
- Page: https://davidoncloud.com/projects/support-ticket-workflow.html

### Project Summary
I built and ran a support queue at Anchor Coaching. Incoming emails became tickets with a priority, an owner and a conversation that staff could follow through to resolution.

### Technical Notes
- Work Context: Anchor Coaching · IT Application/Production Support Analyst · Sept. 2025 - Sept. 2026. A customer could reply by email while another staff member picked up the request. I wanted the next person to see the original question, the replies and who was responsible for the next step.
- Running the queue: I connected incoming email to the ticket system and built list and board views. I used priority, unread replies and time waiting to decide what needed attention, then assigned the work and tracked its status.
- How it works: The ticket keeps the conversation together during a handover. When a coach proposes a reply, staff can review it before it goes out. A pending ticket stays visible until the work is complete.

### Results and Impact
- **Intake**: Email (The request starts a ticket)
- **Triage**: Owner (Priority and next action stay visible)
- **Reply**: Review (Staff check a coach’s draft before sending)

## Tracking exam scores from each department
- Category: automation
- Work type: Employer project
- Work period: FUTA 2017–2023
- Updated: 2026-12-21
- Tags: SharePoint Online, Power Automate, Teams, Excel
- Deliverable Link: [Read the case notes](docs/case-studies/department-score-submissions.md)
- Page: https://davidoncloud.com/projects/department-score-submissions.html

### Project Summary
I set up a SharePoint library for departmental score sheets. Power Automate notified the team when a file was ready and asked the sender to correct missing details.

### Technical Notes
- Work Context: Federal University of Technology, Akure - Centre for Continuing Education · System Programmer / Head of the System Programmer’s Office · Mar. 2017 - Aug. 2023. Departments emailed raw scores to the Centre. When several versions of a spreadsheet arrived, the results team had to work out which file to process and who still owed a submission.
- Checking each upload: I created a SharePoint Online library for Excel and CSV files. I required the department, course, semester and status, and set up file naming, version history and views for outstanding departments.
- How it works: When the required details are complete, the flow marks the file as received and posts a link in Teams. If a field is missing, it emails the uploader for a correction. Academic staff still review the marks.

### Results and Impact
- **File history**: SharePoint (Keep revisions with the submission)
- **Correction**: Email (Tell the sender which details are missing)
- **Handover**: Teams (Link staff to the received file)

## Why a coach invitation failed in testing
- Category: support
- Work type: Local end-to-end test
- Work period: Anchor Coaching · April 2026
- Updated: 2026-12-21
- Tags: Application support, End-to-end testing, Database validation
- Deliverable Link: [Read the case notes](docs/case-studies/coach-invitation-onboarding.md)
- Page: https://davidoncloud.com/projects/coach-invitation-onboarding.html

### Project Summary
In a local end-to-end test, I traced a failed coach invitation to a missing time zone. I fixed the default and database constraint, then verified the saved profile and package.

### Technical Notes
- Work Context: Anchor Coaching · IT Application/Production Support Analyst · Sept. 2025 - Sept. 2026. During a local browser test, a coach could open an invitation and fill in the form, but the application failed to finish creating the account.
- Tracing the failure: I compared the submitted fields with the database requirements. The database required a time zone and the invitation form omitted it. I adjusted the application default and the database constraint together.
- What I verified: I repeated the invitation in the local test environment, verified that both user and profile records existed, then opened the profile and confirmed the selected package appeared.

### Results and Impact
- **Missing field**: Form (No time zone supplied)
- **Record check**: Database (User and profile saved)
- **Retest**: Profile (Selected package visible)

## Deploying Windows laptops for staff
- Category: systems
- Work type: Employer work
- Work period: FUTA
- Updated: 2026-12-21
- Tags: Windows Autopilot, Microsoft Intune, Device deployment, Staff support
- Deliverable Link: [Read the case notes](docs/case-studies/staff-laptop-deployment.md)
- Page: https://davidoncloud.com/projects/staff-laptop-deployment.html

### Project Summary
I deployed staff laptops at FUTA with Windows Autopilot and Microsoft Intune. This example shows how I would check a device before handing it to a staff member.

### Technical Notes
- Work Context: Federal University of Technology, Akure - Centre for Continuing Education · System Programmer / Head of the System Programmer’s Office. I set up Windows laptops for staff at the Centre.
- Setting up a laptop: I used Windows Autopilot for the initial setup and Intune to manage each laptop. Before handover, I want to know whether the staff member can sign in and open the apps they need.
- Example check: I would confirm the laptop appears in Intune and ask the staff member to open a work application. If access failed, I would check the device and the account separately.

### Results and Impact
- **Provisioning**: Autopilot (Initial Windows setup)
- **Management**: Intune (Device enrolment)
- **Example check**: Handover (Open a work application)

## When two clients book the same slot
- Category: support
- Work type: Employer project
- Work period: Sept 2025 – Sept 2026
- Updated: 2026-12-21
- Tags: Databases, PostgreSQL, Scheduling, Data Integrity, Automated Testing
- Deliverable Link: [Read the case notes](docs/case-studies/booking-conflict-prevention-postgresql.md)
- Page: https://davidoncloud.com/projects/booking-conflict-prevention-postgresql.html

### Project Summary
Two clients could both request the same opening before either booking was saved. I moved the overlap check into PostgreSQL so only one active booking could take that time.

### Technical Notes
- Work Context: Anchor Coaching · IT Application/Production Support Analyst · Sept. 2025 - Sept. 2026. I traced the gap between checking a coach’s availability and saving a booking. A second request could pass the check while the first was still being saved.
- Moving the check into the database: I added a PostgreSQL exclusion constraint on the coach and the session time range. It checks each write, including sessions that overlap by only a few minutes.
- What I verified: I tested two simultaneous requests and checked the boundary between sessions. A coach can take another booking as soon as the previous session ends. Different coaches can still work at the same time.

### Results and Impact
- **Booking safeguard**: PostgreSQL (Check overlaps in the booking table)
- **Request testing**: Concurrent (Two attempts for the same coach)

## Checking coaching payments and payouts
- Category: support
- Work type: Employer project
- Work period: Sept 2025 – Sept 2026
- Updated: 2026-12-21
- Tags: Payments, Stripe, Reconciliation, Financial Controls, Data Validation
- Deliverable Link: [Read the case notes](docs/case-studies/stripe-payment-reconciliation-coaching-platform.md)
- Page: https://davidoncloud.com/projects/stripe-payment-reconciliation-coaching-platform.html

### Project Summary
I traced a coaching payment from checkout to payout and compared the expected fee with Stripe’s deduction so support could explain a difference.

### Technical Notes
- Work Context: Anchor Coaching · IT Application/Production Support Analyst · Sept. 2025 - Sept. 2026. A checkout receipt showed what a client paid. To explain the amount available to the coach, I needed to follow the charge through the processor’s balance entry.
- Following the money: I kept the expected fee and the actual deduction on the payment record. I used the payment reference to connect the session, charge and payout, then recorded the difference in the accounting journal.
- How it works: A support analyst can look up the original session and compare the two fees in the same currency. That narrows the investigation to a specific payment before anyone changes a payout.

### Results and Impact
- **Fees checked**: Stripe (Expected and deducted amounts)
- **Payment tracing**: Payouts (Charge through to coach payout)

## A guide for each coaching role
- Category: support
- Work type: Employer project
- Work period: Sept 2025 – Sept 2026
- Updated: 2026-12-21
- Tags: Documentation, CI/CD, GitHub Actions, Technical Writing, Quality Assurance
- Deliverable Link: [Read the case notes](docs/case-studies/role-based-documentation-system.md)
- Page: https://davidoncloud.com/projects/role-based-documentation-system.html

### Project Summary
I wrote 127+ chapters for four roles and added automated link checks. Clients, coaches and administrators can follow instructions that match their own screens.

### Technical Notes
- Work Context: Anchor Coaching · IT Application/Production Support Analyst · Sept. 2025 - Sept. 2026. Clients, staff coaches, independent coaches and administrators each see different controls. A shared set of steps could send someone looking for a button their account could never show.
- Writing for each reader: I organized the guides by role and task. I described the starting screen, what the reader could do there and how to recognize a successful result.
- How it works: I added automated link checks in GitHub Actions so a change to a chapter can flag broken references before publication. A separate walkthrough checks that the instructions still fit the reader’s role.

### Results and Impact
- **Guide chapters**: 127+ (Instructions by role)
- **Link checks**: CI (Broken links flagged before release)

## When an automated test rejects a valid answer
- Category: ai
- Work type: Employer work · Private material
- Work period: Dec 2025 – July 2026
- Updated: 2026-12-21
- Tags: AI Evaluation, Data Validation, Python, Quality Analysis, Technical Review
- Deliverable Link: [Read the case notes](docs/case-studies/rubric-unit-test-validity-analysis.md)
- Page: https://davidoncloud.com/projects/rubric-unit-test-validity-analysis.html

### Project Summary
I reviewed tests and scoring rules for AI responses. I flagged tests that rejected valid approaches and identified decisions that needed a human reviewer.

### Technical Notes
- Work Context: Outlier · AI Training Data Scientist / Data Analyst · Dec. 2025 - July 2026. An answer can meet the written requirement and still fail a test that assumes one specific solution.
- Reviewing the test: I compared each check with the written task. I flagged tests that assumed a particular solution, checked their own output or gave a minor requirement too much weight.
- Example check: This example separates a result that can be measured automatically from a judgment about clarity. It uses a made-up task to keep the original material private.

### Results and Impact
- **Scoring criteria**: Rubrics (Ambiguous requirements flagged)
- **Solution checks**: Tests (Valid alternative answers reviewed)

## Running this portfolio
- Category: systems
- Work type: Personal project
- Work period: 2025–2026
- Updated: 2026-12-21
- Tags: Web operations, DNS, Decap CMS, GitHub, Vercel
- Deliverable Link: [Read the case notes](docs/case-studies/portfolio-web-operations-domain-administration.md)
- Page: https://davidoncloud.com/projects/portfolio-web-operations-domain-administration.html

### Project Summary
I manage this site’s publishing and domain setup. My release checks catch broken project links, missing images and outdated résumé downloads.

### Technical Notes
- Work Context: Personal portfolio, 2025–2026. I maintain this site from the content editor through to the public pages. A change to one project can affect its gallery card, case page and links from the homepage.
- Release checks: I regenerate the pages and check that the sitemap, images and résumé match the reviewed build. A short test from the homepage to the case and back catches broken navigation that a file check can miss.
- How it works: Decap CMS stores edits in GitHub. Vercel serves the generated site. I manage DNS and mail forwarding through Porkbun, separately from website releases.

### Results and Impact
- **Content management**: Decap (Website text and project data)
- **Revision history**: GitHub (Tracked changes to the site)
- **Site hosting**: Vercel (Static production build)
- **Domain records**: DNS (Routing and mail forwarding)

## Restoring connectivity on a Cisco switch
- Category: networking
- Work type: Home lab
- Work period: Personal practice
- Updated: 2026-12-21
- Tags: Cisco Catalyst 3850, VLAN, DHCP, ICMP, Troubleshooting
- Deliverable Link: [Read the case notes](docs/case-studies/cisco-catalyst-3850-troubleshooting-phase-1.md)
- Page: https://davidoncloud.com/projects/cisco-catalyst-3850-troubleshooting-lab.html

### Project Summary
In my Catalyst 3850 lab, I corrected a switch interface address and brought VLAN 30 back up. I retested the connection after each change.

### Technical Notes
- Work Context: Personal home lab. I recreated several connection faults with two endpoints and my own Catalyst 3850. I had taught the same approach at Pures College: narrow down the problem before changing switch settings.
- Checking the endpoints: A failed ping gave me a symptom. I checked the host firewall and adapter sharing. Adjusting the firewall’s ICMP policy restored communication between the host and the switch.
- In the lab: In the physical lab, I corrected the VLAN 1 interface address to match the active subnet, brought VLAN 30 back up and checked DHCP bindings for conflicts with manual assignments. I repeated the original test after each change.

### Results and Impact
- **Cisco Catalyst**: 3850 (Hands-on switch diagnostics)
- **Traffic restored**: VLAN 30 (Brought the VLAN back up)
- **Lease conflicts**: DHCP (Checked conflicting bindings)

## Tracking exam readiness against deadlines
- Category: data
- Work type: Employer work · Example uses sample data
- Work period: FUTA 2017–2023 · Example 2026
- Updated: 2026-12-23
- Tags: Exam operations, Python, CSV, SLA tracking
- Deliverable Link: [Read the case notes](docs/case-studies/exam-operations-sla-tracker.md)
- Page: https://davidoncloud.com/projects/exam-operations-sla-tracker.html
- PDF: [Download PDF](https://davidoncloud.com/docs/case-studies/exam-operations-sla-tracker.pdf)

### Project Summary
I coordinated exam checks across staff and equipment. The sample report shows which tasks are overdue or due soon.

### Technical Notes
- Work Context: Federal University of Technology, Akure - Centre for Continuing Education · System Programmer / Head of the System Programmer’s Office · Mar. 2017 - Aug. 2023. I supervised a team of three. Before each sitting, I had to account for equipment and check that staff could monitor the exam from the hall.
- What could delay a sitting: A tablet could be on site while its camera feed was unavailable. I managed prepaid mobile data for monitoring and kept a second carrier on standby.
- Example check: The Python script checks each task’s status and due date. It lists overdue tasks and those due within two days. On 8 April 2025, the sample contains 23 overdue tasks and 10 due soon.

### Results and Impact
- **Readiness review**: SLA (Outstanding checks by deadline)
- **Warning window**: 2 days (Open tasks due soon)
- **Follow-up**: Closure (Rechecked the original issue)

## From a results backlog to same-day processing
- Category: data
- Work type: Employer project
- Work period: 2017–2023
- Updated: 2026-12-21
- Tags: Gradent, Excel, CSV imports, SQL, Record reconciliation
- Deliverable Link: [Read the case notes](docs/case-studies/student-records-reconciliation-hub.md)
- Page: https://davidoncloud.com/projects/student-records-reconciliation-hub.html
- PDF: [Download PDF](https://davidoncloud.com/docs/case-studies/student-records-reconciliation-hub.pdf)

### Project Summary
I built Gradent to replace SMARTY, our command-line grading system. Staff could import marks from spreadsheets, cutting results processing from three to five days to the same day.

### Technical Notes
- Work Context: Federal University of Technology, Akure - Centre for Continuing Education · System Programmer / Head of the System Programmer’s Office · Mar. 2017 - Aug. 2023. Staff retyped names, scores and grades from paper. I mapped the handoffs, showed Centre leaders where the delays arose and persuaded them to require electronic files alongside the paper copies.
- How Gradent worked: I built a graphical application that imported Excel or CSV scores, calculated grades and grade point averages, and produced graduating lists. I kept the printed layout familiar. The change saved about 200 hours a year.
- Example check: The linked Python script demonstrates a separate student ID check with sample data. It runs independently of Gradent.

### Results and Impact
- **Student records**: 800+ (Validated per academic cycle)
- **Results turnaround**: Same day (Previously three to five days)
- **Hours saved per year**: About 200 (Imported scores directly from files)

## Reviewing results before publication
- Category: data
- Work type: Employer work · Example uses sample data
- Work period: FUTA 2017–2023 · Example 2026
- Updated: 2026-12-21
- Tags: SQL, Excel, Power BI, Results reporting
- Deliverable Link: [Read the case notes](docs/case-studies/academic-results-analytics-dashboard.md)
- Page: https://davidoncloud.com/projects/academic-results-analytics-dashboard.html
- PDF: [Download PDF](https://davidoncloud.com/docs/case-studies/academic-results-analytics-dashboard.pdf)

### Project Summary
A blank mark and a recorded zero mean different things. I checked the source spreadsheets with academic staff before releasing results.

### Technical Notes
- Work Context: Federal University of Technology, Akure - Centre for Continuing Education · System Programmer / Head of the System Programmer’s Office · Mar. 2017 - Aug. 2023. I asked academic staff what they needed from each results report, then checked their source spreadsheets for gaps and conflicting marks.
- How I checked the figures: I used SQL and Excel to trace exceptions back to individual records. I took questionable entries to the academic staff, who made the grading decisions. I corrected confirmed errors before preparing the report.
- Example check: The sample review separates missing marks, out-of-range scores and registrations without a matching result. It shows why a missing score needs investigation before it enters a course average.

### Results and Impact
- **Record checks**: SQL (Missing marks and registrations)
- **Review lists**: Excel (Exceptions grouped by course)
- **Results review**: Power BI (Course and cohort comparisons)

## Checking a recurring report
- Category: automation
- Work type: Employer work · Example uses sample data
- Work period: FUTA 2017–2023 · Sample 2026
- Updated: 2026-12-21
- Tags: Python, SQL, Data validation, Reporting
- Deliverable Link: [Read the case notes](docs/case-studies/operational-reporting-automation-pipeline.md)
- Page: https://davidoncloud.com/projects/operational-reporting-automation-pipeline.html
- PDF: [Download PDF](https://davidoncloud.com/docs/case-studies/operational-reporting-automation-pipeline.pdf)

### Project Summary
I delivered 250+ reports per academic or program cycle. I used Python and SQL to prepare the data and checked discrepancies before handover.

### Technical Notes
- Work Context: Federal University of Technology, Akure - Centre for Continuing Education · System Programmer / Head of the System Programmer’s Office · Mar. 2017 - Aug. 2023. I prepared data checks and summaries for Centre leadership. The report count covers my work across the Centre.
- Checking the data: I followed up on missing or inconsistent entries with the staff who supplied them.
- Example check: The sample Python script keeps the first row per key. I check the output for blank fields and invalid dates even after a successful run.

### Results and Impact
- **Reports delivered**: 250+ (Per academic or program cycle at FUTA)
- **Sample pipeline**: Python (Keeps the first row per key)
- **Exceptions**: Review (Check missing fields and invalid dates)

## Checking admissions records
- Category: data
- Work type: Employer work · Example uses sample data
- Work period: FUTA 2017–2023 · Example 2026
- Updated: 2026-12-23
- Tags: Excel, Google Sheets, SQL, Admissions, Data validation
- Deliverable Link: [Read the case notes](docs/case-studies/admissions-data-quality-audit.md)
- Page: https://davidoncloud.com/projects/admissions-data-quality-audit.html
- PDF: [Download PDF](https://davidoncloud.com/docs/case-studies/admissions-data-quality-audit.pdf)

### Project Summary
I compared applicant IDs, program choices and eligibility across intake lists so registration staff could review conflicting entries before enrolment.

### Technical Notes
- Work Context: Federal University of Technology, Akure - Centre for Continuing Education · System Programmer / Head of the System Programmer’s Office · Mar. 2017 - Aug. 2023. I processed applications from several regions. A repeated name alone could not tell me whether two rows belonged to the same applicant.
- How I matched records: I compared applicant identifiers across intake lists, checked the program and eligibility fields, and referred to the original application when entries disagreed. This gave registration staff a short list of applications to verify.
- Example check: Two sample rows share an ID but have different email addresses. I would keep both visible until someone checks the original application.

### Results and Impact
- **Record matching**: IDs (Duplicates and missing identifiers)
- **List comparison**: Intakes (Conflicting program choices)
- **Eligibility checks**: Review (Original rows retained for follow-up)

## Preparing and recovering exam equipment
- Category: systems
- Work type: Employer work
- Work period: 2017–2023
- Updated: 2026-12-21
- Tags: Exam operations, Device setup, CCTV, Inventory
- Deliverable Link: [Read the case notes](docs/case-studies/operational-readiness-checks.md)
- Page: https://davidoncloud.com/projects/operational-readiness-checks.html

### Project Summary
I prepared laptops, biometric readers and CCTV tablets for exam sittings, then recovered the equipment and reconciled the inventory after each session.

### Technical Notes
- Work Context: Federal University of Technology, Akure - Centre for Continuing Education · System Programmer / Head of the System Programmer’s Office · Mar. 2017 - Aug. 2023. I tracked the kit issued for each sitting and moved it between the office and exam hall. I installed the monitoring app on tablets so invigilators could watch the live camera feeds.
- After each sitting: I collected the equipment, retrieved the recordings and verification files, and prepared the final inventory and technical report. I kept maintenance logs to help diagnose recurring faults.
- Example check: The checklist follows a staff member from sign-in to a device test inside the exam application. After a repair, it calls for repeating the original task.

### Results and Impact
- **Equipment issued**: Setup (Laptops, readers and tablets)
- **Hall checks**: Monitoring (Live camera feeds for invigilators)
- **Inventory**: Return (Equipment and files accounted for)

## Finding a VLAN mismatch
- Category: networking
- Work type: Teaching lab
- Work period: 2024–2025
- Updated: 2026-12-21
- Tags: VLAN, TCP/IP, IP Addressing, Switching, Routing
- Deliverable Link: [Read the case notes](docs/case-studies/vlan-ip-addressing-lab.md)
- Page: https://davidoncloud.com/projects/vlan-ip-addressing-lab.html

### Project Summary
I showed students how two computers with valid IP addresses could share a switch and still be unable to reach each other.

### Technical Notes
- Work Context: Pures College of Technology · IT Systems Support and Computer Instructor · Jan. 2024 - Aug. 2025. I taught students to follow a connection from the workstation through its switch port to the gateway.
- Finding the mismatch: We compared each computer’s IP address and subnet mask with the lab plan, then checked which VLAN its access port belonged to. A correct address could hide a port assigned to the wrong network.
- In the lab: The exercise starts with two devices on the same VLAN. If traffic crosses switches, students check that the trunk carries that VLAN. They repeat the local test before trying the gateway and a destination on another network.

### Results and Impact
- **Access ports**: VLAN (Checked network membership)
- **Switch links**: Trunk (Verified allowed VLANs)
- **Reachability**: Gateway (Tested local traffic first)

## Resetting an Active Directory lab
- Category: systems
- Work type: Teaching lab
- Work period: 2024–2025
- Updated: 2026-12-21
- Tags: Windows Server, Active Directory, DNS, VMware, VirtualBox
- Deliverable Link: [Read the case notes](docs/case-studies/virtual-lab-deployment-active-directory.md)
- Page: https://davidoncloud.com/projects/virtual-lab-deployment-active-directory.html

### Project Summary
I built Windows Server and client labs that I could reset between classes, so students could practise joining a domain and testing account permissions.

### Technical Notes
- Work Context: Pures College of Technology · IT Systems Support and Computer Instructor · Jan. 2024 - Aug. 2025. I set up Windows Server and client virtual machines in VMware and VirtualBox for Active Directory exercises.
- Preparing a class: I checked virtual network settings and DNS before testing the domain join. A client could reach the server by IP address and still fail to find the domain if it queried the wrong DNS server.
- In the lab: I signed in with a standard test account and checked the permissions its group should have. I used the saved baseline to reset the machines and repeated those checks before the next class.

### Results and Impact
- **Repeatable setup**: Windows (Server and client images)
- **Access exercises**: AD (Domain joins and permissions)
- **Lab preparation**: Reset (Restored the starting configuration)

## Verifying students at exam check-in
- Category: systems
- Work type: Employer work
- Work period: 2017–2023
- Updated: 2026-12-23
- Tags: Biometrics, ID cards, Exam operations, Attendance
- Deliverable Link: [Read the case notes](docs/case-studies/examination-integrity-monitoring.md)
- Page: https://davidoncloud.com/projects/examination-integrity-monitoring.html

### Project Summary
I designed and shipped biometric registration software, brought ID card production in-house and checked exam attendance against the scripts handed in.

### Technical Notes
- Work Context: Federal University of Technology, Akure - Centre for Continuing Education · System Programmer / Head of the System Programmer’s Office · Mar. 2017 - Aug. 2023. I built and operated the software used to register students and verify them at the exam hall. I captured fingerprints and photos at enrolment. We used the software to verify students before they entered the hall.
- From enrolment to exam day: I used the enrolment photos to design, print and laminate ID cards in our office, taking over work previously outsourced. After each sitting I compared the number of submitted answer scripts with the number of students verified online.
- Example check: The walkthrough uses a test case to distinguish a faulty reader from an identity mismatch that needs staff review. It contains no student records.

### Results and Impact
- **Registration**: Enrolment (Captured fingerprints and photos)
- **Identity verification**: Check-in (Flagged mismatches for review)
- **Attendance checks**: Review (Compared script and attendance totals)

## Testing an academic systems change
- Category: systems
- Work type: Employer work
- Work period: 2017–2023
- Updated: 2026-12-21
- Tags: Documentation, QA Support, Implementation, Process Improvement, Change Management
- Deliverable Link: [Read the case notes](docs/case-studies/systems-implementation-qa-playbooks.md)
- Page: https://davidoncloud.com/projects/systems-implementation-qa-playbooks.html

### Project Summary
I worked with central IT on registration and results changes. This example follows one student record from registration through to the published result.

### Technical Notes
- Work Context: Federal University of Technology, Akure - Centre for Continuing Education · System Programmer / Head of the System Programmer’s Office · Mar. 2017 - Aug. 2023. The admissions, registration and exam systems my team supported served 4,000+ cumulative users over the years. I brought the Centre’s requirements to the university’s central IT department.
- What I checked: After importing results, I checked that individual marks still belonged to the right registrations. A matching total alone could miss a mark assigned to the wrong student.
- Example check: The checklist pairs expected and observed results for user acceptance testing (UAT). It records discrepancies, who will review them and when to stop or roll back a release.

### Results and Impact
- **Example acceptance check**: UAT (Compare expected and observed values)
- **Example sign-off check**: Release (Compare totals before sign-off)
- **Example recovery plan**: Rollback (Record when to stop a release)

## Tracing a route between lab networks
- Category: networking
- Work type: Teaching lab
- Work period: 2024–2025
- Updated: 2026-12-21
- Tags: Routing, VPN Basics, TCP/IP, Troubleshooting, Network Design
- Deliverable Link: [Read the case notes](docs/case-studies/routing-vpn-basics-lab.md)
- Page: https://davidoncloud.com/projects/routing-vpn-basics-lab.html

### Project Summary
I taught students to trace traffic in both directions across simulated networks and spot why a request could reach a site without a reply getting back.

### Technical Notes
- Work Context: Pures College of Technology · IT Systems Support and Computer Instructor · Jan. 2024 - Aug. 2025. I used a simulated network to teach students how to separate a local connection fault from a routing problem between sites.
- Following the reply: We checked the client address and local gateway first. Then we traced the route to the remote network and looked for a path back to the original subnet. A missing return route can make a reachable device appear offline.
- In the lab: In the VPN exercise, students check the simulated tunnel’s status and which networks it includes. They repeat the connection test in both directions.

### Results and Impact
- **Network paths**: Routing (Forward and return checks)
- **Lab tunnel**: VPN (Checked included networks)
- **Gateway tests**: Local (Confirmed connectivity before tunnel tests)

## Separating DNS and DHCP faults
- Category: networking
- Work type: Teaching lab
- Work period: 2024–2025
- Updated: 2026-12-21
- Tags: DNS, DHCP, Windows, Linux, Network Services
- Deliverable Link: [Read the case notes](docs/case-studies/dns-dhcp-services-lab.md)
- Page: https://davidoncloud.com/projects/dns-dhcp-services-lab.html

### Project Summary
I set up a lab where students used a failed page load to work out whether a computer had lost its network settings or could not look up a name.

### Technical Notes
- Work Context: Pures College of Technology · IT Systems Support and Computer Instructor · Jan. 2024 - Aug. 2025. I used a browser error to show students how two different network faults can produce the same symptom.
- Checking the address: We looked at the client’s DHCP lease and compared its IP address, gateway and DNS server with a working computer on the same network.
- In the lab: Students test a known host by IP address, then ask the configured DNS server to resolve its name. If the address works but the lookup fails, they check the resolver settings and repeat the original request in the browser.

### Results and Impact
- **Client lease**: DHCP (Checked address and gateway)
- **Name resolution**: DNS (Verified resolver settings)
- **Service recovery**: Retest (Compared address and hostname access)

## Writing guides for staff and students
- Category: systems
- Work type: Employer work
- Work period: 2017–2023 and 2024–2025
- Updated: 2026-12-21
- Tags: Documentation, End-User Training, Stakeholder Communication, Process Improvement, Knowledge Base
- Deliverable Link: [Read the case notes](docs/case-studies/technical-documentation-end-user-training.md)
- Page: https://davidoncloud.com/projects/technical-documentation-end-user-training.html

### Project Summary
I developed lab materials for other instructors at Pures and wrote operating procedures at FUTA. Each guide showed readers how to check their own progress.

### Technical Notes
- Work Context: FUTA (2017–2023) and Pures College of Technology (2024–2025). At FUTA, I documented operating procedures and kept maintenance logs. At Pures, I developed materials other instructors could use when learners got stuck during a practical exercise.
- How I taught the task: I identified the point where learners lost their way, broke it into smaller steps and demonstrated what they should see. I then supported them as they practised. I delivered training both online and in person.
- How it works: The guide format starts with the account or setup a reader needs. Each step includes the expected result and what to try if it differs.

### Results and Impact
- **Getting started**: Setup (Required account and initial state)
- **User guidance**: Steps (Expected result at each step)
- **Recovery**: Help (Next action if a step fails)

## When a compliant Mac keeps asking for sign-in
- Category: systems
- Work type: Employer work
- Work period: FUTA 2021–2023
- Updated: 2026-12-23
- Tags: macOS, Microsoft Intune, Microsoft Entra ID, Single sign-on, Microsoft 365
- Deliverable Link: [Read the case notes](docs/case-studies/systems-support-troubleshooting.md)
- Page: https://davidoncloud.com/projects/systems-support-troubleshooting.html

### Project Summary
At FUTA, Macs kept asking users to sign in even though Intune showed the devices as compliant. I helped restore access to Outlook and Teams.

### Technical Notes
- Work Context: During my final two years at FUTA’s Centre for Continuing Education (2021–2023), I administered Microsoft Intune for Macs. After a policy change, some Macs appeared compliant in Intune while the sign-in check still treated them as unregistered.
- Restoring access: I deployed the Microsoft Enterprise SSO plug-in through Intune and helped affected users re-register their Macs in Company Portal.
- What I verified: I checked that Microsoft Entra ID recognized the devices and that the sign-in policy passed. I then confirmed that users could open Outlook and Teams.

### Results and Impact
- **Device check**: Intune (Compliance confirmed)
- **Registration**: Entra ID (Device recognized at sign-in)
- **Access restored**: Outlook & Teams (Users could sign in again)

## A Secured System for Internet Enabled Host Devices
- Category: systems
- Work type: Publication
- Work period: 2020
- Updated: 2026-12-23
- Tags: Cybersecurity, Access Control, ECDH, IoT Security, Security Research
- Deliverable Link: [Read the study (DOI)](https://doi.org/10.5539/nct.v5n1p26)
- Page: https://davidoncloud.com/projects/secured-system-internet-enabled-host-devices.html
- PDF: [Download PDF](https://davidoncloud.com/docs/A-Secured-System-for-Internet-Enabled-Host-Devices.pdf)

### Project Summary
I co-authored a study of how a smartphone could control selected computers while an administrator limited the commands it could send.

### Technical Notes
- Work Context: Published on 6 February 2020 in Network and Communication Technologies. My co-authors and I studied how to give a remote device access to a computer while keeping control over what it could do.
- The prototype: In TetherRemote, a smartphone and a client computer each paired with a server. An administrator could then assign specific computers to the phone.
- Access decisions: Our model paired a device identifier with an access right. The administrator could limit which commands a controller could send to an assigned computer.
- Published work: Aderonke F. Thompson, Oghenerukevwe E. Oyinloye, Matthew T. David and Boniface K. Alese (2020). Network and Communication Technologies, 5(1), 26–36. The linked PDF is the original article, shared unchanged under CC BY 4.0.

### Results and Impact
- **Publication**: 2020 (Network and Communication Technologies)
- **Permissions**: Access (Host control of remote access)
- **Research system**: Prototype (Device dashboard and feedback)
