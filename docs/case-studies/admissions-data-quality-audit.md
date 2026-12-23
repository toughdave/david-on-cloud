# Checking admissions records

## Project Summary
I compared applicant IDs, programme choices and eligibility across intake lists so registration staff could review conflicting entries before enrolment.

## Work Context
Federal University of Technology, Akure - Centre for Continuing Education · System Programmer / Head of the System Programmer’s Office · Mar. 2017 - Aug. 2023. I processed applications from several regions. A repeated name alone could not tell me whether two rows belonged to the same applicant.

## How I matched records
I compared applicant identifiers across intake lists, checked the programme and eligibility fields, and referred to the original application when entries disagreed. This gave registration staff a short list of applications to verify.

## Example check
Two sample rows share an ID but have different email addresses. I would keep both visible until someone checks the original application.

## A closer look
Consider two forms with the same identifier. Spaces or a difference in letter case can be resolved on a working copy. If the programmes still differ, the original application is needed. A duplicate name alone is never enough to merge records.

## Related material
https://github.com/toughdave/scripting/blob/655cad9caaec8a189531f9f93d35b55955d9320d/data/sample/student_records_source.csv
