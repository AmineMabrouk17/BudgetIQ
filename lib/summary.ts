import type { Transaction } from "@/types/transaction";

export type Delta = {
  value: number;
  percentage: number | null;
};

export type Summary = {
  netBalance: number;
  monthlySpending: number;
  totalAssets: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  savingsRate: number | null;
  /**
   * The two calendar windows the month-to-date deltas compare, so a label can
   * say "vs 1–15 Feb" instead of the vaguer — and wrong — "vs last month".
   */
  windows: {
    daysElapsed: number;
    current: string;
    previous: string;
  };
  deltas: {
    monthlySpending: Delta;
    income: Delta;
    expenses: Delta;
    savingsRate: Delta | null;
  };
};

export type CategoryTotal = {
  category: string;
  amount: number;
};

export function groupExpensesByCategory(
  transactions: Transaction[]
): CategoryTotal[] {
  const totals = new Map<string, number>();

  for (const t of transactions) {
    if (t.type !== "expense") continue;
    totals.set(t.category, (totals.get(t.category) ?? 0) + t.amount);
  }

  return [...totals.entries()]
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount);
}

function moneyDelta(current: number, previous: number): Delta {
  const value = current - previous;
  const percentage =
    previous === 0 ? null : ((current - previous) / previous) * 100;
  return { value, percentage };
}

function monthlySavingsRate(income: number, expenses: number): number | null {
  return income === 0 ? null : (income - expenses) / income;
}

const MONTH_LABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function windowLabel(day: number, month: number): string {
  return `1–${day} ${MONTH_LABELS[month]}`;
}

export function computeSummary(
  transactions: Transaction[],
  now: Date = new Date()
): Summary {
  let income = 0;
  let expenses = 0;
  let totalAssets = 0;
  let monthlyIncome = 0;
  let monthlyExpenses = 0;
  let monthlySpending = 0;
  let lastIncome = 0;
  let lastExpenses = 0;

  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const previousMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastMonthStart = previousMonthDate;
  const daysElapsed = now.getDate();

  // Month-to-date is compared with the same days of the previous month, not
  // with the whole of it. Comparing 3 days against 30 turns a normal month into
  // "−90%", which is a calendar artefact rather than a comparison.
  const daysInPreviousMonth = new Date(
    previousMonthDate.getFullYear(),
    previousMonthDate.getMonth() + 1,
    0
  ).getDate();
  const previousDaysElapsed = Math.min(daysElapsed, daysInPreviousMonth);
  const previousWindowEnd = new Date(
    previousMonthDate.getFullYear(),
    previousMonthDate.getMonth(),
    previousDaysElapsed,
    23,
    59,
    59,
    999
  );

  for (const t of transactions) {
    if (t.type === "income") income += t.amount;
    else if (t.type === "expense") expenses += t.amount;
    else if (t.type === "asset") totalAssets += t.amount;

    const date = new Date(t.created_at);
    if (t.type === "income") {
      if (date >= monthStart) monthlyIncome += t.amount;
      else if (date >= lastMonthStart && date <= previousWindowEnd) {
        lastIncome += t.amount;
      }
    } else if (t.type === "expense") {
      if (date >= monthStart) {
        monthlySpending += t.amount;
        monthlyExpenses += t.amount;
      } else if (date >= lastMonthStart && date <= previousWindowEnd) {
        lastExpenses += t.amount;
      }
    }
  }

  const currentRate = monthlySavingsRate(monthlyIncome, monthlyExpenses);
  const lastRate = monthlySavingsRate(lastIncome, lastExpenses);

  return {
    netBalance: income + totalAssets - expenses,
    monthlySpending,
    totalAssets,
    monthlyIncome,
    monthlyExpenses,
    savingsRate: currentRate,
    windows: {
      daysElapsed,
      current: windowLabel(daysElapsed, now.getMonth()),
      previous: windowLabel(previousDaysElapsed, previousMonthDate.getMonth()),
    },
    deltas: {
      monthlySpending: moneyDelta(monthlySpending, lastExpenses),
      income: moneyDelta(monthlyIncome, lastIncome),
      expenses: moneyDelta(monthlyExpenses, lastExpenses),
      savingsRate:
        currentRate === null || lastRate === null
          ? null
          : { value: currentRate - lastRate, percentage: null },
    },
  };
}
