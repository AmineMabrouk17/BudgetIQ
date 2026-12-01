import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import MobileNav from "@/components/dashboard/MobileNav";
import { AssistantContext } from "@/components/ai/assistant-context";

vi.mock("next/navigation", () => ({
  usePathname: () => "/dashboard",
}));

describe("MobileNav", () => {
  it("offers the same destinations as the sidebar", () => {
    render(<MobileNav />);

    const nav = screen.getByRole("navigation", { name: "Primary" });
    expect(nav).toBeTruthy();
    expect(screen.getByRole("link", { name: /dashboard/i })).toHaveAttribute(
      "href",
      "/dashboard"
    );
    expect(
      screen.getByRole("link", { name: /salary planner/i })
    ).toHaveAttribute("href", "/salary-planner");
  });

  it("marks the current destination without inventing routes", () => {
    render(<MobileNav />);

    expect(screen.getByRole("link", { name: /dashboard/i })).toHaveAttribute(
      "aria-current",
      "page"
    );
    expect(
      screen.getByRole("link", { name: /salary planner/i })
    ).not.toHaveAttribute("aria-current");
  });

  it("opens the assistant from its own destination", () => {
    const open = vi.fn();
    render(
      <AssistantContext.Provider value={{ open }}>
        <MobileNav />
      </AssistantContext.Provider>
    );

    fireEvent.click(screen.getByRole("button", { name: "Open AI assistant" }));
    expect(open).toHaveBeenCalledTimes(1);
  });
});
