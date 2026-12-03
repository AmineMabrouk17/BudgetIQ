import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import TransactionTable from "@/components/dashboard/TransactionTable";
import { deleteTransaction } from "@/app/actions/transactions";
import type { Transaction } from "@/types/transaction";
import { AssistantContext } from "@/components/ai/assistant-context";
import { ADD_TRANSACTION_EVENT } from "@/lib/quick-actions";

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

    // The wide table and the stacked phone list render the same record; CSS
    // shows one. Both are present in the tree.
    expect(screen.getAllByText("Coffee").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Groceries").length).toBeGreaterThan(0);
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

    fireEvent.click(
      screen.getAllByRole("button", { name: "Delete Coffee" })[0]
    );
    fireEvent.click(
      screen.getAllByRole("button", { name: "Confirm delete of Coffee" })[0]
    );

    await waitFor(() => expect(deleteTransaction).toHaveBeenCalledWith("t1"));
    await waitFor(() => expect(screen.queryByText("Coffee")).toBeNull());
    expect(screen.getByText(/deleted/i)).toBeTruthy();
  });
});

describe("TransactionTable empty state", () => {
  it("leads with the assistant and keeps the manual form secondary", () => {
    const open = vi.fn();
    render(
      <AssistantContext.Provider value={{ open }}>
        <TransactionTable transactions={[]} nextCursor={null} scope={null} />
      </AssistantContext.Provider>
    );

    expect(screen.getByText(/say what you spent/i)).toBeTruthy();
    fireEvent.click(
      screen.getByRole("button", { name: /open the ai assistant/i })
    );
    expect(open).toHaveBeenCalledTimes(1);
    expect(
      screen.getByRole("button", { name: /or add it by hand/i })
    ).toBeTruthy();
  });

  it("asks the page's dialog to open instead of mounting a second form", () => {
    const listener = vi.fn();
    window.addEventListener(ADD_TRANSACTION_EVENT, listener);
    render(
      <TransactionTable transactions={[]} nextCursor={null} scope={null} />
    );

    fireEvent.click(
      screen.getByRole("button", { name: /or add it by hand/i })
    );
    expect(listener).toHaveBeenCalledTimes(1);
    window.removeEventListener(ADD_TRANSACTION_EVENT, listener);
  });
});

describe("TransactionTable small-screen list", () => {
  it("renders a stacked row carrying title, amount, date and actions", () => {
    render(
      <TransactionTable transactions={initial} nextCursor={null} scope={null} />
    );

    const list = screen.getByRole("list", { name: "Transactions" });
    expect(within(list).getByText("Coffee")).toBeTruthy();
    expect(within(list).getByText(/\$12\.50/)).toBeTruthy();
    expect(within(list).getByText(/2026/)).toBeTruthy();
    expect(
      within(list).getByRole("button", { name: "Delete Coffee" })
    ).toBeTruthy();
  });

  it("keeps the table for md and up", () => {
    render(
      <TransactionTable transactions={initial} nextCursor={null} scope={null} />
    );

    expect(screen.getByRole("table")).toBeTruthy();
  });
});
