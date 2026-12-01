import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import AddTransactionModal from "@/components/dashboard/AddTransactionModal";
import { requestAddTransaction } from "@/lib/quick-actions";

const refresh = vi.fn();
const createTransactionMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh }),
}));

vi.mock("@/app/actions/transactions", () => ({
  createTransaction: (...args: unknown[]) => createTransactionMock(...args),
}));

vi.mock("@/components/ui/CategoryCombobox", () => ({
  default: () => <input name="category" />,
}));

vi.mock("@/lib/currency/use-display-currency", () => ({
  useDisplayCurrency: () => "USD",
  loadRates: vi.fn(),
}));

HTMLDialogElement.prototype.showModal = function () {
  this.setAttribute("open", "");
};
HTMLDialogElement.prototype.close = function () {
  this.removeAttribute("open");
};

describe("AddTransactionModal save feedback", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    createTransactionMock.mockResolvedValue({ ok: true });
  });

  it("keeps a live region mounted and fills it after a successful save", async () => {
    render(<AddTransactionModal />);

    fireEvent.click(screen.getByRole("button", { name: /add transaction/i }));

    // The live region itself exists before the message so screen readers
    // announce the text change after the save.
    expect(screen.getByRole("status")).toBeTruthy();
    expect(screen.queryByText(/transaction added/i)).toBeNull();

    fireEvent.change(screen.getByLabelText(/title/i), {
      target: { value: "Coffee" },
    });
    fireEvent.change(screen.getByLabelText(/amount/i), {
      target: { value: "12.50" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^save$/i }));

    await waitFor(() => {
      expect(
        screen.getByText("Transaction added. Your dashboard is up to date.")
      ).toBeTruthy();
    });
    expect(refresh).toHaveBeenCalledOnce();
  });
});

describe("AddTransactionModal validation and dismissal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    createTransactionMock.mockResolvedValue({ ok: true });
  });

  it("keeps the confirmation on screen instead of closing itself", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      render(<AddTransactionModal />);
      fireEvent.click(
        screen.getByRole("button", { name: /add transaction/i })
      );
      fireEvent.change(screen.getByLabelText(/title/i), {
        target: { value: "Coffee" },
      });
      fireEvent.change(screen.getByLabelText(/amount/i), {
        target: { value: "12.50" },
      });
      fireEvent.click(screen.getByRole("button", { name: /^save$/i }));

      await waitFor(() => {
        expect(screen.getByText(/transaction added/i)).toBeTruthy();
      });

      // The old behaviour closed the dialog 2.5s later, mid-announcement, and
      // dropped focus on <body>.
      await act(async () => {
        vi.advanceTimersByTime(6000);
      });
      expect(
        document.querySelector("dialog.modal")?.hasAttribute("open")
      ).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it("returns focus to the trigger when Done closes the dialog", async () => {
    render(<AddTransactionModal />);
    const trigger = screen.getByRole("button", { name: /add transaction/i });
    fireEvent.click(trigger);
    fireEvent.change(screen.getByLabelText(/title/i), {
      target: { value: "Coffee" },
    });
    fireEvent.change(screen.getByLabelText(/amount/i), {
      target: { value: "12.50" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^save$/i }));

    const done = await screen.findByRole("button", { name: /^done$/i });
    fireEvent.click(done);

    await waitFor(() => expect(document.activeElement).toBe(trigger));
  });

  it("marks the offending field invalid and focuses it", async () => {
    render(<AddTransactionModal />);
    fireEvent.click(screen.getByRole("button", { name: /add transaction/i }));

    fireEvent.click(screen.getByRole("button", { name: /^save$/i }));

    const title = screen.getByLabelText(/title/i);
    await waitFor(() => expect(title).toHaveAttribute("aria-invalid", "true"));
    expect(screen.getByText(/enter a title/i)).toBeTruthy();
    expect(document.activeElement).toBe(title);
    expect(createTransactionMock).not.toHaveBeenCalled();
  });

  it("puts the amount error beside the amount field", async () => {
    render(<AddTransactionModal />);
    fireEvent.click(screen.getByRole("button", { name: /add transaction/i }));

    fireEvent.change(screen.getByLabelText(/title/i), {
      target: { value: "Coffee" },
    });
    fireEvent.change(screen.getByLabelText(/amount/i), {
      target: { value: "0" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^save$/i }));

    const amount = screen.getByLabelText(/amount/i);
    await waitFor(() =>
      expect(amount).toHaveAttribute("aria-invalid", "true")
    );
    expect(screen.getByText(/amount greater than zero/i)).toBeTruthy();
    expect(screen.getByLabelText(/amount/i)).toHaveFocus();
  });
});

describe("AddTransactionModal entry points", () => {
  it("opens when the dashboard's empty state asks for the manual form", () => {
    render(<AddTransactionModal />);
    const dialog = document.querySelector("dialog");
    expect(dialog?.hasAttribute("open")).toBe(false);

    act(() => {
      requestAddTransaction();
    });

    expect(dialog?.hasAttribute("open")).toBe(true);
  });
});
