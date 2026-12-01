import { headers } from "next/headers";
import {
  getPreviewMockSession,
  PREVIEW_USER_EMAIL,
  PREVIEW_USER_ID,
  PREVIEW_USER_NAME,
} from "@/lib/auth/preview-bypass";
import type { Profile } from "@/lib/profiles";
import type { Transaction } from "@/types/transaction";

/**
 * Deterministic demo data for signed preview QA requests.
 *
 * The software factory captures before/after evidence of authenticated pages by
 * signing a request with `PREVIEW_TEST_SECRET` (see `lib/auth/preview-bypass`).
 * Those requests get a synthetic user, but a real Supabase project is not
 * reachable from CI, so the read paths return this fixture instead of querying.
 *
 * Everything here is inert unless `getPreviewMockSession()` returns a session,
 * which requires `VERCEL_ENV=preview`, a configured secret and a valid,
 * fresh HMAC — the same guard the authenticated pages already rely on.
 */

export const DEMO_USER_ID = PREVIEW_USER_ID;

/** The demo user's profile, shared by the signed-preview read paths. */
export const DEMO_PROFILE: Profile = {
  id: DEMO_USER_ID,
  email: PREVIEW_USER_EMAIL,
  full_name: PREVIEW_USER_NAME,
  avatar_url: null,
};

const DAY = 24 * 60 * 60 * 1000;

function daysAgo(days: number, hour = 9): string {
  const date = new Date(Date.now() - days * DAY);
  date.setHours(hour, 0, 0, 0);
  return date.toISOString();
}

type DemoSeed = {
  id: string;
  type: Transaction["type"];
  title: string;
  amount: number;
  category: string;
  scope: NonNullable<Transaction["scope"]>;
  days: number;
};

// Enough rows to fill the table, exercise grouping and both scopes, and give
// the summary cards and analytics real shape — but small enough to read.
const DEMO_SEEDS: DemoSeed[] = [
  { id: "demo-txn-01", type: "income", title: "November salary", amount: 5200, category: "Salary", scope: "personal", days: 12 },
  { id: "demo-txn-02", type: "expense", title: "Rent", amount: 1450, category: "Housing", scope: "personal", days: 11 },
  { id: "demo-txn-03", type: "expense", title: "Weekly groceries", amount: 128.4, category: "Food", scope: "personal", days: 9 },
  { id: "demo-txn-04", type: "expense", title: "Coffee with client", amount: 15, category: "Food", scope: "business", days: 8 },
  { id: "demo-txn-05", type: "income", title: "Freelance invoice #142", amount: 950, category: "Freelance", scope: "business", days: 7 },
  { id: "demo-txn-06", type: "expense", title: "Train pass", amount: 92, category: "Transport", scope: "personal", days: 6 },
  { id: "demo-txn-07", type: "expense", title: "Design software", amount: 45, category: "Software", scope: "business", days: 5 },
  { id: "demo-txn-08", type: "expense", title: "Pharmacy", amount: 23.75, category: "Health", scope: "personal", days: 4 },
  { id: "demo-txn-09", type: "expense", title: "Electricity bill", amount: 76.2, category: "Utilities", scope: "personal", days: 3 },
  { id: "demo-txn-10", type: "income", title: "Dividend payout", amount: 62.5, category: "Investments", scope: "personal", days: 3 },
  { id: "demo-txn-11", type: "expense", title: "Team lunch", amount: 84.3, category: "Food", scope: "business", days: 2 },
  { id: "demo-txn-12", type: "expense", title: "Streaming bundle", amount: 19.99, category: "Subscriptions", scope: "personal", days: 2 },
  { id: "demo-txn-13", type: "expense", title: "Book: Deep Work", amount: 18.5, category: "Learning", scope: "personal", days: 1 },
  { id: "demo-txn-14", type: "expense", title: "Airport taxi", amount: 34.9, category: "Transport", scope: "business", days: 1 },
  { id: "demo-txn-15", type: "expense", title: "Preview demo purchase", amount: 41.15, category: "Food", scope: "personal", days: 0 },

  // Older pay cycles so the dashboard has a real baseline to compare against:
  // one salary and a matching spending window per previous cycle.
  { id: "demo-txn-16", type: "income", title: "October salary", amount: 5000, category: "Salary", scope: "personal", days: 43 },
  { id: "demo-txn-17", type: "expense", title: "October rent", amount: 1400, category: "Housing", scope: "personal", days: 42 },
  { id: "demo-txn-18", type: "expense", title: "October groceries", amount: 420, category: "Food", scope: "personal", days: 38 },
  { id: "demo-txn-19", type: "expense", title: "October transport", amount: 88, category: "Transport", scope: "personal", days: 34 },
  { id: "demo-txn-20", type: "expense", title: "October utilities", amount: 76, category: "Utilities", scope: "personal", days: 32 },
  { id: "demo-txn-21", type: "income", title: "September salary", amount: 4900, category: "Salary", scope: "personal", days: 73 },
  { id: "demo-txn-22", type: "expense", title: "September rent", amount: 1400, category: "Housing", scope: "personal", days: 72 },
  { id: "demo-txn-23", type: "expense", title: "September groceries", amount: 410, category: "Food", scope: "personal", days: 68 },
  { id: "demo-txn-24", type: "expense", title: "September transport", amount: 85, category: "Transport", scope: "personal", days: 64 },
  { id: "demo-txn-25", type: "expense", title: "September utilities", amount: 70, category: "Utilities", scope: "personal", days: 62 },
  { id: "demo-txn-26", type: "income", title: "August salary", amount: 4800, category: "Salary", scope: "personal", days: 103 },
  { id: "demo-txn-27", type: "expense", title: "August rent", amount: 1400, category: "Housing", scope: "personal", days: 102 },
  { id: "demo-txn-28", type: "expense", title: "August groceries", amount: 430, category: "Food", scope: "personal", days: 98 },
  { id: "demo-txn-29", type: "expense", title: "August transport", amount: 90, category: "Transport", scope: "personal", days: 94 },
  { id: "demo-txn-30", type: "expense", title: "August utilities", amount: 68, category: "Utilities", scope: "personal", days: 92 },
];

