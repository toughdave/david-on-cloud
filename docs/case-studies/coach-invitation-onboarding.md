# Why a coach invitation failed in testing

## Project Summary
In a local end-to-end test, I traced a failed coach invitation to a missing time zone. I fixed the default and database constraint, then verified the saved profile and package.

## Work Context
Anchor Coaching · IT Application/Production Support Analyst · Sept. 2025 - Sept. 2026. During a local browser test, a coach could open an invitation and fill in the form, but the application failed to finish creating the account.

## Tracing the failure
I compared the submitted fields with the database requirements. The database required a time zone and the invitation form omitted it. I adjusted the application default and the database constraint together.

## What I verified
I repeated the invitation in the local test environment, verified that both user and profile records existed, then opened the profile and confirmed the selected package appeared.

## A closer look
A successful confirmation screen would have tested only part of the fix. The account could exist without its associated profile, or the profile could exist without the selected package. I checked each of those outcomes after repeating the invitation.
