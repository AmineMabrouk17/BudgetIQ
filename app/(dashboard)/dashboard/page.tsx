import { Suspense } from "react";
import type { TransactionScopeFilter } from "@/lib/transactions";
import AddTransactionModal from "@/components/dashboard/AddTransactionModal";
import ChatDrawer from "@/components/ai/ChatDrawer";
import DashboardSummary from "@/components/dashboard/DashboardSummary";
import DashboardAnalytics from "@/components/dashboard/DashboardAnalytics";
import DashboardTransactions from "@/components/dashboard/DashboardTransactions";
import RatesNotice from "@/components/dashboard/RatesNotice";
import SectionError from "@/components/dashboard/SectionError";
import {
  AnalyticsSkeleton,
  SummaryCardsSkeleton,
  TransactionTableSkeleton,
} from "@/components/dashboard/DashboardSkeletons";

function parseScope(
  raw: string | string[] | undefined
): TransactionScopeFilter {
  return raw === "business" || raw === "personal" ? raw : null;
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const scope = parseScope((await searchParams).scope);

  // No data is awaited here on purpose. The heading and skeletons are
  // the shell, and each section streams in behind its own boundary as its
  // queries resolve — so the document is flushed before the transaction reads
  // finish instead of waiting on all of them.
  //
  // Each section also gets its own error boundary: one failed query leaves the
  // other two sections usable instead of replacing the whole dashboard.
  return (
    <ChatDrawer>
      <main
        id="main"
        tabIndex={-1}
        className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-6 p-4 pb-28 sm:p-6 sm:pb-6"
      >
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-bold text-base-content sm:text-3xl">
            Dashboard
          </h1>
          <AddTransactionModal />
        </header>
        <RatesNotice />
        <SectionError label="Financial summary">
          <Suspense fallback={<SummaryCardsSkeleton />}>
            <DashboardSummary />
          </Suspense>
        </SectionError>
        <SectionError label="Analytics">
          <Suspense fallback={<AnalyticsSkeleton />}>
            <DashboardAnalytics />
          </Suspense>
        </SectionError>
        <SectionError label="Transactions">
          <Suspense fallback={<TransactionTableSkeleton />}>
            <DashboardTransactions scope={scope} />
          </Suspense>
        </SectionError>
      </main>
    </ChatDrawer>
  );
}
