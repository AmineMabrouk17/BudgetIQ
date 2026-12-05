"use client";

import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";

import { categorySeriesColor } from "@/lib/chart-series";
import {
  useCurrencyFormatter,
  useCurrencyWholeFormatter,
} from "@/lib/currency/use-display-currency";
import { groupCategoryTail, type CategoryTotal } from "@/lib/summary";

import CategoryLedger, { type LedgerItem } from "./CategoryLedger";
import styles from "./analytics.module.css";

export default function CategoryChart({
  categories,
}: {
  categories: CategoryTotal[];
}) {
  const format = useCurrencyFormatter();
  const formatWhole = useCurrencyWholeFormatter();
  const groups = groupCategoryTail(categories, 7);

  const items: LedgerItem[] = groups.visible.map((category, index) => ({
    name: category.category,
    amount: category.amount,
    color: categorySeriesColor(index),
  }));

  if (groups.other) {
    items.push({
      name: groups.other.category,
      amount: groups.other.amount,
      color: categorySeriesColor(items.length),
      note: `${groups.other.count} ${
        groups.other.count === 1 ? "category" : "categories"
      }`,
    });
  }

  const ringData = items.map((item) => ({
    name: item.name,
    amount: item.amount,
  }));

  return (
    <div className={styles.categoryLayout}>
      <div className={styles.ringBox}>
        <div className={styles.ringChart} aria-hidden="true">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={ringData}
                dataKey="amount"
                nameKey="name"
                innerRadius="62%"
                outerRadius="94%"
                paddingAngle={1.5}
                startAngle={90}
                endAngle={-270}
                stroke="none"
                isAnimationActive={false}
              >
                {ringData.map((entry, index) => (
                  <Cell key={entry.name} fill={items[index].color} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className={styles.ringCenter}>
          <span className={styles.ringCap}>Total</span>
          <strong className={styles.ringTotal}>{formatWhole(groups.total)}</strong>
          <span className={styles.ringSub}>{categories.length} categories</span>
        </div>
      </div>

      <div className={styles.ledger}>
        <div className={styles.ledgerHead} aria-hidden="true">
          <span />
          <span>Category</span>
          <span />
          <span>Amount</span>
          <span>Share</span>
        </div>
        <CategoryLedger
          items={items}
          total={groups.total}
          formatAmount={format}
          ariaLabel="Spending by category"
        />
      </div>
    </div>
  );
}
