"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus } from "lucide-react";
import { createTransaction } from "@/app/actions/transactions";
import type { TransactionScope, TransactionType } from "@/types/transaction";
import CategoryCombobox from "@/components/ui/CategoryCombobox";
import { ADD_TRANSACTION_EVENT } from "@/lib/quick-actions";
import { suggestCategory } from "@/lib/categories";
import { BASE_CURRENCY, type CurrencyRates } from "@/lib/currency";
import {
  useDisplayCurrency,
  loadRates,
} from "@/lib/currency/use-display-currency";

const TYPES: { value: TransactionType; label: string }[] = [
  { value: "income", label: "Income" },
  { value: "expense", label: "Expense" },
  { value: "asset", label: "Asset" },
];

const SCOPES: { value: TransactionScope; label: string }[] = [
  { value: "personal", label: "Personal" },
  { value: "business", label: "Business" },
];

type FieldErrors = { title?: string; amount?: string };

export default function AddTransactionModal({
  triggerClassName = "btn btn-primary",
  triggerLabel = "Add transaction",
}: {
  triggerClassName?: string;
  triggerLabel?: string;
} = {}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const amountRef = useRef<HTMLInputElement>(null);
  // Focus lands on the first invalid field after the error state renders, so
  // the correction starts where the problem is.
  const focusAfterRenderRef = useRef<"title" | "amount" | null>(null);
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [saved, setSaved] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [category, setCategory] = useState("");
  const displayCurrency = useDisplayCurrency();
  const [rates, setRates] = useState<CurrencyRates | null>(null);

  const open = useCallback(() => {
    setSaved(false);
    setError(null);
    setFieldErrors({});
    dialogRef.current?.showModal();
    // The dialog opens on the first field; the heading is not a tab stop.
    titleRef.current?.focus();
  }, []);

  // The table's empty state offers "add one by hand" without owning a second
  // copy of this dialog, so it asks this instance to open.
  useEffect(() => {
    window.addEventListener(ADD_TRANSACTION_EVENT, open);
    return () => window.removeEventListener(ADD_TRANSACTION_EVENT, open);
  }, [open]);

  useEffect(() => {
    let active = true;
    if (displayCurrency === BASE_CURRENCY) return;

    loadRates().then((loaded) => {
      if (active) {
        setRates(loaded);
      }
    });

    return () => {
      active = false;
    };
  }, [displayCurrency]);

  useEffect(() => {
    const target = focusAfterRenderRef.current;
    if (!target) return;
    focusAfterRenderRef.current = null;
    (target === "title" ? titleRef.current : amountRef.current)?.focus();
  });

  const isNonUsd = displayCurrency !== BASE_CURRENCY;
  const rateToUsd = rates?.[displayCurrency] ?? null;
  const isLoadingRates = isNonUsd && rates === null;
  const isRateUnavailable =
    !isLoadingRates && isNonUsd && (rateToUsd === null || rateToUsd <= 0);
  const canSave = !isRateUnavailable;

  function close() {
    setSaved(false);
    setError(null);
    dialogRef.current?.close();
    // Focus goes back where the user started, not to <body>. The browser
    // restores focus to the dialog's opener during the close event, so this
    // runs after it rather than fighting it.
    queueMicrotask(() => triggerRef.current?.focus());
  }

  function handleTitleBlur() {
    if (category) return;
    const title = titleRef.current?.value ?? "";
    if (title.trim().length === 0) return;
    const suggested = suggestCategory(title);
    if (suggested) setCategory(suggested);
  }

  /**
   * Validates in place.
   *
   * A screen reader user should hear "Title is required" while they are still
   * on the Title field, with the field marked invalid — not once at the bottom
   * of the dialog after the whole form has been submitted. The first bad field
   * takes focus so the correction starts where the problem is.
   */
  function validate(formData: FormData): FieldErrors {
    const next: FieldErrors = {};
    const title = String(formData.get("title") ?? "").trim();
    const amount = Number(formData.get("amount"));

    if (title.length === 0) next.title = "Enter a title for this transaction.";
    if (!Number.isFinite(amount) || amount <= 0) {
      next.amount = "Enter an amount greater than zero.";
    }
    return next;
  }

  function handleSubmit(formData: FormData) {
    const nextErrors = validate(formData);
    if (nextErrors.title || nextErrors.amount) {
      setFieldErrors(nextErrors);
      setSaved(false);
      setError(null);
      focusAfterRenderRef.current = nextErrors.title ? "title" : "amount";
      return;
    }

    setFieldErrors({});
    startTransition(async () => {
      let rawAmount = Number(formData.get("amount"));
      if (isNonUsd) {
        const activeRates = rates ?? (await loadRates());
        const rate = activeRates?.[displayCurrency] ?? null;
        if (!rate || rate <= 0) {
          setError(
            `Exchange rate for ${displayCurrency} is unavailable. Saving transactions in this currency is unavailable.`
          );
          return;
        }
        rawAmount = rawAmount / rate;
      }
      const result = await createTransaction({
        type: formData.get("type") as TransactionType,
        title: formData.get("title") as string,
        amount: rawAmount,
        category: (formData.get("category") as string) || undefined,
        scope: (formData.get("scope") as TransactionScope) || undefined,
      });
      if (result.ok) {
        setSaved(true);
        setError(null);
        // Re-render the streamed dashboard sections from the server so the new
        // row reaches TransactionTable without a manual browser reload.
        router.refresh();
        // No timer: the dialog stays open with its confirmation until the user
        // dismisses it, so the success message is not yanked away mid-read.
      } else {
        setSaved(false);
        setError(result.error);
      }
    });
  }

  return (
    <>
      <button ref={triggerRef} className={triggerClassName} onClick={open}>
        <Plus aria-hidden="true" />
        {triggerLabel}
      </button>

      <dialog
        ref={dialogRef}
        className="modal"
        aria-labelledby="add-transaction-title"
        onClose={() => {
          setSaved(false);
          setError(null);
          setFieldErrors({});
        }}
      >
        <div className="modal-box">
          <h3 id="add-transaction-title" className="mb-4 text-lg font-bold">
            Add transaction
          </h3>
          <form action={handleSubmit} noValidate className="flex flex-col gap-3">
            <div className="form-control w-full">
              <label htmlFor="transaction-type" className="label-text mb-1">
                Type
              </label>
              <select
                id="transaction-type"
                className="select select-bordered w-full"
                name="type"
                defaultValue="expense"
                required
              >
                {TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-control w-full">
              <label htmlFor="transaction-title" className="label-text mb-1">
                Title
              </label>
              <input
                id="transaction-title"
                ref={titleRef}
                className={`input input-bordered w-full ${
                  fieldErrors.title ? "input-error" : ""
                }`}
                type="text"
                name="title"
                placeholder="e.g. Groceries"
                maxLength={255}
                aria-invalid={fieldErrors.title ? true : undefined}
                aria-describedby={
                  fieldErrors.title ? "transaction-title-error" : undefined
                }
                onBlur={handleTitleBlur}
                onChange={() => {
                  if (fieldErrors.title) {
                    setFieldErrors((prev) => ({ ...prev, title: undefined }));
                  }
                }}
              />
              {fieldErrors.title && (
                <p
                  id="transaction-title-error"
                  className="mt-1 text-xs text-error"
                >
                  {fieldErrors.title}
                </p>
              )}
            </div>

            <div className="form-control w-full">
              <label htmlFor="transaction-amount" className="label-text mb-1">
                Amount
              </label>
              <div className="join w-full">
                <span className="join-item btn btn-sm pointer-events-none">
                  {displayCurrency}
                </span>
                <input
                  id="transaction-amount"
                  ref={amountRef}
                  className={`input input-bordered join-item w-full ${
                    fieldErrors.amount ? "input-error" : ""
                  }`}
                  type="number"
                  name="amount"
                  min="0.01"
                  step="0.01"
                  placeholder="0.00"
                  aria-invalid={fieldErrors.amount ? true : undefined}
                  aria-describedby={
                    fieldErrors.amount ? "transaction-amount-error" : undefined
                  }
                  onChange={() => {
                    if (fieldErrors.amount) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        amount: undefined,
                      }));
                    }
                  }}
                />
              </div>
              {fieldErrors.amount && (
                <p
                  id="transaction-amount-error"
                  className="mt-1 text-xs text-error"
                >
                  {fieldErrors.amount}
                </p>
              )}
            </div>

            {isRateUnavailable && (
              <div className="alert alert-warning">
                <span>
                  Exchange rate for {displayCurrency} is unavailable. Saving
                  transactions in {displayCurrency} is unavailable.
                </span>
              </div>
            )}

            <div className="form-control w-full">
              <label htmlFor="transaction-scope" className="label-text mb-1">
                Scope
              </label>
              <select
                id="transaction-scope"
                className="select select-bordered w-full"
                name="scope"
                defaultValue="personal"
              >
                {SCOPES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            {/* The combobox is a group of controls, not a form control, so it
                gets a real <label> rather than living inside one. */}
            <div className="form-control w-full">
              <span id="transaction-category-label" className="label-text mb-1">
                Category
              </span>
              <CategoryCombobox
                name="category"
                value={category}
                labelledBy="transaction-category-label"
              />
            </div>

            {/* Keep the live region mounted so assistive tech announces the
                message when it changes, rather than when the node is inserted. */}
            <div
              role="status"
              aria-live="polite"
              aria-atomic="true"
              className={saved ? "alert alert-success" : "sr-only"}
            >
              {saved ? (
                <>
                  <span>Transaction added. Your dashboard is up to date.</span>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={close}
                  >
                    Done
                  </button>
                </>
              ) : null}
            </div>

            {error && (
              <div role="alert" className="alert alert-error">
                <span>{error}</span>
              </div>
            )}

            <div className="modal-action">
              <button
                type="button"
                className="btn"
                onClick={close}
                disabled={isPending}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={isPending || !canSave}
              >
                {isPending ? (
                  <Loader2 className="animate-spin motion-reduce:animate-none" />
                ) : null}
                Save
              </button>
            </div>
          </form>
        </div>
        <form method="dialog" className="modal-backdrop">
          <button>close</button>
        </form>
      </dialog>
    </>
  );
}
