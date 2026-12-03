import { describe, expect, it } from "vitest";
import {
  buildPayCycles,
  detectPayAnchors,
  matchedWindow,
  median,
} from "@/lib/pay-cycle";
import type { Transaction } from "@/types/transaction";

function income(amount: number, year: number, month: number, day: number) {
  return {
    id: `income-${amount}-${year}-${month}-${day}`,
    user_id: "user-1",
    type: "income" as const,
    title: "Salary",
    amount,
    category: "Salary",
    created_at: new Date(year, month, day, 9).toISOString(),
    scope: "personal" as const,
  };
}

function expense(amount: number, year: number, month: number, day: number) {
  return {
    ...income(amount, year, month, day),
    id: `expense-${amount}-${year}-${month}-${day}`,
    type: "expense" as const,
    title: "Expense",
  };
}

function transactions(...rows: Transaction[]): Transaction[] {
  return rows;
}

describe("median", () => {
  it("returns the middle value and averages an even count", () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 3, 2])).toBe(2.5);
    expect(median([])).toBeNull();
  });
});

describe("detectPayAnchors", () => {
  it("anchors on the largest income of each month", () => {
    const anchors = detectPayAnchors(
      transactions(
        income(5000, 2026, 1, 9),
        income(300, 2026, 1, 20), // invoice, not the salary
        income(5200, 2026, 2, 6)
      ),
      new Date(2026, 2, 15)
    );

    expect(anchors).toHaveLength(2);
    expect(anchors[0].amount).toBe(5000);
    expect(anchors[1].amount).toBe(5200);
    expect(anchors[1].at.getDate()).toBe(6);
  });

  it("ignores a month whose largest income is not salary-like", () => {
    const anchors = detectPayAnchors(
      transactions(
        income(400, 2026, 0, 15), // January: only a small invoice
        income(5000, 2026, 1, 9),
        income(5200, 2026, 2, 6)
      ),
      new Date(2026, 2, 15)
    );

    expect(anchors.map((anchor) => anchor.at.getMonth())).toEqual([1, 2]);
  });

  it("merges two anchors closer than 20 days, keeping the larger", () => {
    const anchors = detectPayAnchors(
      transactions(
        income(3000, 2026, 1, 20),
        income(5000, 2026, 1, 24), // paid early for the next month
        income(5000, 2026, 2, 20)
      ),
      new Date(2026, 2, 25)
    );

    expect(anchors).toHaveLength(2);
    expect(anchors[0].amount).toBe(5000);
    expect(anchors[0].at.getDate()).toBe(24);
  });

  it("returns nothing when there is no income", () => {
    expect(
      detectPayAnchors(transactions(expense(100, 2026, 2, 2)))
    ).toEqual([]);
  });
});

describe("buildPayCycles and matchedWindow", () => {
  const anchors = detectPayAnchors(
    transactions(
      income(5000, 2026, 0, 5),
      income(5000, 2026, 1, 9),
      income(5000, 2026, 2, 6)
    ),
    new Date(2026, 2, 15)
  );

  it("ends a cycle the day before the next payday", () => {
    const cycles = buildPayCycles(anchors, new Date(2026, 2, 15));

    expect(cycles.map((cycle) => cycle.days)).toEqual([35, 25, 10]);
    expect(cycles[0].end.getDate()).toBe(8);
    expect(cycles[0].end.getMonth()).toBe(1);
    expect(cycles[2].open).toBe(true);
  });

  it("matches the same elapsed day and caps at the cycle length", () => {
    const cycles = buildPayCycles(anchors, new Date(2026, 2, 15));
    const window = matchedWindow(cycles[0], 40);

    expect(window.days).toBe(35);
    expect(window.start.getDate()).toBe(5);
    expect(window.end.getDate()).toBe(8);
  });
});
