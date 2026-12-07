"use client";

import { useState, useTransition } from "react";
import { Check, Loader2, Pencil, Plus, X } from "lucide-react";
import type { ParsedTransactionAction } from "@/lib/gemini";
import { createTransactions } from "@/app/actions/transactions";
import { canonicalizeCategory } from "@/lib/categories";
import { useCurrencyFormatter } from "@/lib/currency/use-display-currency";

const TYPE_LABELS: Record<ParsedTransactionAction["type"], string> = {
  income: "Add Income",
  expense: "Add Expense",
  asset: "Add Asset",
};

type EditableTransaction = {
  action: ParsedTransactionAction;
  amount: number;
};

function addLabel(actions: ParsedTransactionAction[]): string {
  if (actions.length === 1) return TYPE_LABELS[actions[0].type];
  return `Log ${actions.length} transactions`;
}

export default function TransactionActionCard({
  actions,
}: {
  actions: ParsedTransactionAction[];
}) {
  const format = useCurrencyFormatter();
  const [items, setItems] = useState<EditableTransaction[]>(() =>
    actions.map((action) => ({ action, amount: action.amount }))
  );
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [draftAmount, setDraftAmount] = useState("");
  const [amountError, setAmountError] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "added" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const [added, setAdded] = useState<{ title: string; amount: number }[]>([]);
  const [isPending, startTransition] = useTransition();

  if (items.length === 0) return null;

  const multiple = items.length > 1;

  function beginEdit(index: number) {
    setEditingIndex(index);
    setDraftAmount(String(items[index].amount));
    setAmountError(null);
    setError(null);
  }

  function cancelEdit() {
    setEditingIndex(null);
    setDraftAmount("");
    setAmountError(null);
  }

  function saveAmount(index: number) {
    const amount = Number(draftAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setAmountError("Enter an amount greater than zero.");
      return;
    }

    setItems((prev) =>
      prev.map((item, itemIndex) =>
        itemIndex === index ? { ...item, amount } : item
      )
    );
    setEditingIndex(null);
    setDraftAmount("");
    setAmountError(null);
  }

  function handleAdd() {
    setError(null);
    startTransition(async () => {
      const result = await createTransactions(
        items.map(({ action, amount }) => ({
          type: action.type,
          title: action.title,
          amount,
          category: action.category
            ? canonicalizeCategory(action.category)
            : undefined,
        }))
      );

      if (result.ok) {
        setAdded(
          result.transactions.map(({ title, amount }) => ({ title, amount }))
        );
        setStatus("added");
      } else {
        setStatus("error");
        setError(result.error);
      }
    });
  }

  if (status === "added") {
    return (
      <div className="alert alert-success mt-2 max-w-md items-start" role="status">
        <Check />
        {added.length === 1 ? (
          <span>
            Added {added[0].title} ({format(added[0].amount)})
          </span>
        ) : (
          <div>
            <p className="font-medium">Added {added.length} transactions</p>
            <ul className="mt-1 space-y-0.5 text-sm">
              {added.map((item, index) => (
                <li key={`${item.title}-${index}`}>
                  {item.title} — {format(item.amount)}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="card mt-2 max-w-md border border-base-300 bg-base-100">
      <div className="card-body gap-2 p-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-base-content/60">
          {multiple
            ? `Detected transactions (${items.length})`
            : "Detected transaction"}
        </p>

        <ul className="divide-y divide-base-200">
          {items.map(({ action, amount }, index) => {
            const category = action.category
              ? canonicalizeCategory(action.category)
              : undefined;
            const isEditing = editingIndex === index;

            return (
              <li
                key={`${action.title}-${index}`}
                className="py-2 first:pt-0 last:pb-0"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{action.title}</p>
                    <p className="text-xs text-base-content/60">
                      {category ? `${category} · ` : ""}
                      {action.type}
                    </p>
                  </div>

                  {isEditing ? (
                    <div className="flex flex-col items-end gap-1">
                      <div className="flex items-center gap-1">
                        <input
                          className="input input-bordered input-xs w-24 text-right"
                          type="number"
                          inputMode="decimal"
                          min="0.01"
                          step="0.01"
                          value={draftAmount}
                          onChange={(event) => {
                            setDraftAmount(event.target.value);
                            setAmountError(null);
                          }}
                          aria-label={`Price for ${action.title}`}
                          autoFocus
                        />
                        <button
                          type="button"
                          className="btn btn-ghost btn-xs"
                          onClick={() => saveAmount(index)}
                          aria-label={`Save price for ${action.title}`}
                        >
                          <Check className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-xs"
                          onClick={cancelEdit}
                          aria-label={`Cancel editing price for ${action.title}`}
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                      {amountError && (
                        <p className="text-xs text-error" role="alert">
                          {amountError}
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="flex shrink-0 items-center gap-1">
                      <span className="font-semibold tabular-nums">
                        {format(amount)}
                      </span>
                      <button
                        type="button"
                        className="btn btn-ghost btn-xs"
                        onClick={() => beginEdit(index)}
                        aria-label={`Edit price for ${action.title}`}
                      >
                        <Pencil className="h-3 w-3" />
                      </button>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>

        {error && (
          <p className="text-xs text-error" role="alert">
            {error}
          </p>
        )}

        <button
          className="btn btn-primary btn-sm self-start"
          onClick={handleAdd}
          disabled={isPending || editingIndex !== null}
        >
          {isPending ? <Loader2 className="animate-spin" /> : <Plus />}
          {addLabel(items.map((item) => item.action))}
        </button>
      </div>
    </div>
  );
}
