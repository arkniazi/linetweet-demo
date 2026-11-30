# Hearing test confirmation demo

Vite, React 19, TypeScript (strict), Tailwind v4, shadcn/ui on Base UI. Read `DESIGN.md` before any UI edit; it wins over every skill.

## UI workflow
1. Read `DESIGN.md`, then build with `src/components/ui` (shadcn, `base-mira`, restyled). Tokens only, defined in `src/index.css`; no hex values in components.
2. Add every new screen or state to `scripts/routes.json`, in EN and DE. `click` steps reach states, `waitFor` names what must be on screen first. An Impeccable rule the brief overrides on one screen gets `"allow": [{ "rule", "reason" }]` on that route; an entry without a reason is ignored.
3. While iterating: `node scripts/check.mjs --only <name>[,<name>]`. Before finishing: `npm run check`.
4. Look at the screenshots in `.loop/shots/` against `DESIGN.md`. The report is `.loop/report.md`.
5. Skills: `impeccable` for building and critique, `break-ui` for worst-case data, `emil-design-eng` and `review-animations` for interaction and motion.

A Stop hook (`scripts/loop-hook.sh`, wired in the untracked `.claude/settings.local.json`) runs the check when files changed, feeds failures back for at most 5 rounds, and asks for a screenshot review on a pass.

## Rules
- After `npx shadcn add`: change `from "cn"` to `from "@/lib/utils"`, `npm uninstall cn`, and restyle to 44px controls.
- Ask before adding a dependency. TypeScript stays below 6.1 (typescript-eslint limit).
- Type checking is `npm run typecheck` (`tsc -b`); a plain `tsc --noEmit` checks nothing here.
