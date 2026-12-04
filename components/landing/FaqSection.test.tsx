import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import FaqSection from "@/components/landing/FaqSection";

const questions = [
  "Is BudgetIQ really free?",
  "Is my financial data private?",
  "What does the AI assistant do with my data?",
  "Is there a budget feature?",
  "Which devices does BudgetIQ support?",
  "How is BudgetIQ different from other finance apps?",
];

const answers = [
  /free forever, with no ads/i,
  /protected by row-level security/i,
  /never trains on your data/i,
  /it has no budgets, limits, or alerts/i,
  /budgetiq is a responsive web app that works on desktop, tablet, and phone/i,
  /fully open-source codebase/i,
];

describe("FaqSection", () => {
  it("renders the heading, eyebrow, and subcopy", () => {
    render(<FaqSection />);

    expect(screen.getByText("FAQ")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /questions, answered/i })
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /everything you might wonder before signing up, answered plainly/i
      )
    ).toBeInTheDocument();
  });

  it("keeps all six questions and answers in the DOM", () => {
    render(<FaqSection />);

    for (const question of questions) {
      expect(
        screen.getByRole("button", { name: question })
      ).toBeInTheDocument();
    }

    for (const answer of answers) {
      expect(screen.getByText(answer)).toBeInTheDocument();
    }
  });

  it("opens the first question by default", () => {
    render(<FaqSection />);

    const first = screen.getByRole("button", { name: questions[0] });

    expect(first).toHaveAttribute("aria-expanded", "true");
    expect(first).toHaveAttribute("aria-controls", "faq-panel-0");
    expect(document.getElementById("faq-panel-0")).not.toBeNull();

    for (const question of questions.slice(1)) {
      expect(
        screen.getByRole("button", { name: question })
      ).toHaveAttribute("aria-expanded", "false");
    }
  });

  it("moves the open state to another question", () => {
    render(<FaqSection />);

    const first = screen.getByRole("button", { name: questions[0] });
    const second = screen.getByRole("button", { name: questions[1] });

    fireEvent.click(second);

    expect(first).toHaveAttribute("aria-expanded", "false");
    expect(second).toHaveAttribute("aria-expanded", "true");
    expect(second).toHaveAttribute("aria-controls", "faq-panel-1");
    expect(document.getElementById("faq-panel-1")).not.toBeNull();
  });
});
