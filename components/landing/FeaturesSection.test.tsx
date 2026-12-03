import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import FeaturesSection from "@/components/landing/FeaturesSection";

const tabs = [
  "One place",
  "Type to log",
  "Real time",
  "Categories",
  "Payday",
  "Open source",
];

const panels = [
  "Track it all in one place",
  "Log transactions by typing",
  "Know your numbers in real time",
  "See where your money goes",
  "Comparisons that follow your payday",
  "One-click sign-in, open source",
];

describe("FeaturesSection", () => {
  it("renders the section heading and all six feature tabs", () => {
    render(<FeaturesSection />);

    expect(
      screen.getByRole("heading", {
        name: /everything you need to take control of your money/i,
      })
    ).toBeInTheDocument();

    const tablist = screen.getByRole("tablist", {
      name: /budgetiq features/i,
    });
    for (const label of tabs) {
      expect(
        within(tablist).getByRole("tab", { name: label })
      ).toBeInTheDocument();
    }
  });

  it("opens on the account overview and keeps one tab selected", () => {
    render(<FeaturesSection />);

    expect(
      screen.getByRole("tab", { name: "One place" })
    ).toHaveAttribute("aria-selected", "true");
    expect(
      screen.getByRole("heading", { name: panels[0] })
    ).toBeInTheDocument();
    expect(screen.getByText(/income, expenses, and assets/i)).toBeInTheDocument();
  });

  it("switches the panel to every feature", () => {
    render(<FeaturesSection />);

    for (let index = 0; index < tabs.length; index += 1) {
      fireEvent.click(screen.getByRole("tab", { name: tabs[index] }));

      expect(screen.getByRole("tab", { name: tabs[index] })).toHaveAttribute(
        "aria-selected",
        "true"
      );
      expect(
        screen.getByRole("heading", { name: panels[index] })
      ).toBeInTheDocument();
    }
  });

  it("shows the AI natural-language logging example on its tab", () => {
    render(<FeaturesSection />);

    fireEvent.click(screen.getByRole("tab", { name: "Type to log" }));

    expect(
      screen.getAllByText(/i spent \$15 on coffee/i).length
    ).toBeGreaterThan(0);
  });

  it("moves the selection with the arrow keys", () => {
    render(<FeaturesSection />);

    const first = screen.getByRole("tab", { name: "One place" });
    first.focus();
    fireEvent.keyDown(first, { key: "ArrowRight" });

    expect(screen.getByRole("tab", { name: "Type to log" })).toHaveAttribute(
      "aria-selected",
      "true"
    );
    expect(
      screen.getByRole("heading", { name: panels[1] })
    ).toBeInTheDocument();
  });
});
