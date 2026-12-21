# When two clients book the same slot

## Project Summary
Two clients could both request the same opening before either booking was saved. I moved the overlap check into PostgreSQL so only one active booking could take that time.

## Work Context
Anchor Coaching · IT Application/Production Support Analyst · Sept. 2025 - Sept. 2026. I traced the gap between checking a coach’s availability and saving a booking. A second request could pass the check while the first was still being saved.

## Moving the check into the database
I added a PostgreSQL exclusion constraint on the coach and the session time range. It checks each write, including sessions that overlap by only a few minutes.

## What I verified
I tested two simultaneous requests and checked the boundary between sessions. A coach can take another booking as soon as the previous session ends. Different coaches can still work at the same time.

## A closer look
A PostgreSQL exclusion constraint with btree_gist compares equal coach IDs and overlapping booking ranges. I first covered exact duplicates, then partial overlaps, and added regression tests for concurrent requests. I also standardised how the application responds to a rejected booking.

## Related material
https://www.theanchorcoach.com
