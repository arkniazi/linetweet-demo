# Design brief: hearing test confirmation

The single source of direction. Read it before any UI edit. When a skill disagrees with this file, this file wins.

## Product and use scene
A customer has just booked a hearing test at a fictional store, Demo Hörakustik, Berlin Mitte. They are on their phone, the booking is done, and they want to see when and where. Many are over 60, some wear reading glasses. Three optional questions may shorten the visit to 30 minutes; skipping them costs nothing and never feels like a failure. `/kpi` is an internal staff view, read at a desk.

## Direction in one line
Calm healthcare retail: warm off-white, one deep green-teal, large readable text, one thing at a time.

## Tokens (defined in `src/index.css`)
| Token | Hex | Use |
|---|---|---|
| `background` | #F9F8F6 | page |
| `card` | #FFFFFF | panels |
| `muted` | #F1EDE5 | hover, skeleton |
| `line` | #E3DED4 | hairlines |
| `line-strong` | #848A83 | control borders only (3:1), never text |
| `foreground` | #1D2523 | primary text |
| `text-2` | #4A5552 | secondary text |
| `text-3` | #5C6763 | metadata; the lightest allowed text |
| `primary` / `primary-hover` | #0F5C55 / #0B4A44 | action, selection, focus ring |
| `accent-tint` | #E4F0ED | selected option, quiet notice |
| `ok` / `ok-tint` | #1F6B3A / #E6F2E9 | confirmed, shortened |
| `warn` / `warn-tint` | #8A5200 / #FBF1DF | reverted, retrying |
| `danger` / `danger-tint` | #A92B23 / #FBEAE8 | failure |

Light theme only (decided 2026-11-30).

Type: **Source Sans 3** (self-hosted; the check fails if it does not load). Body 16/24, minimum 14, section heading 20/28 at 600, page title 28/36 at 600. Times and numbers use `tabular-nums`. Sentence case everywhere.

Geometry: spacing 4, 8, 12, 16, 24, 32, 48. Controls at least 44px high. Radius 8 for controls, 12 for panels. Borders 1px, shadows only on floating layers.

Motion: colour and opacity 150ms ease-out; the duration change 250ms ease-out at most. Nothing animates on load. Reduced motion removes all of it.

## Layout
- Customer page: one column, max 36rem, 16px side padding on phones. Order: success state, booking summary, optional questions.
- `/kpi`: max 64rem, with a visible internal staff label.
- One primary (filled) button per region.
- German runs about 30% longer: labels wrap, they never truncate.

## Bans ([auto] = checked)
1. Nested cards; identical icon-plus-heading card grids. [auto: nested bordered boxes]
2. A coloured stripe down one side of a box. [auto]
3. Stat tiles on the customer page. They are allowed on `/kpi`, because the brief asks for them.
4. Eyebrow labels; uppercase or letter-spaced labels. [auto]
5. Gradients, glass, blur, glow, shadows on static panels. [auto]
6. Pill-shaped buttons, inputs or tags. [auto: radius over 12px]
7. Emoji or Unicode glyphs as icons. Lucide only. [auto]
8. Inter, Geist, Roboto, Arial, Segoe UI, Helvetica. [auto]
9. Em dashes in UI text (en dashes in time ranges are fine). [auto]
10. Placeholder text, or the name of any real retailer. [auto]
11. Text under 14px or under 4.5:1 contrast. [auto]
12. Sideways scroll or clipped text at 390, 768 or 1280. [auto]
13. Touch targets under 44px high on phones. [auto]
14. Anything that blocks, nags or blames the customer for skipping a question.

## Done means
`npm run check` is green, and the screenshots at 390, 768 and 1280 in EN and DE have been reviewed against this file.
