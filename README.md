# Hearing test confirmation: 30 minutes instead of 60

A demo for a screening task: *a customer has booked a hearing aid test and is on the confirmation page. Add up to three optional questions there that switch the booking to 30 minutes instead of 60.*

The store, bookings and numbers are fictional.

| Try | URL |
|---|---|
| Confirmation page | `/` (German: `/?lang=de`) |
| Internal KPI view | `/kpi`, then "Seed demo data" |
| Failed save, rollback, retry | `/?mock=fail` |
| Failed load | `/?mock=load-fail` |
| Slow network | `/?mock=slow` |
| No random failures | `/?mock=ok` (default: 5% fail) |

## The problem, and why these three questions

A full hearing test takes 60 minutes, but many customers need less. Every booking that can safely be 30 minutes frees half an hour of staff time.

| Question | What it tells us |
|---|---|
| Do you already wear hearing aids? | A wearer has a history to build on |
| Hearing test in the last 12 months? | A recent result may make a full test unnecessary |
| What do you need? | What the customer wants, in their own words |

The booking is already confirmed, so the questions never block anything: no submit button, every answer can be skipped or cleared, and every automatic change is announced and can be undone.

## The duration rule

One pure function: [`calculateDuration`](src/features/booking/calculateDuration.ts). The first matching row wins.

| Need | Wears hearing aids | Tested in last 12 months | Duration |
|---|---|---|---|
| Full hearing test | any | any | **60** |
| Quick hearing check | any | any | **30** |
| Not sure / unanswered | Yes | Yes | **30** |
| anything else | | | **60** |

- "Not sure" and unanswered never shorten a booking by themselves. 14 of the 48 possible combinations do.
- **My one change to the rule I started from:** a recently tested wearer who asks for the full test keeps 60 minutes. Shortening against an explicit request risks overruns and trust.
- "Keep 60 minutes" holds until the customer changes an answer, and survives a reload.

## KPIs, and how I would tune the rule

| KPI | Definition |
|---|---|
| Answer rate | Confirmations with at least one answer / confirmations where the questions were seen |
| Shortened rate | Confirmations switched to 30 at least once / same base |
| Revert rate | Switches later undone / switches |
| **Staff minutes freed** | Bookings that **end** at 30 × 30 |

A switch that was undone frees no time, so minutes freed counts only final 30s. Switches count only after the save succeeds.

Next steps with real traffic:
- **A/B test wording and order.** Primary metric: minutes freed per confirmation. Guardrail: revert rate.
- **Check the outcome in store.** Overruns and no-shows on shortened bookings against 60-minute ones. Frequent overruns mean the rule is too generous.
- **Read the revert causes.** Many "Keep 60" clicks point to the rule; many changed answers point to the wording.

## How it works

```
src/api/                 mock server (localStorage, latency, failures) and typed client
src/features/booking/    schemas, duration rule, hooks, confirmation page, questions card
src/features/analytics/  event schema, store, demo data
src/features/kpi/        KPI calculation and page
src/i18n/  src/lib/  src/components/ui/
```

- **Trust:** client and mock server validate with the same Zod schema. The server rejects 30 minutes that the answers do not earn.
- **Optimistic updates:** saves run one at a time, and the screen shows the newest change. After the last one settles, the server's confirmed state wins, so fast clicking cannot restore an old answer.
- **Notice:** one permanent live region that sticks to the bottom of the screen after a change. It is visible from any question, and options do not move under the finger.
- **Privacy:** analytics events record which question was answered, never the answer. Strict schemas reject anything more.

## In production

- **The server decides the duration.** It computes it from the answers and never takes it from the client.
- **Rules per retailer,** versioned, configurable and approved by audiologists.
- **The store calendar releases the freed 30 minutes,** and "Keep 60" must then handle a slot that has already been taken.
- **GDPR:** the answers are health-related data (Art. 9). Collect the minimum, ask for explicit consent, set a short retention limit, restrict access, and keep them out of analytics.
- **Signed booking links,** real authentication for `/kpi`, and server-side analytics.

## Known limits

- One demo booking per browser. An analytics session is one browser tab, so a second tab counts as another confirmation.
- Tested automatically in Chromium. Not yet tested with real screen readers, Safari, Firefox or on real phones.

## How AI was used

Built with Claude Code for planning, building and tests, including parallel agents in separate git worktrees. Product decisions are mine, such as keeping 60 minutes for a full-test request. I reviewed every line.

An automated loop ([`scripts/check.mjs`](scripts/check.mjs)) ran typecheck, lint, tests and build, then rendered 24 screens (EN and DE, at 390, 768 and 1280 wide) and checked contrast, overflow, overlaps, touch targets and the rules in [`DESIGN.md`](DESIGN.md).

## Run it

Needs Node 22 or newer.

```bash
npm install
npm run dev          # http://localhost:5173
npm test             # unit and component tests
npm run lint
npm run typecheck
npm run build
```

`npm run check` runs the full design loop. It also needs Linux (`flock`), `npx playwright install chromium` and the [Impeccable](https://github.com/pbakaus/impeccable) skill.
