"use client";

import { categorySeriesColor } from "@/lib/chart-series";
import { useCurrencyFormatter } from "@/lib/currency/use-display-currency";
import type { CategoryTotal } from "@/lib/summary";

import CategoryLedger from "./CategoryLedger";

export default function RankedCategoryList({
  categories,
}: {
  categories: CategoryTotal[];
}) {
  const format = useCurrencyFormatter();
  const total = categories.reduce((sum, category) => sum + category.amount, 0);
  const items = categories.map((category, index) => ({
    name: category.category,
    amount: category.amount,
    color: categorySeriesColor(index),
  }));

  return (
    <CategoryLedger
      items={items}
      total={total}
      formatAmount={format}
      ariaLabel="Ranked spending by category"
      twoColumn
    />
  );
}
