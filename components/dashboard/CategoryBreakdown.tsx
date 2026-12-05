"use client";

import type { CategoryTotal } from "@/lib/summary";
import { useCurrencyWholeFormatter } from "@/lib/currency/use-display-currency";

import CategoryChart from "./CategoryChart";
import ChartFooter from "./ChartFooter";
import ChartHeader from "./ChartHeader";
import RankedCategoryList from "./RankedCategoryList";
import SegmentedControl from "./SegmentedControl";

export type CategoryView = "donut" | "ranked";

export default function CategoryBreakdown({
  categories,
  view,
  onViewChange,
}: {
  categories: CategoryTotal[];
  view: CategoryView;
  onViewChange: (view: CategoryView) => void;
}) {
  const formatWhole = useCurrencyWholeFormatter();
  const total = categories.reduce((sum, category) => sum + category.amount, 0);
  const topTwo = categories.slice(0, 2);
  const topTwoShare =
    total > 0
      ? topTwo.reduce((sum, category) => sum + category.amount, 0) / total
      : 0;
  const largest = topTwo[0];
  const largestShare =
    largest && total > 0 ? (largest.amount / total) * 100 : 0;

  return (
    <div className="card w-full bg-base-100 shadow">
      <div className="card-body">
        <ChartHeader
          title="Spending by Category"
          subtitle={`All spending · ${categories.length} ${
            categories.length === 1 ? "category" : "categories"
          }`}
          meta={
            categories.length > 0 ? (
              <SegmentedControl
                options={[
                  { value: "donut", label: "Donut" },
                  { value: "ranked", label: "Ranked" },
                ]}
                value={view}
                onChange={onViewChange}
                ariaLabel="Category view"
              />
            ) : undefined
          }
        />

        {categories.length === 0 ? (
          <p className="py-16 text-center text-sm text-ink-mute">
            No expenses yet — your category breakdown will appear here.
          </p>
        ) : (
          <>
            {view === "donut" ? (
              <CategoryChart categories={categories} />
            ) : (
              <RankedCategoryList categories={categories} />
            )}

            <ChartFooter
              tone="neutral"
              note={
                topTwo.length === 2 ? (
                  <>
                    {topTwo[0].category} and {topTwo[1].category} account for{" "}
                    <strong>{Math.round(topTwoShare * 100)}%</strong> of all
                    spending.
                  </>
                ) : largest ? (
                  <>
                    {largest.category} leads all spending at{" "}
                    <strong>{Math.round(largestShare)}%</strong>.
                  </>
                ) : null
              }
              meta={
                view === "ranked"
                  ? `Total ${formatWhole(total)}`
                  : largest
                    ? `Largest · ${largest.category} ${Math.round(largestShare)}%`
                    : undefined
              }
            />
          </>
        )}
      </div>
    </div>
  );
}
