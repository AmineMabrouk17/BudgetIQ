import { cache } from "react";
import { randomUUID } from "node:crypto";
import { createClient, getUser } from "@/lib/supabase/server";
import {
  addPreviewDemoTransaction,
  isPreviewDemoRequest,
  previewDemoTransactions,
  previewDemoTransactionsBetween,
} from "@/lib/preview/demo-data";
import type {
  CreateTransactionInput,
  Transaction,
  TransactionScope,
  TransactionType,
} from "@/types/transaction";

type TransactionRow = {
  id: string;
  user_id: string;
  type: string;
  title: string;
  amount: string;
  category: string;
  created_at: string;
  scope: string;
};

function toTransaction(row: TransactionRow): Transaction {
  return {
    id: row.id,
    user_id: row.user_id,
    type: row.type as TransactionType,
    title: row.title,
    amount: Number(row.amount),
    category: row.category,
    created_at: row.created_at,
    scope: (row.scope as TransactionScope) ?? "personal",
  };
}

const SELECT_COLS =
  "id, user_id, type, title, amount, category, created_at, scope";

export const TRANSACTION_PAGE_SIZE = 100;

/**
 * Resolves the caller from the request-scoped session memo.
 *
 * Every loader below used to call `supabase.auth.getUser()` itself, which
 * revalidates the session against the Auth API on each call. The dashboard
 * fires four of these loaders per view, so that was four identical round-trips
 * per page render. They all share the memoised `getUser()` instead, and
 * because it is `cache()`-wrapped, concurrent loaders share one lookup.
 */
async function requireUserId(): Promise<string> {
  const user = await getUser();
  if (!user) throw new Error("Unauthorized");
  return user.id;
}

export type TransactionPage = {
  transactions: Transaction[];
  nextCursor: string | null;
};

type PageCursor = { created_at: string; id: string };

function encodeCursor(cursor: PageCursor): string {
  return Buffer.from(JSON.stringify(cursor)).toString("base64url");
}

function decodeCursor(raw: string): PageCursor {
  try {
    const parsed = JSON.parse(Buffer.from(raw, "base64url").toString("utf8"));
    if (
      typeof parsed === "object" &&
      parsed !== null &&
      typeof parsed.created_at === "string" &&
      typeof parsed.id === "string"
    ) {
      return parsed as PageCursor;
    }
  } catch {
    // fall through to thrown error
  }
  throw new Error("Invalid transaction cursor");
}

export type TransactionScopeFilter = TransactionScope | null;

async function fetchTransactions(
  scope: TransactionScopeFilter = null
): Promise<Transaction[]> {
  if (await isPreviewDemoRequest()) return previewDemoTransactions(scope);
  await requireUserId();

  const supabase = await createClient();

  let query = supabase
    .from("transactions")
    .select(SELECT_COLS)
    .order("created_at", { ascending: false });

  if (scope) query = query.eq("scope", scope);

  const { data, error } = await query;

  if (error) throw error;
  return (data ?? []).map(toTransaction);
}

/**
 * The full transaction list, memoised per request.
 *
 * The summary cards and the analytics charts both need every transaction and
 * both read only — memoising keeps that to one unbounded query per request
 * even though they resolve inside separate Suspense boundaries.
 */
export const getTransactions = cache(fetchTransactions);

export async function getTransactionsPage(
  cursor?: string,
  scope: TransactionScopeFilter = null
): Promise<TransactionPage> {
  if (await isPreviewDemoRequest()) {
    const rows = await previewDemoTransactions(scope);
    return { transactions: rows, nextCursor: null };
  }
  await requireUserId();

  const supabase = await createClient();

  let query = supabase
    .from("transactions")
    .select(SELECT_COLS)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(TRANSACTION_PAGE_SIZE + 1);

  if (scope) query = query.eq("scope", scope);

  if (cursor) {
    const parsed = decodeCursor(cursor);
    query = query.or(
      `created_at.lt.${parsed.created_at},and(created_at.eq.${parsed.created_at},id.lt.${parsed.id})`
    );
  }

  const { data, error } = await query;
  if (error) throw error;

  const rows = data ?? [];
  const hasMore = rows.length > TRANSACTION_PAGE_SIZE;
  const pageRows = hasMore ? rows.slice(0, TRANSACTION_PAGE_SIZE) : rows;

  const last = pageRows[pageRows.length - 1];
  return {
    transactions: pageRows.map(toTransaction),
    nextCursor:
      hasMore && last
        ? encodeCursor({
            created_at: last.created_at,
            id: last.id,
          })
        : null,
  };
}

export async function getTransactionsBetween(
  startISO: string,
  endISO: string,
  limit = 500
): Promise<Transaction[]> {
  if (await isPreviewDemoRequest()) {
    return previewDemoTransactionsBetween(startISO, endISO, limit);
  }
  await requireUserId();

  const supabase = await createClient();

  const { data, error } = await supabase
    .from("transactions")
    .select(SELECT_COLS)
    .gte("created_at", startISO)
    .lt("created_at", endISO)
    .order("created_at", { ascending: true })
    .limit(limit);

  if (error) throw error;
  return (data ?? []).map(toTransaction);
}

/**
 * Writes every input as one batch. The assistant proposes several
 * transactions from a single message, and a partial save would leave the user
 * with a ledger that disagrees with what they just confirmed.
 */
export async function insertTransactions(
  inputs: CreateTransactionInput[]
): Promise<Transaction[]> {
  if (inputs.length === 0) return [];

  const userId = await requireUserId();

  // Signed preview sessions have no Supabase identity to write as, so their
  // QA writes land in the in-memory fixture store instead. Reads already use
  // that fixture (see `isPreviewDemoRequest`).
  if (await isPreviewDemoRequest()) {
    return inputs.map((input) => {
      const transaction: Transaction = {
        id: randomUUID(),
        user_id: userId,
        type: input.type,
        title: input.title,
        amount: input.amount,
        category: input.category ?? "General",
        created_at: new Date().toISOString(),
        scope: input.scope ?? "personal",
      };
      addPreviewDemoTransaction(transaction);
      return transaction;
    });
  }

  const supabase = await createClient();
  const rows = inputs.map((input) => ({
    user_id: userId,
    type: input.type,
    title: input.title,
    amount: input.amount,
    category: input.category ?? "General",
    scope: input.scope ?? "personal",
  }));

  const { data, error } = await supabase
    .from("transactions")
    .insert(rows)
    .select();

  if (error) throw error;

  const inserted = (data ?? []).map(toTransaction);
  if (inserted.length !== inputs.length) {
    throw new Error("Not all transactions were saved. Please try again.");
  }
  return inserted;
}

export async function insertTransaction(
  input: CreateTransactionInput
): Promise<Transaction> {
  const [transaction] = await insertTransactions([input]);
  if (!transaction) throw new Error("Transaction was not saved.");
  return transaction;
}

export async function removeTransaction(id: string): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  const { data, error } = await supabase
    .from("transactions")
    .delete()
    .eq("id", id)
    .select("id");

  if (error) throw error;
  if (data.length === 0) throw new Error("Transaction not found");
}
