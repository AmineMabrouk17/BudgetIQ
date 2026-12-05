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

/**
 * Categories use a ranked ramp instead of the eight-hue series palette.
 * The ramp runs from the signal through ink to quiet tints, so the largest
 * slice carries the strongest colour and the long tail recedes. It reads from
 * the theme tokens and therefore works in both themes.
 */
export const CATEGORY_SERIES_COLORS = [
  "var(--bi-cat-1)",
  "var(--bi-cat-2)",
  "var(--bi-cat-3)",
  "var(--bi-cat-4)",
  "var(--bi-cat-5)",
  "var(--bi-cat-6)",
  "var(--bi-cat-7)",
  "var(--bi-cat-8)",
];

export function categorySeriesColor(index: number): string {
  return CATEGORY_SERIES_COLORS[index % CATEGORY_SERIES_COLORS.length];
}
