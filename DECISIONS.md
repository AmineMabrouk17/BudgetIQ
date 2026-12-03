# Decisions

## 2026-11-25 — Voice notes use Gemini for speech-to-text

**Decision:** Voice notes recorded in the AI assistant are transcribed by
`gemini-3.5-flash-lite` through its multimodal `generateContent` endpoint, with
the model overridable via `GEMINI_TRANSCRIBE_MODEL`.

**Why:** The assistant already calls Gemini with `GEMINI_API_KEY`, so voice
needs no second vendor, key, or billing relationship. The model answers
WebM/Opus from Chromium's MediaRecorder directly and returned the expected
transcript for both MP3 and WebM fixtures. Whisper and hosted STT services would
have added a credential and a second failure mode for no accuracy gain on
short transaction sentences.

**Alternative considered:** OpenAI Whisper (`whisper-1`) — rejected because no
key exists in the deployment and the provider is not otherwise used.

## 2026-11-25 — A finished voice note is sent immediately

**Decision:** When transcription succeeds, the transcript is sent to
`/api/chat` as the user's message without another confirmation step.

**Why:** The product's promise is "say what you spent"; an edit box between
speech and answer turns a one-tap flow into a form. The transcript is visible
as a "Voice note" bubble, and the assistant still asks the user to confirm the
transaction with the usual action card, so the safety step stays where it
belongs.

**Alternative considered:** Pre-filling the composer so the user can correct
the transcript — rejected because the existing confirmation card already covers
the correction case, and a stale composer conflicts with the auto-scroll chat.

## 2026-11-25 — Signed preview sessions can write transactions in memory

**Decision:** `insertTransaction` appends to a process-local store when the
request carries a valid signed preview session, and the preview read paths
merge that store with the demo fixture.

**Why:** The demo user has no Supabase identity, so the "Add" button failed in
preview builds and the voice e2e could not show a logged transaction. The store
is reachable only through the preview HMAC guard and never exists in
production, and it lets capture-evidence and Playwright exercise the real
create path end-to-end.

**Alternative considered:** Creating a real Supabase account for tests —
rejected because the project rejects test email domains and confirming an
account would put credentials and cleanup in CI.

## 2026-11-25 — Assistant chat runs on `generateContent` with a lite model

**Decision:** The Gemini provider calls `generateContent` with
`gemini-3.5-flash-lite` by default, asks for schema-constrained JSON, caps the
reply at 512 tokens, and aborts each attempt after 15 seconds. The router tries
a saturated provider twice, not three times, and waits at most 2 s between
attempts.

**Why:** The previous `interactions` call to `gemini-3.6-flash` stalled with
zero bytes past 40 s, while the same key answered `gemini-3.5-flash-lite`
through `generateContent` in 0.7–2 s. Three attempts with an 8 s backoff turned
one congested model into a minute-long "Thinking…" spinner. A short timeout and
one retry move the user to an answer or a clear failure quickly.

**Alternative considered:** Streaming partial tokens — rejected because the
assistant's reply is a small JSON envelope whose transaction card cannot render
until the object is complete.

## 2026-12-01 — Small screens get a bottom destination bar

**Decision:** Below `lg`, a fixed bottom bar lists Dashboard, Salary Planner and
the AI assistant; above `lg` the existing sidebar is the only navigation. The
assistant drawer moved from the dashboard page into the app shell so the bar's
third destination opens the same panel everywhere.

**Why:** The sidebar is `hidden` below `lg` with no replacement, so Dashboard was
reachable only through the logo and the planner only through a header link. The
bar reuses the sidebar's route set rather than adding routes, and it gives the
assistant a labelled destination instead of an unlabelled floating button.

**Alternative considered:** A hamburger sheet — rejected because the app has
three destinations, and a sheet hides them behind an extra tap.

## 2026-12-01 — The empty transaction list leads with the assistant

**Decision:** With no transactions, the table's empty state opens with "Say what
you spent.", a primary "Open the AI assistant" button and the manual form as a
secondary link; the page header follows the same order.

**Why:** Conversational entry is the product's pitch, and the first-run screen
offered only the form while the assistant sat in an unlabelled corner button.
The manual route stays one click away for people who prefer fields.

## 2026-12-01 — Records stack below `md`, the table stays above it

**Decision:** Below `md` the transaction list renders as stacked rows (title,
amount, date, category, type, delete); at `md` and up the seven-column table is
unchanged.

**Why:** On a phone the table's amount and delete control sat off-screen inside a
horizontal scroller — one sideways swipe per row. Stacked rows keep every field
on one screen without giving up the comparison view on wider screens. Both
render from the same `paginated` slice and share the delete confirmation.

## 2026-12-01 — Small screens get a bottom destination bar, not a hamburger

**Decision:** Below `lg`, a fixed bar lists Dashboard, Salary Planner and the AI
assistant; the assistant's drawer moves from the dashboard page into the app
shell so the bar can open it from any signed-in page.

