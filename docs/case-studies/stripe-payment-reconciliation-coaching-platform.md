# Checking coaching payments and payouts

## Project Summary
I traced a coaching payment from checkout to payout and compared the expected fee with Stripe’s deduction so support could explain a difference.

## Work Context
Anchor Coaching · IT Application/Production Support Analyst · Sept. 2025 - Sept. 2026. A checkout receipt showed what a client paid. To explain the amount available to the coach, I needed to follow the charge through the processor’s balance entry.

## Following the money
I kept the expected fee and the actual deduction on the payment record. I used the payment reference to connect the session, charge and payout, then recorded the difference in the accounting journal.

## How it works
A support analyst can look up the original session and compare the two fees in the same currency. That narrows the investigation to a specific payment before anyone changes a payout.

## A closer look
I kept Stripe-specific processing behind an adapter. A payment record holds the expected and actual fees, and the accounting journal records the difference. A coach can follow a payout back to the session.

## Related material
https://www.theanchorcoach.com/suite/pricing
