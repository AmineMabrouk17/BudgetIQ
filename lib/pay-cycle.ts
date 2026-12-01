import type { Transaction } from "@/types/transaction";

export type PayAnchor = {
  /** The day the salary landed. */
  at: Date;
  amount: number;
};

export type PayCycle = {
  /** First day of the cycle, inclusive. */
  start: Date;
  /** Last day of the cycle, inclusive. */
  end: Date;
  /** Number of calendar days the cycle covers (at least 1). */
  days: number;
  /** True for the cycle that is still running. */
  open: boolean;
};

export type MatchedWindow = {
  start: Date;
  end: Date;
  days: number;
};

const DAY_MS = 24 * 60 * 60 * 1000;

/** Two salary-like incomes closer than this are one payday, not two cycles. */
const MIN_ANCHOR_GAP_DAYS = 20;

/** A payday carries at least this share of a typical month's income. */
const PAYDAY_SHARE_OF_TYPICAL_MONTH = 0.5;

export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function daysBetween(start: Date, end: Date): number {
  return Math.round(
    (startOfDay(end).getTime() - startOfDay(start).getTime()) / DAY_MS
  );
}

export function dayCountInclusive(start: Date, end: Date): number {
  return Math.max(1, daysBetween(start, end) + 1);
}

export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[middle];
  return (sorted[middle - 1] + sorted[middle]) / 2;
}

/**
 * Finds the day each month's salary landed.
 *
 * There is deliberately no configured payday: salary that moves between the
 * 5th and the 12th would break a fixed date every month. The anchor is the
 * largest income of each calendar month, kept only when it carries a real
 * share of a typical month's income so a bonus or an invoice cannot start a
 * cycle of its own. Months without such an income simply do not start a cycle.
 */
export function detectPayAnchors(
  transactions: Transaction[],
  now: Date = new Date()
): PayAnchor[] {
  const incomes = transactions
    .filter((transaction) => transaction.type === "income")
    .map((transaction) => ({
      at: new Date(transaction.created_at),
      amount: transaction.amount,
    }))
    .filter(
      ({ at, amount }) =>
        Number.isFinite(at.getTime()) &&
        Number.isFinite(amount) &&
        amount > 0 &&
        at <= now
    )
    .sort((a, b) => a.at.getTime() - b.at.getTime());

  if (incomes.length === 0) return [];

  const monthTotals = new Map<string, number>();
  for (const { at, amount } of incomes) {
    const key = `${at.getFullYear()}-${at.getMonth()}`;
    monthTotals.set(key, (monthTotals.get(key) ?? 0) + amount);
  }
  const typicalMonth = median([...monthTotals.values()]) ?? 0;
  const threshold = typicalMonth * PAYDAY_SHARE_OF_TYPICAL_MONTH;

  const largestByMonth = new Map<string, PayAnchor>();
  for (const income of incomes) {
    const key = `${income.at.getFullYear()}-${income.at.getMonth()}`;
    const current = largestByMonth.get(key);
    if (!current || income.amount > current.amount) {
      largestByMonth.set(key, income);
    }
  }

  let candidates = [...largestByMonth.values()].sort(
    (a, b) => a.at.getTime() - b.at.getTime()
  );

  // A month whose largest income is below the threshold is an irregular
  // income month (freelance only, a partial month, a transfer). When no month
  // qualifies at all, fall back to every month's largest income rather than
  // giving up on cycles entirely.
  const significant = candidates.filter(
    (candidate) => candidate.amount >= threshold
  );
  if (significant.length > 0) candidates = significant;

  const anchors: PayAnchor[] = [];
  for (const candidate of candidates) {
    const last = anchors[anchors.length - 1];
    if (last && daysBetween(last.at, candidate.at) < MIN_ANCHOR_GAP_DAYS) {
      // Salary paid early across a month boundary, or a bonus beside it:
      // keep the larger payment as the single anchor.
      if (candidate.amount > last.amount) anchors[anchors.length - 1] = candidate;
      continue;
    }
    anchors.push(candidate);
  }

  return anchors;
}

/**
 * Turns anchors into cycles. Each cycle ends the day before the next payday;
 * the last one stays open and ends today.
 */
export function buildPayCycles(
  anchors: PayAnchor[],
  now: Date = new Date()
): PayCycle[] {
  return anchors.map((anchor, index) => {
    const next = anchors[index + 1];
    const start = startOfDay(anchor.at);
    const end = next ? addDays(startOfDay(next.at), -1) : startOfDay(now);
    return {
      start,
      end,
      days: dayCountInclusive(start, end),
      open: !next,
    };
  });
}

/**
 * The same elapsed days of a previous cycle, capped at that cycle's length.
 * Used so "day 7 of this cycle" is compared with "day 7 of that cycle" even
 * when the payday moved.
 */
export function matchedWindow(
  cycle: PayCycle,
  dayIndex: number
): MatchedWindow {
  const days = Math.max(1, Math.min(dayIndex, cycle.days));
  return {
    start: cycle.start,
    end: addDays(cycle.start, days - 1),
    days,
  };
}
