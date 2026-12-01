import type { ReactNode } from "react";
import {
  PiggyBank,
  TrendingDown,
  TrendingUp,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { Summary } from "@/lib/summary";
import { formatMoneyDelta, formatRateDelta } from "@/lib/format";

const percent = new Intl.NumberFormat("en-US", {
  style: "percent",
  maximumFractionDigits: 1,
});

export type CardId = "netBalance" | "income" | "spending" | "savingsRate";

export type CardContext = {
  summary: Summary;
  format: (amount: number) => string;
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
  renderSubtitle: (ctx: CardContext) => ReactNode;
};

/**
 * The comparison the three cards share: same day of the pay cycle, against
 * the median of the last cycles, or the calendar fallback when no salary has
 * been recorded yet.
 */
export function comparisonPrefix(summary: Summary): string {
  if (summary.cycle.mode === "calendar") {
    return `vs ${summary.windows.previous}`;
  }
  if (summary.cycle.baselineCount === 0) {
    return `first cycle since ${summary.cycle.startedOn}`;
  }
  const baseline =
    summary.cycle.baselineCount === 1
      ? "previous cycle"
      : `median of last ${summary.cycle.baselineCount} cycles`;
  return `vs ${baseline} (day 1–${summary.cycle.dayIndex})`;
}

function hasBaseline(summary: Summary): boolean {
  return summary.cycle.mode === "calendar" || summary.cycle.baselineCount > 0;
}

function cyclePeriod(summary: Summary): string {
  return summary.cycle.mode === "cycle" ? summary.cycle.label : "this month";
}

export const SUMMARY_CARDS: CardDefinition[] = [
  {
    id: "netBalance",
    title: "Net Balance",
    period: "all time",
    icon: Wallet,
    iconClass: "text-primary",
    renderValue: ({ summary, format }) => format(summary.netBalance),
    renderSubtitle: () => "Income + Assets − Expenses, since your first entry",
  },
  {
    id: "income",
    title: "Income",
    period: cyclePeriod,
    icon: TrendingUp,
    iconClass: "text-success",
    renderValue: ({ summary, format }) => format(summary.cycleIncome),
    renderSubtitle: ({ summary, format }) =>
      hasBaseline(summary)
        ? `${comparisonPrefix(summary)} ${formatMoneyDelta(
            summary.deltas.income,
            format
          )}`
        : `${comparisonPrefix(summary)} — no comparison yet`,
  },
  {
    id: "spending",
    title: "Spending",
    period: cyclePeriod,
    icon: TrendingDown,
    iconClass: "text-error",
    renderValue: ({ summary, format }) => format(summary.cycleSpending),
    renderSubtitle: ({ summary, format }) =>
      hasBaseline(summary)
        ? `${comparisonPrefix(summary)} ${formatMoneyDelta(
            summary.deltas.spending,
            format
          )}`
        : `${comparisonPrefix(summary)} — no comparison yet`,
  },
  {
    id: "savingsRate",
    title: "Savings Rate",
    period: cyclePeriod,
    icon: PiggyBank,
    iconClass: "text-info",
    renderValue: ({ summary }) =>
      summary.savingsRate === null ? "—" : percent.format(summary.savingsRate),
    renderSubtitle: ({ summary }) => {
      if (summary.deltas.savingsRate === null) {
        return hasBaseline(summary)
          ? `${comparisonPrefix(summary)} — no savings-rate baseline yet`
          : `${comparisonPrefix(summary)} — no comparison yet`;
      }
      return `${comparisonPrefix(summary)} ${formatRateDelta(
        summary.deltas.savingsRate
      )}`;
    },
  },
];
