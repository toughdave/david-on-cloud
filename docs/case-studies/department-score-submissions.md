# Tracking exam scores from each department

## Project Summary
I set up a SharePoint library for departmental score sheets. Power Automate notified the team when a file was ready and asked the sender to correct missing details.

## Work Context
Federal University of Technology, Akure - Centre for Continuing Education · System Programmer / Head of the System Programmer’s Office · Mar. 2017 - Aug. 2023. Departments emailed raw scores to the Centre. When several versions of a spreadsheet arrived, the results team had to work out which file to process and who still owed a submission.

## Checking each upload
I created a SharePoint Online library for Excel and CSV files. I required the department, course, semester and status, and set up file naming, version history and views for outstanding departments.

## How it works
When the required details are complete, the flow marks the file as received and posts a link in Teams. If a field is missing, it emails the uploader for a correction. Academic staff still review the marks.

## A closer look
For example, a department uploads a correctly named file but leaves the semester blank. The sender gets a correction request. Once the submission is complete, the team gets a link to the file. A later revision stays in its version history so staff can check what changed.
