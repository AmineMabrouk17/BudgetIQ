/**
 * Placeholders streamed ahead of the dashboard's data.
 *
 * Each skeleton mirrors the box model of the component it stands in for, so
 * swapping the fallback for the real content does not reflow the page
 * (Cumulative Layout Shift) and the surrounding layout does not jump.
 *
 * Two rules keep that promise honest:
 *   - one placeholder per real card, read from the same definition
 *     `SummaryCards` maps over, and
 *   - the same column counts as the real grid at every breakpoint.
 * The pulse is decorative, so it stops for `prefers-reduced-motion`.
 */

import { SUMMARY_CARDS } from "@/lib/dashboard-cards";

const SUMMARY_GRID = "grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4";

function Bar({ className }: { className: string }) {
  return (
    <div
      className={`animate-pulse rounded bg-base-300 motion-reduce:animate-none ${className}`}
    />
  );
}

export function SummaryCardsSkeleton() {
  return (
    <section aria-label="Financial summary" aria-busy="true">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-base-content">
          Financial Summary
        </h2>
      </div>
      <div className={SUMMARY_GRID}>
        {SUMMARY_CARDS.map((card) => (
          <div
            key={card.id}
            className="flex h-full flex-col gap-4 rounded-box border border-base-content/10 bg-base-100 p-4 shadow-sm lg:p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-2">
                <Bar className="h-3 w-20" />
                <Bar className="h-2.5 w-24" />
              </div>
              <Bar className="size-8 rounded-lg" />
            </div>
            <Bar className="h-7 w-32" />
            <div className="mt-auto space-y-2">
              <Bar className="h-6 w-24 rounded-full" />
              <Bar className="h-3 w-full" />
              <Bar className="h-3 w-2/3" />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function AnalyticsSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Analytics"
      className="card w-full bg-base-100 shadow"
    >
      <div className="card-body">
        <Bar className="h-6 w-40" />
        <Bar className="h-72 w-full" />
      </div>
    </div>
  );
}

export function TransactionTableSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Transactions"
      className="card w-full overflow-hidden border border-base-content/10 bg-base-100 shadow-sm"
    >
      <div className="border-b border-base-content/5 p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <Bar className="h-4 w-40" />
            <Bar className="h-3 w-56" />
          </div>
          <div className="flex items-center gap-2.5">
            <Bar className="h-8 w-72 rounded-full" />
            <Bar className="h-8 w-24 rounded-full" />
          </div>
        </div>
      </div>
      <div className="space-y-3 p-5 sm:p-6">
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="flex items-center gap-4">
            <Bar className="h-8 w-8 rounded-full" />
            <Bar className="h-3 flex-1" />
            <Bar className="h-3 w-20" />
          </div>
        ))}
      </div>
    </div>
  );
}
