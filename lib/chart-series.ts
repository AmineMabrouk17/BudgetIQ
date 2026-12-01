/**
 * Chart series colours, drawn from the brand tokens in `app/globals.css`.
 *
 * The charts used to ship the generic eight-colour palette (orange/blue/
 * purple/yellow) and an indigo `#6366f1` line, which is exactly the default
 * this design system replaced with ultramarine `#2a34d6` and money-only green
 * and rust. Reading the tokens also means both themes stay in step without a
 * second palette.
 */
export const SERIES_COLORS = [
  "var(--bi-signal)",
  "var(--bi-positive)",
  "var(--bi-negative)",
  "var(--bi-signal-deep)",
  "var(--bi-ink-soft)",
  "var(--bi-ink-mute)",
  "color-mix(in srgb, var(--bi-signal) 55%, var(--bi-surface))",
  "color-mix(in srgb, var(--bi-positive) 55%, var(--bi-surface))",
];

export function seriesColor(index: number): string {
  return SERIES_COLORS[index % SERIES_COLORS.length];
}

/** The comparison line: readable, deliberately quieter than the signal. */
export const PRIOR_SERIES_COLOR = "var(--bi-ink-mute)";
