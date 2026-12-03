import type { ReactNode } from "react";
import {
  PiggyBank,
  TrendingDown,
  TrendingUp,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { Delta, Summary } from "@/lib/summary";
import { formatMoneyDeltaParts, formatRateDelta } from "@/lib/format";

const percent = new Intl.NumberFormat("en-US", {
  style: "percent",
  maximumFractionDigits: 1,
});

export type CardId = "netBalance" | "income" | "spending" | "savingsRate";

export type CardContext = {
  summary: Summary;
  format: (amount: number) => string;
};

export type DeltaTone = "positive" | "negative" | "neutral";
export type DeltaDirection = "up" | "down" | "flat";

export type CardDelta = {
  /** Signed headline, e.g. "+$761.00". */
  value: string;
  /** Secondary percentage, e.g. "(+12.3%)", when the data has one. */
  detail: string | null;
  /** Whether the movement is good, bad, or neither for this figure. */
  tone: DeltaTone;
  /** Direction of the raw movement, drawn as an arrow. */
  direction: DeltaDirection;
  /** Full sentence for the hover tooltip and screen readers. */
  description: string;
};

export type CardComparison = {
  delta: CardDelta | null;
  /** Muted line under the delta, e.g. "vs median of last 3 cycles, day 1–24". */
  context: string;
  /** Extra muted line when a comparison cannot be shown yet. */
  note?: string;
};

export type CardDefinition = {
  id: CardId;
  title: string;
  /**
   * The window the figure covers. Every card states it, because a row that
   * mixes an all-time balance with a pay-cycle figure is not comparable unless
   * each label says which period it is.
   */
  period: string | ((summary: Summary) => string);
  icon: LucideIcon;
  iconClass: string;
  renderValue: (ctx: CardContext) => ReactNode;
  renderComparison: (ctx: CardContext) => CardComparison;
};

/**
 * The comparison the three cards share: same day of the pay cycle, against
 * the median of the last cycles, or the calendar fallback when no salary has
 * been recorded yet.
 */
export function comparisonContext(summary: Summary): string {
  if (summary.cycle.mode === "calendar") {
    return `vs ${summary.windows.previous}`;
  }
  if (summary.cycle.baselineCount === 0) {
    return `First cycle since ${summary.cycle.startedOn}`;
  }
  const baseline =
    summary.cycle.baselineCount === 1
      ? "previous cycle"
      : `median of last ${summary.cycle.baselineCount} cycles`;
  return `vs ${baseline}, day 1–${summary.cycle.dayIndex}`;
}

function hasBaseline(summary: Summary): boolean {
  return summary.cycle.mode === "calendar" || summary.cycle.baselineCount > 0;
}

function cyclePeriod(summary: Summary): string {
  return summary.cycle.mode === "cycle" ? summary.cycle.label : "this month";
}

function directionOf(value: number): DeltaDirection {
  if (value > 0) return "up";
  if (value < 0) return "down";
  return "flat";
}

/**
 * Colour is decided by meaning, not by the raw sign: spending up is bad even
 * though the number is positive, income up is good.
 */
function toneOf(
  direction: DeltaDirection,
  higherIsBetter: boolean
): DeltaTone {
  if (direction === "flat") return "neutral";
  return (direction === "up") === higherIsBetter ? "positive" : "negative";
}

/** "+$1,000.00" -> "$1,000.00"; "−17.5 pp" -> "17.5 pp". */
function magnitude(value: string): string {
  return value.replace(/^[+−-]\s*/, "");
}

function describeDelta(
  title: string,
  direction: DeltaDirection,
  value: string,
  detail: string | null,
  context: string,
  tone: DeltaTone
): string {
  const movement =
    direction === "up"
      ? `is up ${magnitude(value)}`
      : direction === "down"
        ? `is down ${magnitude(value)}`
        : `is unchanged at ${magnitude(value)}`;
  const verdict =
    tone === "positive"
      ? "That is better than usual."
      : tone === "negative"
        ? "That is worse than usual."
        : "That is in line with your usual cycle.";

  return `${title} ${movement}${detail ? ` ${detail}` : ""} ${context}. ${verdict}`;
}

function moneyComparison(
  title: string,
  delta: Delta,
  context: string,
  higherIsBetter: boolean,
  format: (amount: number) => string
): CardComparison {
  const parts = formatMoneyDeltaParts(delta, format);
  const direction = directionOf(delta.value);
  const tone = toneOf(direction, higherIsBetter);
  const detail = parts.percentage === null ? null : `(${parts.percentage})`;

  return {
    delta: {
      value: parts.value,
      detail,
      tone,
      direction,
      description: describeDelta(
        title,
        direction,
        parts.value,
        detail,
        context,
        tone
      ),
    },
    context,
  };
}

function rateComparison(
  title: string,
  delta: Delta,
  context: string
): CardComparison {
  const value = formatRateDelta(delta);
  const direction = directionOf(delta.value);
  const tone = toneOf(direction, true);

  return {
    delta: {
      value,
      detail: null,
      tone,
      direction,
      description: describeDelta(title, direction, value, null, context, tone),
    },
    context,
  };
}

function pendingComparison(
  summary: Summary,
  note: string
): CardComparison {
  return { delta: null, context: comparisonContext(summary), note };
}

export const SUMMARY_CARDS: CardDefinition[] = [
  {
    id: "netBalance",
    title: "Net Balance",
    period: "all time",
    icon: Wallet,
    iconClass: "text-primary",
    renderValue: ({ summary, format }) => format(summary.netBalance),
    renderComparison: () => ({
      delta: null,
      context: "Income + Assets − Expenses, since your first entry",
    }),
  },
  {
    id: "income",
    title: "Income",
    period: cyclePeriod,
    icon: TrendingUp,
    iconClass: "text-success",
    renderValue: ({ summary, format }) => format(summary.cycleIncome),
    renderComparison: ({ summary, format }) =>
      hasBaseline(summary)
        ? moneyComparison(
            "Income",
            summary.deltas.income,
            comparisonContext(summary),
            true,
            format
          )
        : pendingComparison(summary, "No comparison yet"),
  },
  {
    id: "spending",
    title: "Spending",
    period: cyclePeriod,
    icon: TrendingDown,
    iconClass: "text-error",
    renderValue: ({ summary, format }) => format(summary.cycleSpending),
    renderComparison: ({ summary, format }) =>
      hasBaseline(summary)
        ? moneyComparison(
            "Spending",
            summary.deltas.spending,
            comparisonContext(summary),
            false,
            format
          )
        : pendingComparison(summary, "No comparison yet"),
  },
  {
    id: "savingsRate",
    title: "Savings Rate",
    period: cyclePeriod,
    icon: PiggyBank,
    iconClass: "text-info",
    renderValue: ({ summary }) =>
      summary.savingsRate === null ? "—" : percent.format(summary.savingsRate),
    renderComparison: ({ summary }) => {
      if (summary.deltas.savingsRate === null) {
        return pendingComparison(
          summary,
          hasBaseline(summary)
            ? "No savings-rate baseline yet"
            : "No comparison yet"
        );
      }
      return rateComparison(
        "Savings rate",
        summary.deltas.savingsRate,
        comparisonContext(summary)
      );
    },
  },
];
