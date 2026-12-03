"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Check,
  ChevronLeft,
  ChevronRight,
  Database,
  Loader2,
  Search,
  Sparkles,
  Trash2,
  Undo2,
  X,
} from "lucide-react";
import type {
  Transaction,
  TransactionScope,
  TransactionType,
} from "@/types/transaction";
import {
  createTransaction,
  deleteTransaction,
  loadMoreTransactions,
} from "@/app/actions/transactions";
import { useCurrencyFormatter } from "@/lib/currency/use-display-currency";
import { formatDate } from "@/lib/format";
import { requestAddTransaction } from "@/lib/quick-actions";
import { useAssistant } from "@/components/ai/assistant-context";
import ScopeFilter from "@/components/dashboard/ScopeFilter";

const TYPE_CONFIG: Record<
  TransactionType,
  { label: string; dotClass: string; badgeClass: string }
> = {
  income: {
    label: "Income",
    dotClass: "bg-emerald-500 ring-emerald-500/20",
    badgeClass: "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
  },
  expense: {
    label: "Expense",
    dotClass: "bg-rose-500 ring-rose-500/20",
    badgeClass: "text-rose-600 dark:text-rose-400 bg-rose-500/10 border-rose-500/20",
  },
  asset: {
    label: "Asset",
    dotClass: "bg-sky-500 ring-sky-500/20",
    badgeClass: "text-sky-600 dark:text-sky-400 bg-sky-500/10 border-sky-500/20",
  },
};

/** How many cursor pages "search everything" will walk before giving up. */
const MAX_SEARCH_PAGES = 20;

type SortField = "title" | "category" | "type" | "amount" | "created_at";
type SortOrder = "asc" | "desc";

