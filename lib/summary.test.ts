import { describe, expect, it } from "vitest";
import { computeSummary } from "@/lib/summary";
import type { Transaction, TransactionScope } from "@/types/transaction";

const NOW = new Date(2026, 2, 15);

function at(year: number, month: number, day: number): string {
  return new Date(year, month, day, 12).toISOString();
}

function transaction(
  type: Transaction["type"],
  amount: number,
  created_at: string,
  scope: TransactionScope = "personal"
): Transaction {
  return {
    id: `${type}-${amount}-${created_at}-${scope}`,
    user_id: "user-1",
    type,
    title: "Test transaction",
    amount,
    category: "General",
    created_at,
    scope,
  };
}

describe("computeSummary", () => {
  it("reports current-month income, expenses, and savings rate", () => {
    const summary = computeSummary(
      [
        transaction("income", 5000, at(2026, 2, 5)),
        transaction("expense", 1200, at(2026, 2, 10)),
        transaction("expense", 800, at(2026, 2, 20)),
        transaction("asset", 10000, at(2026, 0, 2)),
      ],
      NOW
    );

    expect(summary.monthlyIncome).toBe(5000);
    expect(summary.monthlyExpenses).toBe(2000);
    expect(summary.monthlySpending).toBe(2000);
    expect(summary.savingsRate).toBeCloseTo(0.6);
    expect(summary.netBalance).toBe(13000);
    expect(summary.totalAssets).toBe(10000);
  });

  it("returns a savings rate of 1 when the month only has income", () => {
    const summary = computeSummary(
      [transaction("income", 3000, at(2026, 2, 5))],
      NOW
    );

    expect(summary.monthlyIncome).toBe(3000);
    expect(summary.monthlyExpenses).toBe(0);
    expect(summary.savingsRate).toBe(1);
  });

  it("allows a negative savings rate when expenses exceed income", () => {
    const summary = computeSummary(
      [
        transaction("income", 1000, at(2026, 2, 5)),
        transaction("expense", 2000, at(2026, 2, 6)),
      ],
      NOW
    );

    expect(summary.savingsRate).toBeCloseTo(-1);
  });

  it("deltas compare each monthly figure against last month", () => {
    const summary = computeSummary(
      [
        transaction("income", 4000, at(2026, 1, 10)),
        transaction("expense", 3000, at(2026, 1, 12)),
        transaction("income", 5000, at(2026, 2, 3)),
        transaction("expense", 2000, at(2026, 2, 4)),
      ],
      NOW
    );

    expect(summary.deltas.income.value).toBe(1000);
    expect(summary.deltas.income.percentage).toBeCloseTo(25);
    expect(summary.deltas.expenses.value).toBe(-1000);
    expect(summary.deltas.expenses.percentage).toBeCloseTo(-100 / 3);
    expect(summary.deltas.monthlySpending.value).toBe(-1000);
    expect(summary.deltas.monthlySpending.percentage).toBeCloseTo(-100 / 3);
    expect(summary.deltas.savingsRate?.value).toBeCloseTo(0.35);
    expect(summary.deltas.savingsRate?.percentage).toBeNull();
  });

  it("counts month-boundary transactions toward the correct period", () => {
    const summary = computeSummary(
      [
        transaction("income", 1000, new Date(2026, 2, 1).toISOString()),
        transaction("income", 500, new Date(2026, 1, 1).toISOString()),
        transaction("income", 2500, at(2026, 0, 15)),
      ],
      NOW
    );

    expect(summary.monthlyIncome).toBe(1000);
    expect(summary.deltas.income.value).toBe(500);
    expect(summary.deltas.income.percentage).toBeCloseTo(100);
    expect(summary.netBalance).toBe(4000);
  });

  it("leaves the savings rate null when the month has no income", () => {
    const summary = computeSummary(
      [transaction("expense", 500, at(2026, 2, 5))],
      NOW
    );

    expect(summary.monthlyIncome).toBe(0);
    expect(summary.monthlyExpenses).toBe(500);
    expect(summary.savingsRate).toBeNull();
    expect(summary.deltas.savingsRate).toBeNull();
  });

  it("reports no savings-rate delta when either month has no income", () => {
    const summary = computeSummary(
      [
        transaction("income", 1000, at(2026, 1, 10)),
        transaction("expense", 200, at(2026, 1, 11)),
      ],
      NOW
    );

    expect(summary.monthlyIncome).toBe(0);
    expect(summary.savingsRate).toBeNull();
    expect(summary.deltas.income.value).toBe(-1000);
    expect(summary.deltas.income.percentage).toBeCloseTo(-100);
    expect(summary.deltas.savingsRate).toBeNull();
  });

  it("reports a null percentage when the previous month had no figure", () => {
    const summary = computeSummary(
      [transaction("income", 1000, at(2026, 2, 5))],
      NOW
    );

    expect(summary.deltas.income.value).toBe(1000);
    expect(summary.deltas.income.percentage).toBeNull();
  });
});

describe("computeSummary comparison window", () => {
  // Regression: month-to-date was compared against a whole previous month, so
  // on the 3rd of a normal month the Spending card read "−80%" — a calendar
  // artefact, not a comparison.
  it("compares month-to-date against the same days of last month", () => {
    const now = new Date(2026, 2, 3); // 3 March 2026
    const summary = computeSummary(
      [
        transaction("expense", 100, at(2026, 1, 2)), // 2 Feb — inside 1–3 Feb
        transaction("expense", 900, at(2026, 1, 20)), // 20 Feb — outside
        transaction("expense", 200, at(2026, 2, 2)), // 2 Mar — MTD
      ],
      now
    );

    expect(summary.monthlySpending).toBe(200);
    expect(summary.deltas.monthlySpending.value).toBe(100);
    expect(summary.deltas.monthlySpending.percentage).toBeCloseTo(100);
  });

  it("uses the elapsed day count as the previous window's last day", () => {
    const now = new Date(2026, 2, 15);
    const summary = computeSummary(
      [
        transaction("expense", 50, at(2026, 1, 15)), // 15 Feb — last day of window
        transaction("expense", 500, at(2026, 1, 16)), // 16 Feb — outside
        transaction("expense", 100, at(2026, 2, 10)),
      ],
      now
    );

    expect(summary.deltas.monthlySpending.value).toBe(50);
  });

  it("reports the windows it compared so the label can state them", () => {
    const now = new Date(2026, 2, 3);
    const summary = computeSummary([], now);

    expect(summary.windows.current).toBe("1–3 Mar");
    expect(summary.windows.previous).toBe("1–3 Feb");
    expect(summary.windows.daysElapsed).toBe(3);
  });

  it("clamps the previous window to a short month", () => {
    const now = new Date(2026, 2, 31); // 31 March, February has 28 days
    const summary = computeSummary(
      [
        transaction("expense", 40, at(2026, 1, 28)), // last February day
        transaction("expense", 100, at(2026, 2, 30)),
      ],
      now
    );

    expect(summary.windows.previous).toBe("1–28 Feb");
    expect(summary.deltas.monthlySpending.value).toBe(60);
  });
});
