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
   * mixes an all-time balance with this-month income and spending is not
   * comparable unless each label says which period it is.
   */
  period: string;
  icon: LucideIcon;
  iconClass: string;
  renderValue: (ctx: CardContext) => ReactNode;
  renderSubtitle: (ctx: CardContext) => ReactNode;
};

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
    period: "this month",
    icon: TrendingUp,
    iconClass: "text-success",
    renderValue: ({ summary, format }) => format(summary.monthlyIncome),
    // Month-to-date is compared with the same days of last month, so the label
    // names that window instead of the misleading "vs last month".
    renderSubtitle: ({ summary, format }) =>
      `vs ${summary.windows.previous} ${formatMoneyDelta(summary.deltas.income, format)}`,
  },
  {
    id: "spending",
    title: "Spending",
    period: "this month",
    icon: TrendingDown,
    iconClass: "text-error",
    renderValue: ({ summary, format }) => format(summary.monthlySpending),
    renderSubtitle: ({ summary, format }) =>
      `vs ${summary.windows.previous} ${formatMoneyDelta(
        summary.deltas.monthlySpending,
        format
      )}`,
  },
  {
    id: "savingsRate",
    title: "Savings Rate",
    period: "this month",
    icon: PiggyBank,
    iconClass: "text-info",
    renderValue: ({ summary }) =>
      summary.savingsRate === null ? "—" : percent.format(summary.savingsRate),
    renderSubtitle: ({ summary }) =>
      summary.deltas.savingsRate === null
        ? `no prior ${summary.windows.previous} to compare`
        : `vs ${summary.windows.previous} ${formatRateDelta(summary.deltas.savingsRate)}`,
  },
];
