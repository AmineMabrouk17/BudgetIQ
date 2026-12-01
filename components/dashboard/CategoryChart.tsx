"use client";

import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import type { CategoryTotal } from "@/lib/summary";
import { useCurrencyFormatter } from "@/lib/currency/use-display-currency";
import { seriesColor } from "@/lib/chart-series";

export default function CategoryChart({
  categories,
}: {
  categories: CategoryTotal[];
}) {
  const format = useCurrencyFormatter();

  if (categories.length === 0) {
    return (
      <div className="card w-full bg-base-100 shadow">
        <div className="card-body items-center text-center">
          <h2 className="card-title">Spending by Category</h2>
          <p className="text-sm text-base-content/70">
            No expenses yet — your category breakdown will appear here.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="card w-full bg-base-100 shadow">
      <div className="card-body">
        <h2 className="card-title">Spending by Category</h2>
        {/* The chart is decoration for anyone who cannot see it; the table
            below carries the same numbers in text. */}
        <div className="h-72 w-full" aria-hidden="true">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={categories}
                dataKey="amount"
                nameKey="category"
                cx="50%"
                cy="45%"
                outerRadius={80}
              >
                {categories.map((entry, index) => (
                  <Cell key={entry.category} fill={seriesColor(index)} />
                ))}
              </Pie>
              <Tooltip
                formatter={(value) => format(Number(value))}
                labelFormatter={(label) => label}
              />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <table className="sr-only">
          <caption>Spending by category, this month</caption>
          <thead>
            <tr>
              <th scope="col">Category</th>
              <th scope="col">Amount</th>
            </tr>
          </thead>
          <tbody>
            {categories.map((entry) => (
              <tr key={entry.category}>
                <th scope="row">{entry.category}</th>
                <td>{format(entry.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
