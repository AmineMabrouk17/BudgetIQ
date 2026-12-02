import type { Delta } from "@/lib/summary";

const DATE_FALLBACK = "—";
const DEFAULT_LOCALE = "en-US";

function formatSign(value: number): string {
  return value > 0 ? "+" : value < 0 ? "−" : "";
}

/**
 * The two halves of a money delta, for layouts that show the amount as the
 * headline and the percentage as secondary text.
 */
export function formatMoneyDeltaParts(
  delta: Delta,
  format: (amount: number) => string
): { value: string; percentage: string | null } {
  const value = `${formatSign(delta.value)}${format(Math.abs(delta.value))}`;
  return {
    value,
    percentage:
      delta.percentage === null
        ? null
        : `${formatSign(delta.percentage)}${Math.abs(delta.percentage).toFixed(1)}%`,
  };
}

export function formatMoneyDelta(
  delta: Delta,
  format: (amount: number) => string
): string {
  const { value, percentage } = formatMoneyDeltaParts(delta, format);
  return percentage === null ? value : `${value} (${percentage})`;
}

export function formatRateDelta(delta: Delta): string {
  return `${formatSign(delta.value)}${Math.abs(delta.value * 100).toFixed(1)} pp`;
}

export function formatDate(
  value: string,
  locale: string = DEFAULT_LOCALE
): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return DATE_FALLBACK;
  return date.toLocaleDateString(locale, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}
