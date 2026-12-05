import type { Transaction } from "@/types/transaction";
import {
  buildPayCycles,
  dayCountInclusive,
  detectPayAnchors,
  matchedWindow,
  median,
} from "@/lib/pay-cycle";

export type Delta = {
  value: number;
  percentage: number | null;
};

/**
 * The figures the cards show and the window they cover.
 *
 * In `cycle` mode the window starts on the day the salary actually landed and
 * runs to today; the comparison is the same day of the previous cycles. In
 * `calendar` mode — the fallback when no salary has been recorded yet — it is
 * the old month-to-date window, kept so the dashboard still works before the
 * first income entry.
 */
export type Summary = {
  netBalance: number;
  totalAssets: number;
  cycleIncome: number;
  cycleSpending: number;
  savingsRate: number | null;
  cycle: {
    mode: "cycle" | "calendar";
    /** Day the open cycle started, e.g. "19 Nov". Null in calendar mode. */
    startedOn: string | null;
    /** 1-based day inside the open cycle (payday is day 1). */
    dayIndex: number;
    /** "pay cycle since 19 Nov" or "this month". */
    label: string;
    /** How many completed cycles the comparison used (0–3). */
    baselineCount: number;
  };
  windows: {
    daysElapsed: number;
    current: string;
    previous: string;
  };
  deltas: {
    income: Delta;
    spending: Delta;
    savingsRate: Delta | null;
  };
};

export type CategoryTotal = {
  category: string;
  amount: number;
};

export type CategoryTail = {
  total: number;
  /** The largest categories, in the order supplied (the input is sorted). */
  visible: CategoryTotal[];
  /** Everything after the visible slice, collapsed into one row. */
  other: (CategoryTotal & { count: number }) | null;
};

/**
 * Collapse the long tail of category totals into a single Other row.
 *
 * Charts can only carry a handful of distinguishable slices. Keeping the
 * largest categories visible and grouping the remainder makes the ring honest
 * without turning the legend into a 23-item list.
 */
export function groupCategoryTail(
  categories: CategoryTotal[],
  limit = 7
): CategoryTail {
  const total = categories.reduce((sum, c) => sum + c.amount, 0);
  const safeLimit = Math.max(0, Math.floor(limit));
  const visible = categories.slice(0, safeLimit);
  const tail = categories.slice(safeLimit);

  if (tail.length === 0) return { total, visible, other: null };

  return {
    total,
    visible,
    other: {
      category: "Other",
      amount: tail.reduce((sum, c) => sum + c.amount, 0),
      count: tail.length,
    },
  };
}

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

