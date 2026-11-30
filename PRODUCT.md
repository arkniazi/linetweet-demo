# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Customers who have just booked a hearing test at a hearing-care store, usually on their phone. Their job on this page: see that the booking is confirmed, and when and where it is. Secondary: store staff reading the KPI view.

## Product Purpose
A full hearing test takes 60 minutes and many customers need less. Up to three optional questions on the confirmation page switch suitable bookings to 30 minutes, which frees staff time for other customers. Success: staff minutes freed, without customers undoing the switch or feeling pushed to answer.

## Operating Context
Runs after booking is complete, so nothing here may put the booking at risk. Reviewed by senior engineers as a job application demo.

## Capabilities and Constraints
- Duration is 30 minutes for "Quick hearing check", or for a hearing aid wearer tested in the last 12 months who does not ask for the full test (decided 2026-11-30). Everything else, including "Not sure" and no answer, stays at 60.
- The customer can always keep 60 minutes. Changing an answer re-evaluates.
- No login and no real backend: a mock API over localStorage with latency and random failure.
- Two pages only: confirmation and an internal KPI view. English (default) and German.
- Decided 2026-11-30: light theme only.

## Brand Commitments
Fictional store: Demo Hörakustik, Berlin Mitte. No real retailer's name or branding.

## Evidence on Hand
None. All bookings, staff and KPI numbers are fictional and must be labelled as demo data on the KPI view. Do not invent testimonials or benchmarks.

## Product Principles
1. The confirmed booking comes first; the questions are an extra.
2. When in doubt, keep 60 minutes.
3. Every automatic change is announced and can be undone.
4. Answers are health-related data: collect little, keep little.

## Accessibility & Inclusion
Keyboard operable, real radio groups with labels, visible focus, announced duration changes, 44px touch targets, reduced motion respected. Many customers are older.
