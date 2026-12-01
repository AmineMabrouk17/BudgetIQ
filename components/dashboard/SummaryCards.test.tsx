import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import SummaryCards from "@/components/dashboard/SummaryCards";
import type { Summary } from "@/lib/summary";

function makeSummary(overrides: Partial<Summary> = {}): Summary {
  return {
    netBalance: 0,
    totalAssets: 0,
    cycleIncome: 0,
    cycleSpending: 0,
    savingsRate: null,
    cycle: {
      mode: "cycle",
      startedOn: "19 Nov",
      dayIndex: 13,
      label: "pay cycle since 19 Nov",
      baselineCount: 3,
    },
    windows: {
      daysElapsed: 13,
      current: "19 Nov – 1 Dec",
      previous: "19 Oct – 31 Oct",
    },
    deltas: {
      income: { value: 0, percentage: null },
      spending: { value: 0, percentage: null },
      savingsRate: null,
    },
    ...overrides,
  };
}

const summary = makeSummary({
  netBalance: 15000,
  totalAssets: 10000,
  cycleIncome: 5000,
  cycleSpending: 2000,
  savingsRate: 0.6,
  deltas: {
    income: { value: 1000, percentage: 25 },
    spending: { value: -1000, percentage: -33.33 },
    savingsRate: { value: 0.1, percentage: null },
  },
});

describe("SummaryCards", () => {
  it("renders the four cards with the pay-cycle window", () => {
    render(<SummaryCards summary={summary} hasTransactions />);

    expect(screen.getByText("Net Balance")).toBeInTheDocument();
    expect(screen.getByText(/all time/)).toBeInTheDocument();
    expect(screen.getByText("Income")).toBeInTheDocument();
    expect(screen.getByText("Spending")).toBeInTheDocument();
    expect(screen.getByText("Savings Rate")).toBeInTheDocument();
    expect(screen.getAllByText(/pay cycle since 19 Nov/).length).toBe(3);
  });

  it("compares against the median of the last cycles", () => {
    render(<SummaryCards summary={summary} hasTransactions />);

    expect(
      screen.getAllByText(/vs median of last 3 cycles \(day 1–13\)/).length
    ).toBe(3);
  });

  it("shows the first-cycle notice instead of a fake delta", () => {
    render(
      <SummaryCards
        summary={makeSummary({
          cycle: { ...makeSummary().cycle, baselineCount: 0 },
        })}
        hasTransactions
      />
    );

    expect(
      screen.getAllByText(/first cycle since 19 Nov — no comparison yet/).length
    ).toBe(3);
  });

  it("falls back to the calendar window when no salary is recorded", () => {
    render(
      <SummaryCards
        summary={makeSummary({
          cycle: {
            mode: "calendar",
            startedOn: null,
            dayIndex: 15,
            label: "this month",
            baselineCount: 0,
          },
          windows: {
            daysElapsed: 15,
            current: "1–15 Mar",
            previous: "1–15 Feb",
          },
        })}
        hasTransactions
      />
    );

    expect(screen.getAllByText(/vs 1–15 Feb/).length).toBe(3);
    expect(screen.getAllByText(/this month/).length).toBe(3);
  });

  it("shows the empty-state hint only when there are no transactions", () => {
    const { rerender } = render(
      <SummaryCards summary={summary} hasTransactions={false} />
    );
    expect(screen.getByText(/no transactions yet/i)).toBeInTheDocument();

    rerender(<SummaryCards summary={summary} hasTransactions />);
    expect(screen.queryByText(/no transactions yet/i)).not.toBeInTheDocument();
  });

  it("matches the summary snapshot", () => {
    const { container } = render(
      <SummaryCards summary={summary} hasTransactions />
    );
    expect(container).toMatchSnapshot();
  });
});
