import { describe, expect, it } from "vitest";
import { computeSummary, groupCategoryTail } from "@/lib/summary";
import type { Transaction, TransactionScope } from "@/types/transaction";

const NOW = new Date(2026, 2, 15, 9);

function at(year: number, month: number, day: number, hour = 12): string {
  return new Date(year, month, day, hour).toISOString();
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

describe("computeSummary calendar fallback", () => {
  it("compares month-to-date with the same days of last month when there is no salary", () => {
    const summary = computeSummary(
      [
        transaction("expense", 100, at(2026, 2, 2)),
        transaction("expense", 100, at(2026, 1, 2)),
        transaction("expense", 900, at(2026, 1, 20)), // outside 1–15 Feb
      ],
      new Date(2026, 2, 15, 9)
    );

    expect(summary.cycle.mode).toBe("calendar");
    expect(summary.cycle.label).toBe("this month");
    expect(summary.cycle.baselineCount).toBe(0);
    expect(summary.cycleSpending).toBe(100);
    expect(summary.savingsRate).toBeNull();
    expect(summary.windows.previous).toBe("1–15 Feb");
    expect(summary.deltas.spending.value).toBe(0);
    expect(summary.deltas.savingsRate).toBeNull();
    expect(summary.netBalance).toBe(-1100);
  });
});

describe("computeSummary pay cycles", () => {
  it("anchors on the salary date and compares the same day of the previous cycle", () => {
    const summary = computeSummary(
      [
        transaction("income", 5000, at(2026, 1, 9)),
        transaction("income", 5000, at(2026, 2, 6)),
        transaction("expense", 200, at(2026, 1, 10)),
        transaction("expense", 300, at(2026, 1, 12)),
        transaction("expense", 400, at(2026, 2, 7)),
      ],
      NOW
    );

    expect(summary.cycle.mode).toBe("cycle");
    expect(summary.cycle.startedOn).toBe("6 Mar");
    expect(summary.cycle.dayIndex).toBe(10);
    expect(summary.cycle.label).toBe("pay cycle since 6 Mar");
    expect(summary.cycle.baselineCount).toBe(1);
    expect(summary.windows.current).toBe("6 Mar – 15 Mar");
    expect(summary.windows.previous).toBe("9 Feb – 18 Feb");

    expect(summary.cycleIncome).toBe(5000);
    expect(summary.cycleSpending).toBe(400);
    expect(summary.deltas.income.value).toBe(0);
    expect(summary.deltas.spending.value).toBe(-100);
    expect(summary.deltas.spending.percentage).toBeCloseTo(-20);
    expect(summary.savingsRate).toBeCloseTo(0.92);
    expect(summary.deltas.savingsRate?.value).toBeCloseTo(0.02);
  });

  it("does not jump when the payday moves earlier or later", () => {
    const shared = [
      transaction("income", 5000, at(2026, 0, 8)),
      transaction("income", 5000, at(2026, 1, 9)),
      transaction("expense", 100, at(2026, 0, 10)),
      transaction("expense", 100, at(2026, 1, 10)),
    ];

    const beforePayday = computeSummary(shared, new Date(2026, 2, 4, 9));
    const afterPayday = computeSummary(
      [
        ...shared,
        transaction("income", 5000, at(2026, 2, 6)),
        transaction("expense", 100, at(2026, 2, 7)),
      ],
      new Date(2026, 2, 7, 9)
    );

    expect(beforePayday.cycle.startedOn).toBe("9 Feb");
    expect(afterPayday.cycle.startedOn).toBe("6 Mar");
    expect(beforePayday.deltas.income.value).toBe(0);
    expect(afterPayday.deltas.income.value).toBe(0);
    expect(beforePayday.deltas.savingsRate).not.toBeNull();
    expect(afterPayday.deltas.savingsRate).not.toBeNull();
  });

  it("does not start a cycle on a bonus", () => {
    const summary = computeSummary(
      [
        transaction("income", 5000, at(2026, 1, 9)),
        transaction("income", 900, at(2026, 1, 20)),
        transaction("income", 5000, at(2026, 2, 6)),
      ],
      NOW
    );

    expect(summary.cycle.startedOn).toBe("6 Mar");
    expect(summary.cycle.dayIndex).toBe(10);
  });

  it("counts every income in the cycle, not only the salary", () => {
    const summary = computeSummary(
      [
        transaction("income", 5000, at(2026, 1, 9)),
        transaction("income", 500, at(2026, 1, 12)),
        transaction("income", 5000, at(2026, 2, 6)),
        transaction("income", 500, at(2026, 2, 10)),
        transaction("expense", 100, at(2026, 2, 7)),
      ],
      NOW
    );

    expect(summary.cycleIncome).toBe(5500);
    expect(summary.deltas.income.value).toBe(0);
  });

  it("reports no comparison for the first cycle", () => {
    const summary = computeSummary(
      [
        transaction("income", 5000, at(2026, 2, 6)),
        transaction("expense", 100, at(2026, 2, 7)),
      ],
      NOW
    );

    expect(summary.cycle.baselineCount).toBe(0);
    expect(summary.cycle.label).toBe("pay cycle since 6 Mar");
    expect(summary.deltas.income).toEqual({ value: 0, percentage: null });
    expect(summary.deltas.savingsRate).toBeNull();
    expect(summary.savingsRate).toBeCloseTo(0.98);
  });

  it("compares spending by daily rate against the median of three cycles", () => {
    const summary = computeSummary(
      [
        transaction("income", 5000, at(2025, 11, 6)),
        transaction("income", 5000, at(2026, 0, 6)),
        transaction("income", 5000, at(2026, 1, 6)),
        transaction("income", 5000, at(2026, 2, 6)),
        transaction("expense", 100, at(2025, 11, 8)),
        transaction("expense", 100, at(2026, 0, 8)),
        transaction("expense", 100, at(2026, 1, 8)),
        transaction("expense", 150, at(2026, 2, 8)),
      ],
      NOW
    );

    expect(summary.cycle.baselineCount).toBe(3);
    expect(summary.cycleSpending).toBe(150);
    // 15/day now against 10/day in the matched windows, 10 days in.
    expect(summary.deltas.spending.value).toBe(50);
    expect(summary.deltas.spending.percentage).toBeCloseTo(50);
  });

  it("keeps the previous cycle open when this month's salary is late", () => {
    const summary = computeSummary(
      [
        transaction("income", 5000, at(2026, 1, 6)),
        transaction("expense", 100, at(2026, 2, 1)),
      ],
      new Date(2026, 2, 4, 9)
    );

    expect(summary.cycle.startedOn).toBe("6 Feb");
    expect(summary.cycle.dayIndex).toBe(27);
    expect(summary.cycle.baselineCount).toBe(0);
  });
});

describe("groupCategoryTail", () => {
  it("keeps the largest categories and groups the long tail", () => {
    const categories = Array.from({ length: 10 }, (_, index) => ({
      category: `Category ${index + 1}`,
      amount: 100 - index * 5,
    }));

    const grouped = groupCategoryTail(categories, 7);

    expect(grouped.total).toBe(775);
    expect(grouped.visible).toHaveLength(7);
    expect(grouped.other).toEqual({
      category: "Other",
      amount: 180,
      count: 3,
    });
  });

  it("does not invent an Other row when everything fits", () => {
    const grouped = groupCategoryTail(
      [
        { category: "Rent", amount: 1200 },
        { category: "Food", amount: 40 },
      ],
      7
    );

    expect(grouped.total).toBe(1240);
    expect(grouped.visible).toHaveLength(2);
    expect(grouped.other).toBeNull();
  });

  it("handles an empty list", () => {
    expect(groupCategoryTail([], 7)).toEqual({
      total: 0,
      visible: [],
      other: null,
    });
  });
});