export default function TransactionTable({
  transactions: initialTransactions,
  nextCursor: initialCursor,
  scope,
}: {
  transactions: Transaction[];
  nextCursor: string | null;
  scope: TransactionScope | null;
}) {
  const format = useCurrencyFormatter();
  const assistant = useAssistant();
  const router = useRouter();
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [transactions, setTransactions] =
    useState<Transaction[]>(initialTransactions);
  const [nextCursor, setNextCursor] = useState<string | null>(initialCursor);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // Search, Sort & Pagination state
  const [searchQuery, setSearchQuery] = useState("");
  const [sortField, setSortField] = useState<SortField>("created_at");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");
  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  // Undo buffer for the last delete, so a mis-tap is recoverable.
  const [undoTarget, setUndoTarget] = useState<Transaction | null>(null);

  // Local state is seeded once per server payload. DashboardTransactions passes
  // a `key` derived from the row ids, so a successful save remounts this table
  // with the fresh rows instead of leaving stale ones on screen.

  // The `/` badge is only honest if `/` actually focuses the search field.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }
      const target = event.target as HTMLElement | null;
      if (
        target?.isContentEditable ||
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT"
      ) {
        return;
      }
      event.preventDefault();
      searchInputRef.current?.focus();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // The undo offer expires; leaving a stale "Undo" control next to a row that
  // is already gone would be another small lie.
  useEffect(() => {
    if (!undoTarget) return;
    const timer = setTimeout(() => setUndoTarget(null), 10000);
    return () => clearTimeout(timer);
  }, [undoTarget]);

  function handleDelete(transaction: Transaction) {
    startTransition(async () => {
      const result = await deleteTransaction(transaction.id);
      if (!result.ok) {
        setError(result.error);
        setConfirmId(null);
        return;
      }
      setTransactions((prev) =>
        prev.filter((t) => t.id !== transaction.id)
      );
      setUndoTarget(transaction);
      setConfirmId(null);
    });
  }

  function handleUndo() {
    const target = undoTarget;
    if (!target) return;
    setUndoTarget(null);
    startTransition(async () => {
      const result = await createTransaction({
        type: target.type,
        title: target.title,
        amount: target.amount,
        category: target.category,
        scope: target.scope,
      });
      if (!result.ok) {
        setError(result.error ?? "Could not restore that transaction.");
        return;
      }
      setTransactions((prev) => [target, ...prev]);
      router.refresh();
    });
  }

  function handleLoadMore(after?: () => void) {
    if (!nextCursor) return;
    const cursor = nextCursor;
    setError(null);
    startTransition(async () => {
      const result = await loadMoreTransactions(cursor, scope);
      if (result.ok) {
        setTransactions((prev) => [...prev, ...result.transactions]);
        setNextCursor(result.nextCursor);
        after?.();
      } else {
        setError(result.error);
      }
    });
  }

  /**
   * The search box reads `transactions`, which is only the pages already
   * fetched. When a query has no match here but older records exist, walking
   * the rest of the cursor chain is the only way to answer honestly.
   */
  function searchAllRecords() {
    if (!nextCursor) return;
    const cursor = nextCursor;
    setError(null);
    startTransition(async () => {
      const collected: Transaction[] = [];
      let next: string | null = cursor;
      let pages = 0;
      while (next && pages < MAX_SEARCH_PAGES) {
        const result = await loadMoreTransactions(next, scope);
        if (!result.ok) {
          setError(result.error);
          break;
        }
        collected.push(...result.transactions);
        next = result.nextCursor;
        pages += 1;
      }
      setTransactions((prev) => [...prev, ...collected]);
      setNextCursor(next);
      setCurrentPage(1);
    });
  }

  function handleSort(field: SortField) {
    if (sortField === field) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortOrder(field === "created_at" ? "desc" : "asc");
    }
    setCurrentPage(1);
  }

  // Live filter query
  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return transactions;
    return transactions.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.type.toLowerCase().includes(q) ||
        t.scope.toLowerCase().includes(q) ||
        t.amount.toString().includes(q)
    );
  }, [transactions, searchQuery]);

  // Sorting
  const sorted = useMemo(() => {
    return [...filtered].sort((a, b) => {
      let cmp = 0;
      if (sortField === "created_at") {
        cmp =
          new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      } else if (sortField === "amount") {
        cmp = a.amount - b.amount;
      } else if (sortField === "title") {
        cmp = a.title.localeCompare(b.title);
      } else if (sortField === "category") {
        cmp = a.category.localeCompare(b.category);
      } else if (sortField === "type") {
        cmp = a.type.localeCompare(b.type);
      }
      return sortOrder === "asc" ? cmp : -cmp;
    });
  }, [filtered, sortField, sortOrder]);

  // Pagination calculation
  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const pageIndex = Math.min(currentPage, totalPages);
  const paginated = useMemo(() => {
    const start = (pageIndex - 1) * pageSize;
    return sorted.slice(start, start + pageSize);
  }, [sorted, pageIndex, pageSize]);

  const startIndex = sorted.length === 0 ? 0 : (pageIndex - 1) * pageSize + 1;
  const endIndex = Math.min(pageIndex * pageSize, sorted.length);

  const hasOlderRecords = nextCursor !== null;
  const loadedCount = transactions.length;

  function renderSortIcon(field: SortField) {
    if (sortField !== field) {
      return (
        <ArrowUpDown className="h-3 w-3 opacity-40 transition-transform duration-200 group-hover/button:opacity-70" />
      );
    }
    return sortOrder === "asc" ? (
      <ArrowUp className="h-3 w-3 text-primary" />
    ) : (
      <ArrowDown className="h-3 w-3 text-primary" />
    );
  }

  function renderSortableHeader(
    field: SortField,
    label: string,
    className = ""
  ) {
    const ariaSort =
      sortField === field
        ? sortOrder === "asc"
          ? "ascending"
          : "descending"
        : "none";

    return (
      <th
        aria-sort={ariaSort}
        className={`py-3.5 text-[11px] font-medium uppercase tracking-wider transition-colors hover:text-base-content ${className}`}
      >
        <button
          type="button"
          onClick={() => handleSort(field)}
          className="group/button flex w-full items-center gap-1.5 rounded-sm text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {label}
          {renderSortIcon(field)}
        </button>
      </th>
    );
  }

  function amountTone(t: Transaction) {
    return `font-mono text-sm font-semibold tracking-tight tabular-nums ${
      t.type === "expense"
        ? "text-rose-600 dark:text-rose-400"
        : t.type === "income"
          ? "text-emerald-600 dark:text-emerald-400"
          : "text-sky-600 dark:text-sky-400"
    }`;
  }

  /**
   * Inline delete, shared by the table row and the stacked phone row so a
   * delete always asks before it acts and the 40px target is the same one.
   */
  function renderRowActions(t: Transaction) {
    if (confirmId === t.id) {
      return (
        <div className="flex flex-wrap items-center justify-end gap-1.5 animate-in fade-in zoom-in-95 duration-150 motion-reduce:animate-none">
          <span className="text-[11px] text-base-content/70">Delete?</span>
          <button
            className="btn btn-error btn-sm rounded-full focus-visible:outline-2 focus-visible:outline-offset-2"
            onClick={() => handleDelete(t)}
            disabled={isPending}
            aria-label={`Confirm delete of ${t.title}`}
          >
            {isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
            ) : (
              <Check className="h-3.5 w-3.5" aria-hidden />
            )}
            Yes
          </button>
          <button
            className="btn btn-ghost btn-sm btn-circle"
            onClick={() => setConfirmId(null)}
            disabled={isPending}
            aria-label="Cancel delete"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>
      );
    }
    // 40px target with normal-contrast icon: the old 24px glyph at 30% opacity
    // sat at 1.99:1 and was the smallest thing on the row.
    return (
      <button
        className="btn btn-ghost btn-sm btn-square h-10 w-10 text-base-content/70 hover:bg-error/10 hover:text-error"
        onClick={() => {
          setConfirmId(t.id);
          setError(null);
        }}
        aria-label={`Delete ${t.title}`}
      >
        <Trash2 className="h-4 w-4" aria-hidden />
      </button>
    );
  }

  return (
    <div className="card w-full overflow-hidden border border-base-content/10 bg-base-100 shadow-sm">
      {/* Top Toolbar */}
      <div className="border-b border-base-content/5 p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          {/* Header Title + Stats Count Badge */}
          <div className="flex items-center gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-base font-bold tracking-tight text-base-content">
                  Transactions
                </h2>
                {/* Counts what is on screen. Saying "100" while older pages
                    exist made the total look like it was shrinking and growing
                    as you paged. */}
                <span className="inline-flex items-center rounded-full bg-base-200/80 px-2 py-0.5 text-xs font-semibold text-base-content/70">
                  {loadedCount} loaded
                </span>
              </div>
              <p className="mt-0.5 text-xs text-base-content/50">
                View, filter, and inspect your latest transactions
              </p>
            </div>
          </div>

          {/* Search + Page Size Controls */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Search Input Bar */}
            <div className="relative flex-1 sm:w-72 sm:flex-initial">
              <label htmlFor="transactions-search" className="sr-only">
                Search transactions
              </label>
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-base-content/50"
                aria-hidden="true"
              />
              <input
                id="transactions-search"
                ref={searchInputRef}
                type="search"
                placeholder="Search transactions..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                className="input input-sm w-full rounded-full border-base-content/15 bg-base-200/40 pl-8.5 pr-8 text-xs transition-colors placeholder:text-base-content/50 focus:border-primary focus:bg-base-100 focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
              {searchQuery ? (
                <button
                  type="button"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-base-content/50 transition-colors hover:text-base-content"
                  onClick={() => {
                    setSearchQuery("");
                    setCurrentPage(1);
                    searchInputRef.current?.focus();
                  }}
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : (
                <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-base-content/10 bg-base-100 px-1.5 py-0.5 text-[10px] font-medium text-base-content/50 sm:inline-block">
                  /
                </kbd>
              )}
            </div>

            {/* Segmented Page Size Pills */}
            <div
              role="group"
              aria-label="Rows per page"
              className="flex items-center rounded-full border border-base-content/10 bg-base-200/40 p-0.5 text-xs"
            >
              {[10, 25, 50].map((size) => (
                <button
                  key={size}
                  type="button"
                  aria-pressed={pageSize === size}
                  onClick={() => {
                    setPageSize(size);
                    setCurrentPage(1);
                  }}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    pageSize === size
                      ? "bg-base-100 text-base-content shadow-sm ring-1 ring-base-content/5"
                      : "text-base-content/60 hover:text-base-content"
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-end gap-3 border-t border-base-content/5 pt-4">
          <div>
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-base-content/50">
              Transaction scope
            </p>
            <ScopeFilter scope={scope} />
            <p className="mt-1.5 text-[11px] text-base-content/50">
              Applies to transactions only
            </p>
          </div>
        </div>

        {error && (
          <div role="alert" className="alert alert-error mt-4 py-2 text-xs">
            <span>{error}</span>
          </div>
        )}

        {undoTarget && (
          <div
            role="status"
            aria-live="polite"
            className="alert mt-4 flex-wrap py-2 text-xs"
          >
            <span>Deleted “{undoTarget.title}”.</span>
            <button
              type="button"
              className="btn btn-xs gap-1.5"
              onClick={handleUndo}
              disabled={isPending}
            >
              <Undo2 className="h-3 w-3" aria-hidden="true" />
              Undo
            </button>
          </div>
        )}
      </div>

      {/* Main Table Content */}
      <div>
        {transactions.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <div className="rounded-full bg-primary/10 p-3.5 text-primary">
              <Sparkles className="h-6 w-6" aria-hidden />
            </div>
            <h3 className="mt-3 text-base font-semibold text-base-content">
              Say what you spent.
            </h3>
            <p className="mt-1 max-w-sm text-xs text-base-content/60">
              Tell the AI assistant — “I spent $45 on groceries today” — and
              it fills in the amount, category and type for you to confirm.
            </p>
            <button
              type="button"
              className="btn btn-primary btn-sm mt-4 gap-2"
              onClick={() => assistant?.open()}
            >
              <Sparkles className="h-4 w-4" aria-hidden />
              Open the AI assistant
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm mt-1 text-xs text-base-content/70"
              onClick={requestAddTransaction}
            >
              Or add it by hand
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 text-center">
            <div className="rounded-full bg-base-200/50 p-3 text-base-content/50">
              <Search className="h-5 w-5" />
            </div>
            {hasOlderRecords ? (
              <>
                {/* The search only covers what has been fetched. Saying
                    "no results" here would tell a user last quarter's rent
                    never existed. */}
                <p className="mt-2 text-xs font-semibold text-base-content">
                  No matches in the {loadedCount} most recent transactions
                </p>
                <p className="max-w-sm text-[11px] text-base-content/60">
                  Older records are not loaded yet, so this is not the whole
                  history.
                </p>
                <button
                  type="button"
                  className="btn btn-sm mt-3 gap-1.5"
                  onClick={searchAllRecords}
                  disabled={isPending}
                >
                  {isPending ? (
                    <Loader2 className="h-3 w-3 animate-spin" aria-hidden />
                  ) : (
                    <Database className="h-3 w-3" aria-hidden />
                  )}
                  Search older records
                </button>
              </>
            ) : (
              <>
                <p className="mt-2 text-xs font-semibold text-base-content">
                  No transactions match “{searchQuery}”
                </p>
                <p className="text-[11px] text-base-content/60">
                  All {loadedCount} loaded transactions were searched.
                </p>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm mt-3 text-primary"
                  onClick={() => setSearchQuery("")}
                >
                  Reset search
                </button>
              </>
            )}
          </div>
        ) : (
          <>
            {/* Below `md` the seven-column table put the amount and the
                delete control off-screen — one sideways swipe per row. The
                same records become stacked rows that fit the width. */}
            <ul
              aria-label="Transactions"
              className="divide-y divide-base-content/5 md:hidden"
            >
              {paginated.map((t) => {
                const typeCfg = TYPE_CONFIG[t.type] ?? TYPE_CONFIG.expense;
                return (
                  <li
                    key={t.id}
                    className="flex flex-wrap items-start gap-x-3 gap-y-1.5 px-4 py-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-base-content">
                        {t.title}
                      </p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[11px] text-base-content/60">
                        <span className="whitespace-nowrap">
                          {formatDate(t.created_at)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{t.category}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${typeCfg.badgeClass}`}
                        >
                          {typeCfg.label}
                        </span>
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <p className={`${amountTone(t)} text-right`}>
                        {t.type === "expense" ? "-" : "+"}
                        {format(t.amount)}
                      </p>
                      {renderRowActions(t)}
                    </div>
                  </li>
                );
              })}
            </ul>

            <div
              role="region"
              aria-label="Transactions table, scrolls horizontally"
              tabIndex={0}
              className="hidden overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary md:block"
            >
              <table className="table w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-base-content/10 bg-base-200/30 text-[11px] font-medium uppercase tracking-wider text-base-content/60">
                    {renderSortableHeader("title", "Title", "pl-6")}
                    {renderSortableHeader("category", "Category")}
                    {renderSortableHeader("type", "Type")}
                    <th className="py-3.5">Scope</th>
                    {renderSortableHeader("amount", "Amount")}
                    {renderSortableHeader("created_at", "Date")}
                    <th className="py-3.5 pr-6 text-right">Action</th>
                  </tr>
                </thead>
                <tbody
                  key={`${pageIndex}-${sortField}-${sortOrder}-${searchQuery}`}
                  className="divide-y divide-base-content/5"
                >
                  {paginated.map((t) => {
                    const typeCfg = TYPE_CONFIG[t.type] ?? TYPE_CONFIG.expense;
                    return (
                      <tr
                        key={t.id}
                        className="group animate-in fade-in slide-in-from-bottom-1 duration-150 hover:bg-base-200/40 motion-reduce:animate-none"
                      >
                        {/* Title */}
                        <td className="py-3.5 pl-6 font-medium text-base-content">
                          {t.title}
                        </td>

                        {/* Category */}
                        <td className="py-3.5 text-base-content/70">
                          <span className="inline-flex items-center rounded-md bg-base-200/70 px-2 py-0.5 text-[11px] font-normal text-base-content/80">
                            {t.category}
                          </span>
                        </td>

                        {/* Type pill with glowing dot */}
                        <td className="py-3.5">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${typeCfg.badgeClass}`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ring-2 ${typeCfg.dotClass}`}
                            />
                            {typeCfg.label}
                          </span>
                        </td>

                        {/* Scope */}
                        <td className="py-3.5">
                          <span
                            className={`inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                              t.scope === "business"
                                ? "bg-secondary/10 text-secondary border border-secondary/20"
                                : "bg-base-200/60 text-base-content/70"
                            }`}
                          >
                            {t.scope}
                          </span>
                        </td>

                        {/* Amount */}
                        <td
                          className={`py-3.5 font-mono text-sm font-semibold tracking-tight tabular-nums ${amountTone(t)}`}
                        >
                          {t.type === "expense" ? "-" : "+"}
                          {format(t.amount)}
                        </td>

                        {/* Date */}
                        <td className="whitespace-nowrap py-3.5 text-[11px] text-base-content/60">
                          {formatDate(t.created_at)}
                        </td>

                        {/* Action buttons */}
                        <td className="py-3.5 pr-6 text-right">
                          {renderRowActions(t)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Modern Bottom Pagination Bar */}
      {filtered.length > 0 && (
        <div className="flex flex-col items-center justify-between gap-3 border-t border-base-content/5 bg-base-200/20 px-6 py-3.5 sm:flex-row">
          <p className="text-xs text-base-content/60">
            Showing{" "}
            <span className="font-semibold text-base-content">
              {startIndex}
            </span>
            –<span className="font-semibold text-base-content">{endIndex}</span>{" "}
            of{" "}
            <span className="font-semibold text-base-content">
              {sorted.length}
            </span>{" "}
            loaded
            {hasOlderRecords ? (
              <span className="text-base-content/50">
                {" "}
                · older records not loaded
              </span>
            ) : null}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3">
            {/* Page buttons */}
            {totalPages > 1 && (
              <nav aria-label="Transaction pages" className="flex items-center gap-1">
                <button
                  className="btn btn-ghost btn-sm btn-square rounded-full"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={pageIndex === 1}
                  aria-label="Previous page"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden />
                </button>

                <div className="flex items-center gap-1 px-1">
                  {Array.from({ length: totalPages }, (_, i) => i + 1)
                    .filter(
                      (p) =>
                        p === 1 ||
                        p === totalPages ||
                        Math.abs(p - pageIndex) <= 1
                    )
                    .map((p, idx, arr) => {
                      const prev = arr[idx - 1];
                      return (
                        <span key={p} className="flex items-center">
                          {prev && p - prev > 1 && (
                            <span className="px-1.5 text-xs text-base-content/50">
                              •••
                            </span>
                          )}
                          <button
                            className={`h-8 min-w-8 rounded-full px-2 text-[11px] font-semibold transition-colors ${
                              p === pageIndex
                                ? "bg-primary text-primary-content shadow-sm shadow-primary/30"
                                : "text-base-content/70 hover:bg-base-200 hover:text-base-content"
                            }`}
                            onClick={() => setCurrentPage(p)}
                            aria-label={`Page ${p}`}
                            aria-current={p === pageIndex ? "page" : undefined}
                          >
                            {p}
                          </button>
                        </span>
                      );
                    })}
                </div>

                <button
                  className="btn btn-ghost btn-sm btn-square rounded-full"
                  onClick={() =>
                    setCurrentPage((p) => Math.min(totalPages, p + 1))
                  }
                  disabled={pageIndex === totalPages}
                  aria-label="Next page"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden />
                </button>
              </nav>
            )}

            {/* Load more from database */}
            {nextCursor && (
              <button
                className="btn btn-ghost btn-sm gap-1.5 rounded-full text-primary hover:bg-primary/10"
                onClick={() => handleLoadMore()}
                disabled={isPending}
              >
                {isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                ) : (
                  <Database className="h-3.5 w-3.5" aria-hidden />
                )}
                Fetch older records
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
