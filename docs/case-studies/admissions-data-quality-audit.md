# Checking admissions records

## Project Summary
I compared applicant IDs, programme choices and eligibility across intake lists so registration staff could review conflicting entries before enrolment.

## Work Context
Federal University of Technology, Akure - Centre for Continuing Education · System Programmer / Head of the System Programmer’s Office · Mar. 2017 - Aug. 2023. I processed applications from several regions. A repeated name alone could not tell me whether two rows belonged to the same applicant.

## How I matched records
I compared applicant identifiers across intake lists, checked the programme and eligibility fields, and referred to the original application when entries disagreed. This gave registration staff a short list of applications to verify.

## Example check
In the sample, two rows can share an ID but list different programmes. The check keeps both rows visible until someone verifies the original choice.

## A closer look
Consider two forms with the same identifier. Spaces or a difference in letter case can be resolved on a working copy. If the programmes still differ, the original application is needed. A duplicate name alone is never enough to merge records.

## Related material
https://github.com/toughdave/scripting/tree/main/google-sheets/apps-script
