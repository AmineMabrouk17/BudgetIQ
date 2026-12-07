import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import TransactionActionCard from "@/components/ai/TransactionActionCard";
import type { ParsedTransactionAction } from "@/lib/gemini";
import type { Transaction } from "@/types/transaction";

const createTransactions = vi.hoisted(() => vi.fn());

vi.mock("@/app/actions/transactions", () => ({
  createTransactions,
}));

vi.mock("@/lib/currency/use-display-currency", () => ({
  useCurrencyFormatter: () => (amount: number) => `$${amount.toFixed(2)}`,
}));

const ACTIONS: ParsedTransactionAction[] = [
  {
    type: "expense",
    title: "Iced latte",
    amount: 15,
    category: "food & dining",
  },
  {
    type: "expense",
    title: "Gas station",
    amount: 40,
    category: "transportation",
  },
];

function savedTransaction(
  id: string,
  action: ParsedTransactionAction,
  amount: number
): Transaction {
  return {
    id,
    user_id: "user-1",
    type: action.type,
    title: action.title,
    amount,
    category: action.category ?? "General",
    created_at: "2026-12-07T10:00:00.000Z",
    scope: "personal",
  };
}

beforeEach(() => {
  createTransactions.mockReset();
});

describe("TransactionActionCard", () => {
  it("shows every transaction a message contained", () => {
    render(<TransactionActionCard actions={ACTIONS} />);

    expect(screen.getByText("Detected transactions (2)")).toBeInTheDocument();
    expect(screen.getByText("Iced latte")).toBeInTheDocument();
    expect(screen.getByText("Gas station")).toBeInTheDocument();
    expect(screen.getByText("$15.00")).toBeInTheDocument();
    expect(screen.getByText("$40.00")).toBeInTheDocument();
    expect(screen.getByText("Food & Dining · expense")).toBeInTheDocument();
    expect(screen.getByText("Transportation · expense")).toBeInTheDocument();
  });

  it("edits the price of one transaction before saving", () => {
    render(<TransactionActionCard actions={ACTIONS} />);

    fireEvent.click(
      screen.getByRole("button", { name: "Edit price for Iced latte" })
    );

    const input = screen.getByLabelText("Price for Iced latte");
    expect(input).toHaveValue(15);

    fireEvent.change(input, { target: { value: "18.50" } });
    fireEvent.click(
      screen.getByRole("button", { name: "Save price for Iced latte" })
    );

    expect(screen.getByText("$18.50")).toBeInTheDocument();
    expect(screen.getByText("$40.00")).toBeInTheDocument();
    expect(createTransactions).not.toHaveBeenCalled();
  });

  it("saves all transactions in one batch with the edited amounts", async () => {
    createTransactions.mockResolvedValue({
      ok: true,
      transactions: [
        savedTransaction("txn-1", ACTIONS[0], 18.5),
        savedTransaction("txn-2", ACTIONS[1], 40),
      ],
    });

    render(<TransactionActionCard actions={ACTIONS} />);

    fireEvent.click(
      screen.getByRole("button", { name: "Edit price for Iced latte" })
    );
    fireEvent.change(screen.getByLabelText("Price for Iced latte"), {
      target: { value: "18.50" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Save price for Iced latte" })
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Log 2 transactions" })
    );

    await waitFor(() => expect(createTransactions).toHaveBeenCalledTimes(1));
    expect(createTransactions).toHaveBeenCalledWith([
      {
        type: "expense",
        title: "Iced latte",
        amount: 18.5,
        category: "Food & Dining",
      },
      {
        type: "expense",
        title: "Gas station",
        amount: 40,
        category: "Transportation",
      },
    ]);

    expect(await screen.findByText("Added 2 transactions")).toBeInTheDocument();
    expect(screen.getByText("Iced latte — $18.50")).toBeInTheDocument();
    expect(screen.getByText("Gas station — $40.00")).toBeInTheDocument();
  });

  it("refuses an invalid price and keeps editing open", () => {
    render(<TransactionActionCard actions={ACTIONS} />);

    fireEvent.click(
      screen.getByRole("button", { name: "Edit price for Gas station" })
    );
    fireEvent.change(screen.getByLabelText("Price for Gas station"), {
      target: { value: "0" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Save price for Gas station" })
    );

    expect(
      screen.getByText("Enter an amount greater than zero.")
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Log 2 transactions" })
    ).toBeDisabled();
    expect(createTransactions).not.toHaveBeenCalled();
  });

  it("surfaces a batch failure", async () => {
    createTransactions.mockResolvedValue({
      ok: false,
      error: "Not all transactions were saved.",
    });

    render(<TransactionActionCard actions={ACTIONS} />);
    fireEvent.click(
      screen.getByRole("button", { name: "Log 2 transactions" })
    );

    expect(
      await screen.findByText("Not all transactions were saved.")
    ).toBeInTheDocument();
  });

  it("keeps the single-transaction label", () => {
    render(<TransactionActionCard actions={[ACTIONS[0]]} />);

    expect(screen.getByText("Detected transaction")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Add Expense" })
    ).toBeInTheDocument();
  });
});