export const DEMO_TRANSACTIONS: Transaction[] = DEMO_SEEDS.map((seed) => ({
  id: seed.id,
  user_id: DEMO_USER_ID,
  type: seed.type,
  title: seed.title,
  amount: seed.amount,
  category: seed.category,
  created_at: daysAgo(seed.days),
  scope: seed.scope,
}));

/**
 * Whether the current request is a signed preview QA request.
 *
 * Call sites are the read paths the dashboard uses; each returns the fixture
 * before opening a Supabase query that CI could never satisfy.
 */
export async function isPreviewDemoRequest(): Promise<boolean> {
  try {
    return (await getPreviewMockSession(await headers())) !== null;
  } catch {
    // No request scope (unit tests, scripts): never in demo mode.
    return false;
  }
}

/**
 * Transactions a signed preview session added during this server process.
 *
 * The fixture above is read-only, so a QA click on "Add" would otherwise try to
 * insert into a Supabase project where the synthetic user does not exist and
 * fail. Storing writes in process memory lets authenticated preview flows —
 * capture-evidence and the voice-note e2e — exercise the real create path
 * without a database. The store is only reachable through a signed preview
 * request and never exists in production.
 */
const PREVIEW_WRITES_KEY = "__budgetiqPreviewTransactionWrites";

function previewWriteStore(): Transaction[] {
  const holder = globalThis as typeof globalThis & {
    [PREVIEW_WRITES_KEY]?: Transaction[];
  };
  holder[PREVIEW_WRITES_KEY] ??= [];
  return holder[PREVIEW_WRITES_KEY];
}

/** Adds a tile the preview dashboard should render after revalidation. */
export function addPreviewDemoTransaction(transaction: Transaction): void {
  previewWriteStore().unshift(transaction);
}

/** Removes one preview-session write, for tests and cleanup. */
export function removePreviewDemoTransaction(id: string): void {
  const store = previewWriteStore();
  const index = store.findIndex((transaction) => transaction.id === id);
  if (index !== -1) store.splice(index, 1);
}

function previewRows(): Transaction[] {
  return [...previewWriteStore(), ...DEMO_TRANSACTIONS];
}

export async function previewDemoTransactions(
  scope: Transaction["scope"] | null = null
): Promise<Transaction[]> {
  const rows = scope
    ? previewRows().filter((transaction) => transaction.scope === scope)
    : previewRows();
  return rows.map((row) => ({ ...row }));
}

export async function previewDemoTransactionsBetween(
  startISO: string,
  endISO: string,
  limit = 500
): Promise<Transaction[]> {
  const rows = previewRows().filter(
    (transaction) =>
      transaction.created_at >= startISO && transaction.created_at < endISO
  );
  return rows.slice(0, limit).map((row) => ({ ...row }));
}
