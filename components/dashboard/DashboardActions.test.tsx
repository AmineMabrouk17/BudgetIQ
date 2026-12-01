import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import DashboardActions from "@/components/dashboard/DashboardActions";
import { AssistantContext } from "@/components/ai/assistant-context";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

vi.mock("@/app/actions/transactions", () => ({
  createTransaction: vi.fn(),
}));

vi.mock("@/lib/currency/use-display-currency", () => ({
  useDisplayCurrency: () => "USD",
  loadRates: vi.fn(),
}));

vi.mock("@/components/ui/CategoryCombobox", () => ({
  default: () => <input name="category" />,
}));

describe("DashboardActions", () => {
  it("puts the assistant before the manual form", () => {
    const open = vi.fn();
    render(
      <AssistantContext.Provider value={{ open }}>
        <DashboardActions />
      </AssistantContext.Provider>
    );

    const assistant = screen.getByRole("button", {
      name: /ask the assistant/i,
    });
    const manual = screen.getByRole("button", { name: /add transaction/i });

    expect(
      assistant.compareDocumentPosition(manual) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();

    fireEvent.click(assistant);
    expect(open).toHaveBeenCalledTimes(1);
  });
});
