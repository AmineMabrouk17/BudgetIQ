import { Suspense } from "react";
import type { TransactionScopeFilter } from "@/lib/transactions";
import DashboardActions from "@/components/dashboard/DashboardActions";
import DashboardSummary from "@/components/dashboard/DashboardSummary";
import DashboardAnalytics from "@/components/dashboard/DashboardAnalytics";
import DashboardTransactions from "@/components/dashboard/DashboardTransactions";
import RatesNotice from "@/components/dashboard/RatesNotice";
import SectionError from "@/components/dashboard/SectionError";
import styles from "@/components/dashboard/dashboard.module.css";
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
    <div className={styles.page}>
      <header className={styles.head}>
        <h1 className={styles.title}>Dashboard</h1>
        <DashboardActions />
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
    </div>
  );
}
