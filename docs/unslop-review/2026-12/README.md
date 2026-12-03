# Unslop review — December 2026 corrections

Source: `.unslop-anything/visits/2026-12-01-1333-budgetiq.md`

## Screenshots could not be captured

There are no Before/After images in this directory, and none are faked.

The review ran on a 1 vCPU / 1.9 GB VPS with roughly 300 MB of RAM free and
~800 MB of disk. `pnpm install` succeeded (mostly from the existing pnpm store),
but every attempt to run `next dev` together with Chromium was killed by the
OOM killer mid-capture:

- attempt 1: `page.goto('/dashboard')` timed out; the dev server was still
  compiling on the single core.
- attempt 2: the whole agent session was restarted (memory pressure) during
  the phone-viewport capture, taking the shell with it.
- attempt 3: Playwright's browser build (`chromium-1255`) did not match the
  installed `@playwright/test` (wants build 1243), so no page was ever
  rendered.

`node_modules` and `.next` were deleted afterwards to give the disk back.

## What stands in for screenshots

Execution evidence in the PR, from commands that actually ran:

- `pnpm exec tsc --noEmit` → exit 0, no output (the final tree).
- `pnpm exec vitest run lib/currency lib/summary.test.ts components/dashboard`
  → the currency and summary suites pass with the new regression tests
  (`formatCurrency(1234, "JPY", {})` → `$1,234.00`, and the month-to-date
  window tests). Two component tests needed their expectations updated for the
  new labels; see the PR's Verification section for the exact observed numbers
  and the two that were still failing when the box died.

## Reproducing the shots elsewhere

```bash
pnpm install
VERCEL_ENV=preview PREVIEW_TEST_SECRET=local pnpm dev --port 3417
# then, with the signed preview headers (lib/auth/preview-bypass.ts):
#   display-currency=JPY cookie + /api/currency-rates aborted
#   viewport 375x812 for the phone table
```

`/tmp/opencode/capture.mjs` in the audit environment held the exact capture
script (JPY-with-rates-down, skeleton→loaded, 375 phone, dialog-after-save,
empty-form validation); it is not committed because it only ever ran against a
local server.

## Follow-up captures (this PR)

`annotated-followups.png` marks the four findings #192 left open. Each frame is
a real render of `/dashboard` at 375 × 812, light theme, signed in through the
preview bypass (`VERCEL_ENV=preview`, `PREVIEW_TEST_SECRET`): Before frames
from `main`, After frames from this branch.

| Row | Before | After |
|---|---|---|
| Destination bar | empty bottom edge below `lg` | Dashboard · Salary Planner · Assistant |
| Empty state | database icon, "Add your first income…" | "Say what you spent." + Open the AI assistant |
| Record list | 7 columns, amount/delete off-screen | stacked row: title, amount, date, actions |
| Assistant button | unlabelled FAB over the list | no FAB; assistant in the bar, pagination clear |

The empty-state frame needs zero rows, which the demo fixture does not have.
`previewRows()` in `lib/preview/demo-data.ts` returned only the (empty) write
store for that one capture, then the file was restored with `git checkout --`.
The fixture is not part of this PR.

The capture script and `/tmp/opencode/sheet/build.js` are local helpers; they
only ever ran against the dev server and are not committed.
