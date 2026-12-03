import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
import LandingHero from "@/components/landing/LandingHero";

describe("LandingHero", () => {
  it("renders the statement, both calls to action, and the honest proof row", () => {
    render(<LandingHero />);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /the ai finance app that keeps your money in view/i,
      })
    ).toBeInTheDocument();

    const getStarted = screen.getByRole("link", { name: /get started/i });
    expect(getStarted).toBeInTheDocument();
    expect(getStarted).toHaveAttribute("href", "/login");

    const viewOnGithub = screen.getByRole("link", {
      name: /view budgetiq on github/i,
    });
    expect(viewOnGithub).toBeInTheDocument();
    expect(viewOnGithub).toHaveAttribute(
      "href",
      "https://github.com/AmineMabrouk17/BudgetIQ"
    );

    const proof = screen.getByRole("list", {
      name: /what budgetiq gives you/i,
    });
    for (const label of [
      /open source/i,
      /rls private/i,
      /gemini ai/i,
      /free forever/i,
      /no ads/i,
      /self-hosted/i,
    ]) {
      expect(within(proof).getByText(label)).toBeInTheDocument();
    }

    expect(screen.getByText(/no credit card/i)).toBeInTheDocument();
  });

  it("shows the product as labelled sample data with the assistant promise", () => {
    const { container } = render(<LandingHero />);

    expect(screen.getByText(/sample data/i)).toBeInTheDocument();
    expect(screen.getByText(/net balance/i)).toBeInTheDocument();
    expect(container.querySelector(".lh-tx-card")).toHaveTextContent(
      /say it\. it’s logged after one tap\./i
    );

    // The phone, cards and stars are illustration, not extra reading.
    expect(container.querySelector(".lh-visual")).toHaveAttribute(
      "aria-hidden",
      "true"
    );
  });
});
