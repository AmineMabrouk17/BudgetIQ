"use client";

import {
  ArrowDownRight,
  ArrowUpRight,
  Minus,
  type LucideIcon,
} from "lucide-react";
import type { Summary } from "@/lib/summary";
import { useCurrencyFormatter } from "@/lib/currency/use-display-currency";
import {
  SUMMARY_CARDS,
  type CardDelta,
  type DeltaDirection,
  type DeltaTone,
} from "@/lib/dashboard-cards";

const TONE_CLASSES: Record<DeltaTone, string> = {
  positive: "border-success/30 bg-success/10 text-success",
  negative: "border-error/30 bg-error/10 text-error",
  neutral: "border-base-content/20 bg-base-content/5 text-base-content/70",
};

const DIRECTION_ICONS: Record<DeltaDirection, LucideIcon> = {
  up: ArrowUpRight,
  down: ArrowDownRight,
  flat: Minus,
};

/**
 * Good/bad is encoded three ways — icon, sign, and colour — so the delta is
 * still readable without colour vision. The full sentence lives in an
 * `sr-only` node and in a hover/focus tooltip, so the shortened chip never
 * hides meaning.
 */
function DeltaChip({ delta }: { delta: CardDelta }) {
  const Icon = DIRECTION_ICONS[delta.direction];

  return (
    <div className="group relative inline-flex flex-wrap items-center gap-x-2 gap-y-1">
      <span className="sr-only">{delta.description}</span>
      <span
        aria-hidden="true"
        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-sm font-semibold ${TONE_CLASSES[delta.tone]}`}
      >
        <Icon className="size-3.5 shrink-0" />
        <span className="ledger-num">{delta.value}</span>
      </span>
      {delta.detail ? (
        <span
          aria-hidden="true"
          className="text-[11px] font-medium text-base-content/60"
        >
          {delta.detail}
        </span>
      ) : null}
      <span
        aria-hidden="true"
        role="presentation"
        className="pointer-events-none absolute bottom-full left-0 z-20 mb-2 w-max max-w-[18rem] rounded-lg border border-base-content/15 bg-base-200 px-3 py-2 text-left text-[11px] font-normal leading-snug text-base-content opacity-0 shadow-lg transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100"
      >
        {delta.description}
      </span>
    </div>
  );
}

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

      {/* One real card per figure at every breakpoint: 1 column on phones,
          2 on tablets, 4 on desktop. Plain flex cards instead of DaisyUI's
          `.stat`, whose `nowrap` rows and dashed inline border clipped the
          comparison text and left the icon outside the content flow. */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          const ctx = { summary, format };
          const period =
            typeof card.period === "function"
              ? card.period(summary)
              : card.period;
          const comparison = card.renderComparison(ctx);
          return (
            <article
              key={card.id}
              aria-labelledby={`summary-${card.id}-title`}
              className="flex h-full flex-col gap-4 rounded-box border border-base-content/10 bg-base-100 p-4 shadow-sm lg:p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3
                    id={`summary-${card.id}-title`}
                    className="text-[11px] font-semibold uppercase tracking-[0.08em] text-base-content/70"
                  >
                    {card.title}
                  </h3>
                  <p className="mt-1 text-[11px] leading-snug text-base-content/60">
                    {period}
                  </p>
                </div>
                <span
                  aria-hidden="true"
                  className={`grid size-8 shrink-0 place-items-center rounded-lg bg-base-content/5 ${card.iconClass}`}
                >
                  <Icon className="size-4" />
                </span>
              </div>

              <p className="ledger-num break-words text-2xl font-bold leading-tight text-base-content">
                {card.renderValue(ctx)}
              </p>

              <div className="mt-auto space-y-2">
                {comparison.delta ? (
                  <DeltaChip delta={comparison.delta} />
                ) : null}
                <p
                  className="text-xs leading-snug text-base-content/60"
                  title={comparison.context}
                >
                  {comparison.context}
                </p>
                {comparison.note ? (
                  <p className="text-[11px] leading-snug text-base-content/60">
                    {comparison.note}
                  </p>
                ) : null}
              </div>
            </article>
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