**Why:** The sidebar is `hidden` below `lg`, which left phones with no
destination control: Dashboard was reachable only through the logo and the
Salary Planner only through a header link. Three top-level destinations fit a
375px bar without a second tap, and the assistant is a product surface rather
than a route, so it belongs in the same control.

**Alternative considered:** A hamburger that opens the existing sidebar —
rejected because it hides the destinations behind a tap and needs a full-height
overlay for three items.

## 2026-12-01 — The assistant leads the dashboard, the form is secondary

**Decision:** The dashboard header and the empty transaction state lead with the
assistant ("Ask the assistant" / "Say what you spent."); the manual add form is
the secondary action and remains one click away.

**Why:** Natural-language logging is the product's pitch, and the first-run
screen was offering only a database icon and a manual form while the assistant
was an unlabelled button in the corner.

**Alternative considered:** Two equal-weight buttons — rejected because equal
weight is how the hierarchy got lost in the first place.

## 2026-12-01 — Records stack below `md`; the table stays at `md` and up

**Decision:** The transaction list renders as stacked rows below `md` (title and
amount, then date, category, type and the 40px delete control) and as the
seven-column table at `md` and up.

**Why:** At 375px the table's amount, date and delete control were off-screen
behind one horizontal swipe per row, so the most important number was the
hardest to reach. The table is still the better view when there is width for it.

**Alternative considered:** Keeping the table with a sticky first column — that
was #192's mitigation, and it still required a swipe for the amount.

## 2026-12-01 — The floating assistant button is hidden below `lg`

**Decision:** The fixed assistant button renders only at `lg` and up; on smaller
screens the bottom bar's Assistant item is the entry point.

**Why:** The button floated over the bottom-right of the record list and only
cleared the pagination because the page reserved 7rem of empty space below the
card. With a labelled destination in the bar, the button was redundant there.

**Alternative considered:** More bottom padding on the table card — rejected
because it trades dead space for a button that duplicates the bar.

## 2026-12-01 — Summary comparisons anchor on the pay cycle

**Decision:** The Income, Spending and Savings Rate cards compare day N of the current pay cycle with the median of the last three cycles, using the payday detected from transactions instead of calendar month boundaries.

**Why:** Salary lands between the 5th and the 12th, so month-to-date comparisons jumped on payday and produced deltas that were calendar artefacts. Anchoring on the actual payment and matching the same day removes the jump without a configured date.

**Alternative considered:** A configurable payday in the profile. Rejected because the date moves monthly; detection adapts and needs no migration.

## 2026-12-01 — Retire custom KPI cards

**Decision:** Remove the Add KPI control, modal, server actions, calculator, types and fixtures. Keep the `custom_kpis` table.

**Why:** The user asked for the option to be deleted; the four built-in cards and the Salary Planner cover the dashboard. Keeping the table avoids a destructive migration while the feature is unreachable.

**Alternative considered:** Dropping `custom_kpis` in a migration. Rejected: destructive, and existing rows may be useful if the feature returns.

## 2026-12-01 — Summary comparisons follow the payday, not the calendar month

**Decision:** Income, Spending and Savings Rate are computed over a pay cycle discovered from the salary date (the largest income of each month, at least 20 days from the previous anchor) and compared with the same day of the last three cycles, using the median.

**Why:** Salary lands between the 5th and the 12th. A month-to-date window made the cards jump on payday: the salary dropped into one window but not the other, producing a large delta with no percentage and a null savings comparison.

**Alternative considered:** A configured payday or a fixed 5–12 window. Rejected because the date moves and a fixed day would be wrong half the time; the transaction history already contains the real date. Calendar month-to-date remains as the fallback before the first income entry.

## 2026-12-01 — Retire the custom KPI cards

**Decision:** Remove the Add KPI control, modal, calculator, server actions, types and fixtures. Keep the `custom_kpis` table in the database.

**Why:** The product is standardising on the four built-in summary cards; the custom cards duplicated the same window logic with a second, inconsistent timeframe model.

**Alternative considered:** Dropping the table in the same migration. Rejected because it destroys existing user data with no way back; the table is inert and can be dropped later, deliberately.

## 2026-12-02 — Summary cards own their layout instead of DaisyUI `.stat`

**Decision:** Render the four Financial Summary cards as custom flex cards and expose each comparison as a structured delta (tone, direction, short amount, muted context) from `lib/dashboard-cards.tsx`, instead of DaisyUI `.stat` markup. The grid is 1 column below 768px, 2 at 768px, and 4 at 1280px.

**Why:** `.stat` sets `white-space: nowrap` on its title/value/description rows, draws a dashed inline-end border, and places `.stat-figure` in a separate grid column. That clipped the comparison text, produced the odd right border, and made the piggy-bank icon look detached. Splitting the comparison into a chip plus a context line also makes spending-up read as bad without changing `computeSummary`.

**Alternative considered:** Overriding `.stat` with utility classes. Rejected because the nowrap and dashed-border rules live in DaisyUI component CSS and would need brittle, breakpoint-specific overrides.
