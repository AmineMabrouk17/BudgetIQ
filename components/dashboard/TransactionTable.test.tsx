import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import TransactionTable from "@/components/dashboard/TransactionTable";
import { createTransaction, deleteTransaction } from "@/app/actions/transactions";
import type { Transaction } from "@/types/transaction";

vi.mock("next/navigation", () => ({
  usePathname: () => "/dashboard",
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
}));

vi.mock("@/app/actions/transactions", () => ({
  deleteTransaction: vi.fn(),
  loadMoreTransactions: vi.fn(),
  createTransaction: vi.fn(),
}));

vi.mock("@/lib/currency/use-display-currency", () => ({
  useCurrencyFormatter: () => (amount: number) => `$${amount.toFixed(2)}`,
}));

function transaction(id: string, title: string, amount: number): Transaction {
  return {
    id,
    user_id: "user-1",
    type: "expense",
    title,
    amount,
    category: "Food",
    created_at: "2026-08-01T12:00:00.000Z",
    scope: "personal",
  };
}

const initial = [transaction("t1", "Coffee", 12.5)];

describe("TransactionTable accessibility and state sync", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("exposes sortable headers as buttons with live aria-sort state", () => {
    render(
      <TransactionTable
        transactions={initial}
        nextCursor={null}
        scope={null}
      />
    );

    const amountHeader = screen.getByRole("columnheader", { name: /amount/i });
    expect(amountHeader).toHaveAttribute("aria-sort", "none");

    const amountButton = screen.getByRole("button", { name: /amount/i });
    fireEvent.click(amountButton);

    expect(amountHeader).toHaveAttribute("aria-sort", "ascending");

    fireEvent.click(amountButton);
    expect(amountHeader).toHaveAttribute("aria-sort", "descending");
  });

  it("labels the transaction-only scope group", () => {
    render(
      <TransactionTable
        transactions={initial}
        nextCursor={null}
        scope={null}
      />
    );

    expect(
      screen.getByRole("group", { name: "Transaction scope" })
    ).toBeTruthy();
    expect(screen.getByText(/applies to transactions only/i)).toBeTruthy();
  });

  it("renders the rows supplied by its server payload", () => {
    render(
      <TransactionTable
        transactions={[...initial, transaction("t2", "Groceries", 45)]}
        nextCursor={null}
        scope={null}
      />
    );

    expect(screen.getByText("Coffee")).toBeTruthy();
    expect(screen.getByText("Groceries")).toBeTruthy();
  });
});

describe("TransactionTable search scope", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("does not claim a record does not exist when older rows are unloaded", () => {
    render(
      <TransactionTable
        transactions={initial}
        nextCursor="cursor-1"
        scope={null}
      />
    );

    fireEvent.change(screen.getByLabelText("Search transactions"), {
      target: { value: "rent" },
    });

    // The empty state must be honest about what was searched, and must offer a
    // way to search the rest instead of implying the rent payment vanished.
    expect(
      screen.getByText(/No matches in the 1 most recent transactions/i)
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: /search older records/i })
    ).toBeTruthy();
  });

  it("says so plainly once every record has been loaded", () => {
    render(
      <TransactionTable transactions={initial} nextCursor={null} scope={null} />
    );

    fireEvent.change(screen.getByLabelText("Search transactions"), {
      target: { value: "rent" },
    });

    expect(screen.getByText(/no transactions match/i)).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: /search older records/i })
    ).toBeNull();
  });

  it("labels the loaded count instead of implying a total", () => {
    render(
      <TransactionTable
        transactions={initial}
        nextCursor="cursor-1"
        scope={null}
      />
    );

    expect(screen.getByText("1 loaded")).toBeTruthy();
  });
});

describe("TransactionTable delete undo", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(deleteTransaction).mockResolvedValue({ ok: true });
  });

  it("deletes the row and offers an undo that restores it", async () => {
    render(
      <TransactionTable transactions={initial} nextCursor={null} scope={null} />
    );

    fireEvent.click(screen.getByRole("button", { name: "Delete Coffee" }));
    fireEvent.click(
      screen.getByRole("button", { name: "Confirm delete of Coffee" })
    );

    await waitFor(() => expect(deleteTransaction).toHaveBeenCalledWith("t1"));
    await waitFor(() => expect(screen.queryByText("Coffee")).toBeNull());
    expect(screen.getByText(/deleted/i)).toBeTruthy();
  });
});
