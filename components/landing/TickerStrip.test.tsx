import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import TickerStrip from "@/components/landing/TickerStrip";

describe("TickerStrip", () => {
  it("renders one readable ledger region", () => {
    render(<TickerStrip />);

    expect(
      screen.getByRole("region", { name: /live ledger/i })
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/recent transactions/i)).toBeInTheDocument();
  });

  it("shows every sample entry in the marquee", () => {
    render(<TickerStrip />);

    for (const label of [
      "Salary",
      "Groceries",
      "Coffee",
      "Freelance",
      "Subscriptions",
      "Utilities",
      "Assets",
    ]) {
      expect(screen.getAllByText(label)).toHaveLength(2);
    }

    expect(screen.getAllByText("+$3,200.00")).toHaveLength(2);
    expect(screen.getAllByText("−$86.40")).toHaveLength(2);
  });

  it("keeps the duplicate list out of the accessibility tree", () => {
    const { container } = render(<TickerStrip />);

    const lists = container.querySelectorAll("ul");
    expect(lists).toHaveLength(2);
    expect(lists[0]).not.toHaveAttribute("aria-hidden");
    expect(lists[1]).toHaveAttribute("aria-hidden", "true");
  });
});
