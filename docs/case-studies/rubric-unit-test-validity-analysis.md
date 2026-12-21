# When an automated test rejects a valid answer

## Project Summary
I reviewed tests and scoring rules for AI responses. I flagged tests that rejected valid approaches and identified decisions that needed a human reviewer.

## Work Context
Outlier · AI Training Data Scientist / Data Analyst · Dec. 2025 - July 2026. An answer can meet the written requirement and still fail a test that assumes one specific solution.

## Reviewing the test
I compared each check with the written task. I flagged tests that assumed a particular solution, checked their own output or gave a minor requirement too much weight.

## Example check
This example separates a result that can be measured automatically from a judgement about clarity. It uses a made-up task to keep the original material private.

## A closer look
Imagine a task that asks for three distinct items in any order. Comparing the answer with one fixed list rejects a valid rearrangement. I would check the count, uniqueness and membership separately, then leave the clarity of the explanation to a reviewer.
