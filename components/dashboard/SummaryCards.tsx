"use client";

import type { Summary } from "@/lib/summary";
import { useCurrencyFormatter } from "@/lib/currency/use-display-currency";
import { SUMMARY_CARDS } from "@/lib/dashboard-cards";

export default function SummaryCards({
  summary,
  hasTransactions,
}: {
  summary: Summary;
  hasTransactions: boolean;
}) {
  const format = useCurrencyFormatter();
  const cards = SUMMARY_CARDS;

  return (
    <section aria-label="Financial summary">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-base-content">
          Financial Summary
        </h2>
      </div>

      {/* Unified inline grid for the four summary cards. Four real cards at
          four columns, so 1280 does not leave an orphan on a second row; the
          skeleton reads the same count from SUMMARY_CARDS. */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          const ctx = { summary, format };
          const period =
            typeof card.period === "function"
              ? card.period(summary)
              : card.period;
          return (
            <div key={card.id} className="stat rounded-box bg-base-100 shadow">
              <div className={`stat-figure ${card.iconClass}`}>
                <Icon className="h-8 w-8" />
              </div>
              <div className="stat-title flex flex-wrap items-baseline gap-1.5">
                <span>{card.title}</span>
                <span className="text-[11px] font-normal normal-case tracking-normal text-base-content/60">
                  · {period}
                </span>
              </div>
              <div className="stat-value text-2xl">{card.renderValue(ctx)}</div>
              <div className="stat-desc">{card.renderSubtitle(ctx)}</div>
            </div>
          );
        })}
      </div>

      {!hasTransactions && (
        <p className="mt-3 text-sm text-base-content/60">
          No transactions yet — add your first one and your summary will update
          live.
        </p>
      )}
    </section>
  );
}
