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
    expect(screen.getByText("all time")).toBeInTheDocument();
    expect(screen.getByText("Income")).toBeInTheDocument();
    expect(screen.getByText("Spending")).toBeInTheDocument();
    expect(screen.getByText("Savings Rate")).toBeInTheDocument();
    expect(screen.getAllByText("pay cycle since 19 Nov")).toHaveLength(3);
  });

  it("splits the comparison into a short delta and a muted context line", () => {
    render(<SummaryCards summary={summary} hasTransactions />);

    expect(
      screen.getAllByText("vs median of last 3 cycles, day 1–13")
    ).toHaveLength(3);
    expect(screen.getByText("+$1,000.00")).toBeInTheDocument();
    expect(screen.getByText("(+25.0%)")).toBeInTheDocument();
    expect(screen.getByText("−$1,000.00")).toBeInTheDocument();
    expect(screen.getByText("(−33.3%)")).toBeInTheDocument();
    expect(screen.getByText("+10.0 pp")).toBeInTheDocument();
  });

  it("describes each delta in full for screen readers and tooltips", () => {
    render(<SummaryCards summary={summary} hasTransactions />);

    expect(
      screen.getByText(
        "Income is up $1,000.00 (+25.0%) vs median of last 3 cycles, day 1–13. That is better than usual.",
        { selector: ".sr-only" }
      )
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Spending is down $1,000.00 (−33.3%) vs median of last 3 cycles, day 1–13. That is better than usual.",
        { selector: ".sr-only" }
      )
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Savings rate is up 10.0 pp vs median of last 3 cycles, day 1–13. That is better than usual.",
        { selector: ".sr-only" }
      )
    ).toBeInTheDocument();
  });

  it("marks rising spending and falling savings negative, flat income neutral", () => {
    render(
      <SummaryCards
        summary={makeSummary({
          netBalance: 15000,
          cycleIncome: 1000,
          cycleSpending: 761,
          deltas: {
            income: { value: 0, percentage: null },
            spending: { value: 761, percentage: 12.3 },
            savingsRate: { value: -0.175, percentage: null },
          },
        })}
        hasTransactions
      />
    );

    expect(screen.getByText("+$761.00").parentElement).toHaveClass("text-error");
    expect(screen.getByText("−17.5 pp").parentElement).toHaveClass("text-error");
    expect(screen.getByText("$0.00").parentElement).toHaveClass(
      "text-base-content/70"
    );

    expect(
      screen.getByText(
        /Spending is up \$761\.00 \(\+12\.3%\).*That is worse than usual\./,
        { selector: ".sr-only" }
      )
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /Savings rate is down 17\.5 pp.*That is worse than usual\./,
        { selector: ".sr-only" }
      )
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /Income is unchanged at \$0\.00.*in line with your usual cycle\./,
        { selector: ".sr-only" }
      )
    ).toBeInTheDocument();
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

    expect(screen.getAllByText("First cycle since 19 Nov")).toHaveLength(3);
    expect(screen.getAllByText("No comparison yet")).toHaveLength(3);
    expect(screen.queryByText(/^[+−]\$/)).not.toBeInTheDocument();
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

    expect(screen.getAllByText("vs 1–15 Feb")).toHaveLength(3);
    expect(screen.getAllByText("this month")).toHaveLength(3);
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
