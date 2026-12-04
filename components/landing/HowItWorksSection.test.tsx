import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import HowItWorksSection from "@/components/landing/HowItWorksSection";

describe("HowItWorksSection", () => {
  it("renders the heading and the promise", () => {
    render(<HowItWorksSection />);

    expect(
      screen.getByRole("heading", {
        name: /tracking your money in three steps/i,
      })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/from sign-up to your first logged transaction/i)
    ).toBeInTheDocument();
  });

  it("renders the three numbered steps", () => {
    render(<HowItWorksSection />);

    const steps = [
      "Create your account",
      "Add transactions your way",
      "See the bigger picture",
    ];

    for (const step of steps) {
      expect(
        screen.getByRole("heading", { name: new RegExp(step, "i") })
      ).toBeInTheDocument();
    }

    for (const number of ["01", "02", "03"]) {
      expect(screen.getByText(number)).toBeInTheDocument();
    }
  });

  it("keeps the assistant example in the second step", () => {
    render(<HowItWorksSection />);

    expect(
      screen.getByText(/i spent \$15 on coffee/i)
    ).toBeInTheDocument();
  });
});
