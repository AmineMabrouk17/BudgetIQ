import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import ProofSection from "@/components/landing/ProofSection";

const HEADING = "Log a transaction the way you say it.";
const COPY =
  "Type “I spent $45 on groceries today” and BudgetIQ records it after one confirmation. No forms, no spreadsheets.";
const NOTE =
  "No testimonials yet. This page would rather show the product than quotes we cannot verify.";
const CONFIRMATION = "Logged. Monthly spending: $1,240.00";

describe("ProofSection", () => {
  it("renders the section heading, copy and testimonial note", () => {
    render(<ProofSection />);

    expect(
      screen.getByRole("heading", { level: 2, name: HEADING })
    ).toBeInTheDocument();
    expect(screen.getByText("Why BudgetIQ")).toBeInTheDocument();
    expect(screen.getByText(COPY)).toBeInTheDocument();
    expect(screen.getByText(NOTE)).toBeInTheDocument();
  });

  it("renders the three supported claims", () => {
    render(<ProofSection />);

    for (const title of [
      "One confirmation",
      "Phone and desktop",
      "Open source",
    ]) {
      expect(
        screen.getByRole("heading", { level: 3, name: title })
      ).toBeInTheDocument();
    }

    expect(
      screen.getByText(
        "Say it, confirm once, done. No forms, no spreadsheet, no manual entry."
      )
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "The same flow one-handed on a phone or on a wide screen. Nothing to install."
      )
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "MIT licensed. Read it, fork it, or self-host on your own Supabase project."
      )
    ).toBeInTheDocument();
  });

  it("shows the user message, the assistant reply and the pending card", () => {
    render(<ProofSection />);

    expect(
      screen.getByRole("heading", { level: 3, name: "AI assistant" })
    ).toBeInTheDocument();
    expect(screen.getByText("live")).toBeInTheDocument();
    expect(screen.getByText("I spent $45 on groceries today")).toBeInTheDocument();
    expect(
      screen.getByText("Got it — $45 expense, Groceries. Log it?")
    ).toBeInTheDocument();
    expect(screen.getByText("Expense · Groceries")).toBeInTheDocument();
    expect(screen.getByText("$45.00")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Log transaction" })
    ).toBeInTheDocument();
  });

  it("reveals the confirmation after logging the transaction", () => {
    const { container } = render(<ProofSection />);

    expect(screen.queryByText(CONFIRMATION)).not.toBeInTheDocument();
    expect(
      container.querySelector('[aria-live="polite"]')
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Log transaction" }));

    expect(screen.getByText(CONFIRMATION)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /logged/i })
    ).toBeDisabled();
  });

  it("links to the source repository", () => {
    render(<ProofSection />);

    expect(screen.getByRole("link", { name: /read the source/i })).toHaveAttribute(
      "href",
      "https://github.com/AmineMabrouk17/BudgetIQ"
    );
  });
});
