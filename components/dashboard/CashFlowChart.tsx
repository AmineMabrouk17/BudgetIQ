"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { CashFlowMonth } from "@/lib/analytics";
import { useCurrencyFormatter } from "@/lib/currency/use-display-currency";

export default function CashFlowChart({
  data,
}: {
  data: CashFlowMonth[];
}) {
  const format = useCurrencyFormatter();

  if (data.length === 0) {
    return (
      <div className="card w-full bg-base-100 shadow">
        <div className="card-body items-center text-center">
          <h2 className="card-title">Cash Flow</h2>
          <p className="text-sm text-base-content/60">
            No transactions yet — your cash flow chart will appear here.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="card w-full bg-base-100 shadow">
      <div className="card-body">
        <h2 className="card-title">Cash Flow</h2>
        <div className="h-72 w-full" aria-hidden="true">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} tickFormatter={(v) => format(v)} />
              <Tooltip formatter={(value) => format(Number(value))} />
              <Legend />
              <Bar
                dataKey="income"
                name="Income"
                fill="var(--bi-positive)"
                radius={[2, 2, 0, 0]}
              />
              <Bar
                dataKey="expense"
                name="Expense"
                fill="var(--bi-negative)"
                radius={[2, 2, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <table className="sr-only">
          <caption>Income and expense by month</caption>
          <thead>
            <tr>
              <th scope="col">Month</th>
              <th scope="col">Income</th>
              <th scope="col">Expense</th>
            </tr>
          </thead>
          <tbody>
            {data.map((month) => (
              <tr key={month.month}>
                <th scope="row">{month.month}</th>
                <td>{format(month.income)}</td>
                <td>{format(month.expense)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