function rateOf(income: number, expenses: number): number | null {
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

function formatDay(date: Date): string {
  return `${date.getDate()} ${MONTH_LABELS[date.getMonth()]}`;
}

function windowLabel(day: number, month: number): string {
  return `1–${day} ${MONTH_LABELS[month]}`;
}

type Totals = {
  income: number;
  spending: number;
};

/** Income and expenses created inside [start, end], both inclusive. */
function totalsBetween(
  transactions: Transaction[],
  start: Date,
  end: Date
): Totals {
  let income = 0;
  let spending = 0;

  for (const t of transactions) {
    const date = new Date(t.created_at);
    if (Number.isNaN(date.getTime()) || date < start || date > end) continue;
    if (t.type === "income") income += t.amount;
    else if (t.type === "expense") spending += t.amount;
  }

  return { income, spending };
}

function allTimeTotals(transactions: Transaction[]): {
  income: number;
  expenses: number;
  assets: number;
} {
  let income = 0;
  let expenses = 0;
  let assets = 0;

  for (const t of transactions) {
    if (t.type === "income") income += t.amount;
    else if (t.type === "expense") expenses += t.amount;
    else if (t.type === "asset") assets += t.amount;
  }

  return { income, expenses, assets };
}

function cycleSummary(
  transactions: Transaction[],
  allTime: ReturnType<typeof allTimeTotals>,
  now: Date
): Summary {
  const anchors = detectPayAnchors(transactions, now);
  const cycles = buildPayCycles(anchors, now);
  const current = cycles[cycles.length - 1];
  const dayIndex = dayCountInclusive(current.start, now);
  const currentTotals = totalsBetween(transactions, current.start, now);

  // The three completed cycles before the open one, newest last. A previous
  // cycle always starts on its salary, so its matched window contains the
  // income the comparison needs — no zero-income month.
  const previous = cycles.slice(0, -1).slice(-3);
  const matches = previous.map((cycle) => {
    const window = matchedWindow(cycle, dayIndex);
    return { ...totalsBetween(transactions, window.start, window.end), ...window };
  });

  const baselineIncome = median(matches.map((match) => match.income));
  const baselineDailyRate = median(
    matches.map((match) => match.spending / match.days)
  );
  const baselineSavings = median(
    matches
      .map((match) => rateOf(match.income, match.spending))
      .filter((rate): rate is number => rate !== null)
  );

  const savingsRate = rateOf(currentTotals.income, currentTotals.spending);
  const currentDailyRate = currentTotals.spending / dayIndex;
  const expectedSpending =
    baselineDailyRate === null ? null : baselineDailyRate * dayIndex;
  const nearest = matches[matches.length - 1];

  return {
    netBalance: allTime.income + allTime.assets - allTime.expenses,
    totalAssets: allTime.assets,
    cycleIncome: currentTotals.income,
    cycleSpending: currentTotals.spending,
    savingsRate,
    cycle: {
      mode: "cycle",
      startedOn: formatDay(current.start),
      dayIndex,
      label: `pay cycle since ${formatDay(current.start)}`,
      baselineCount: matches.length,
    },
    windows: {
      daysElapsed: dayIndex,
      current: `${formatDay(current.start)} – ${formatDay(now)}`,
      previous: nearest
        ? `${formatDay(nearest.start)} – ${formatDay(nearest.end)}`
        : "",
    },
    deltas: {
      income:
        baselineIncome === null
          ? { value: 0, percentage: null }
          : moneyDelta(currentTotals.income, baselineIncome),
      spending: {
        // Money difference against what the matched days usually cost, so the
        // value stays in currency rather than "$/day".
        value:
          expectedSpending === null
            ? 0
            : currentTotals.spending - expectedSpending,
        percentage:
          baselineDailyRate === null || baselineDailyRate === 0
            ? null
            : ((currentDailyRate - baselineDailyRate) / baselineDailyRate) * 100,
      },
      savingsRate:
        savingsRate === null || baselineSavings === null
          ? null
          : { value: savingsRate - baselineSavings, percentage: null },
    },
  };
}

/**
 * Fallback for accounts with no income yet: month-to-date against the same
 * days of the previous month, exactly as the cards did before pay cycles.
 */
function calendarSummary(
  transactions: Transaction[],
  allTime: ReturnType<typeof allTimeTotals>,
  now: Date
): Summary {
  let monthlyIncome = 0;
  let monthlySpending = 0;
  let lastIncome = 0;
  let lastExpenses = 0;

  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const previousMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const daysElapsed = now.getDate();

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
    const date = new Date(t.created_at);
    if (t.type === "income") {
      if (date >= monthStart && date <= now) monthlyIncome += t.amount;
      else if (date >= previousMonthDate && date <= previousWindowEnd) {
        lastIncome += t.amount;
      }
    } else if (t.type === "expense") {
      if (date >= monthStart && date <= now) monthlySpending += t.amount;
      else if (date >= previousMonthDate && date <= previousWindowEnd) {
        lastExpenses += t.amount;
      }
    }
  }

  const currentRate = rateOf(monthlyIncome, monthlySpending);
  const lastRate = rateOf(lastIncome, lastExpenses);

  return {
    netBalance: allTime.income + allTime.assets - allTime.expenses,
    totalAssets: allTime.assets,
    cycleIncome: monthlyIncome,
    cycleSpending: monthlySpending,
    savingsRate: currentRate,
    cycle: {
      mode: "calendar",
      startedOn: null,
      dayIndex: daysElapsed,
      label: "this month",
      baselineCount: 0,
    },
    windows: {
      daysElapsed,
      current: windowLabel(daysElapsed, now.getMonth()),
      previous: windowLabel(previousDaysElapsed, previousMonthDate.getMonth()),
    },
    deltas: {
      income: moneyDelta(monthlyIncome, lastIncome),
      spending: moneyDelta(monthlySpending, lastExpenses),
      savingsRate:
        currentRate === null || lastRate === null
          ? null
          : { value: currentRate - lastRate, percentage: null },
    },
  };
}

export function computeSummary(
  transactions: Transaction[],
  now: Date = new Date()
): Summary {
  const allTime = allTimeTotals(transactions);

  if (detectPayAnchors(transactions, now).length === 0) {
    return calendarSummary(transactions, allTime, now);
  }

  return cycleSummary(transactions, allTime, now);
}
