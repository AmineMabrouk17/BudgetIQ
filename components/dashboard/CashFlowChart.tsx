"use client";

import { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import type { CashFlowMonth } from "@/lib/analytics";
import {
  useCurrencyFormatter,
  useCurrencyWholeFormatter,
} from "@/lib/currency/use-display-currency";

import ChartFooter from "./ChartFooter";
import ChartHeader from "./ChartHeader";
import ChartLegend from "./ChartLegend";
import SegmentedControl from "./SegmentedControl";
import styles from "./analytics.module.css";

export type CashFlowView = "split" | "net";

type Axis = {
  min: number;
  max: number;
  ticks: number[];
};

type BarLabelProps = {
  x?: number | string;
  y?: number | string;
  width?: number | string;
  height?: number | string;
  value?: number | string | boolean | null;
};

type CashFlowTooltipProps = {
  active?: boolean;
  payload?: Array<{ payload?: CashFlowMonth }>;
  label?: string | number;
  format: (value: number) => string;
};

function monthShort(label: string): string {
  return label.split(" ")[0] ?? label;
}

function formatRange(months: CashFlowMonth[]): string {
  if (months.length === 0) return "";
  const first = months[0].month.split(" ");
  const last = months[months.length - 1].month.split(" ");
  const sameYear = first[1] && last[1] && first[1] === last[1];
  return sameYear
    ? `${first[0]} – ${last[0]} ${last[1]}`
    : `${months[0].month} – ${months[months.length - 1].month}`;
}

function signedWhole(value: number, format: (value: number) => string): string {
  if (value === 0) return format(0);
  return `${value < 0 ? "−" : "+"}${format(Math.abs(value))}`;
}

function signedPercent(ratio: number): string {
  const percent = ratio * 100;
  return `${percent < 0 ? "−" : ""}${Math.abs(percent).toFixed(1)}%`;
}

/** A 0–max axis with human tick steps (about three intervals). */
function positiveAxis(maxValue: number): Axis {
  if (!(maxValue > 0)) return { min: 0, max: 100, ticks: [0, 50, 100] };

  const rough = maxValue / 3;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const normalized = rough / magnitude;
  const step =
    (normalized <= 1
      ? 1
      : normalized <= 2
        ? 2
        : normalized <= 2.5
          ? 2.5
          : normalized <= 5
            ? 5
            : 10) * magnitude;
  const max = Math.ceil(maxValue / step) * step;

  return {
    min: 0,
    max,
    ticks: Array.from({ length: Math.round(max / step) + 1 }, (_, i) => i * step),
  };
}

/** A signed axis that always includes zero and uses the same human steps. */
function signedAxis(values: number[]): Axis {
  const minValue = Math.min(0, ...values);
  const maxValue = Math.max(0, ...values);
  if (minValue === 0 && maxValue === 0) {
    return { min: 0, max: 1, ticks: [0, 1] };
  }

  const rough = (maxValue - minValue) / 4;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const normalized = rough / magnitude;
  const step =
    (normalized <= 1
      ? 1
      : normalized <= 2
        ? 2
        : normalized <= 2.5
          ? 2.5
          : normalized <= 5
            ? 5
            : 10) * magnitude;
  const min = Math.floor(minValue / step) * step;
  const max = Math.ceil(maxValue / step) * step;
  const ticks: number[] = [];
  for (let value = min; value <= max + step / 2; value += step) {
    ticks.push(Number(value.toFixed(10)));
  }
  return { min, max, ticks };
}

function CashFlowTooltip({
  active,
  payload,
  label,
  format,
}: CashFlowTooltipProps) {
  const month = payload?.[0]?.payload;
  if (!active || !month) return null;

  return (
    <div className="rounded-xl border border-base-content/10 bg-base-100/90 p-3 shadow-xl backdrop-blur-md">
      <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-base-content/50">
        {String(label ?? month.month)}
      </p>
      <div className="mt-2 space-y-1.5 text-xs">
        <div className="flex items-center justify-between gap-6">
          <span className="flex items-center gap-1.5 text-base-content/65">
            <span className="h-1.5 w-1.5 rounded-full bg-positive" />
            Income
          </span>
          <span className="font-semibold tabular-nums text-base-content">
            {format(month.income)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-6">
          <span className="flex items-center gap-1.5 text-base-content/65">
            <span className="h-1.5 w-1.5 rounded-full bg-negative" />
            Expense
          </span>
          <span className="font-semibold tabular-nums text-base-content">
            {format(month.expense)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-6 border-t border-base-content/10 pt-1.5">
          <span className="text-base-content/65">Net</span>
          <span
            className={`font-semibold tabular-nums ${
              month.net < 0 ? "text-negative" : "text-positive"
            }`}
          >
            {format(month.net)}
          </span>
        </div>
      </div>
    </div>
  );
}

export default function CashFlowChart({
  data,
  view,
  onViewChange,
}: {
  data: CashFlowMonth[];
  view: CashFlowView;
  onViewChange: (view: CashFlowView) => void;
}) {
  const format = useCurrencyFormatter();
  const formatWhole = useCurrencyWholeFormatter();

  const totals = useMemo(
    () =>
      data.reduce(
        (sum, month) => ({
          income: sum.income + month.income,
          expense: sum.expense + month.expense,
          net: sum.net + month.net,
        }),
        { income: 0, expense: 0, net: 0 }
      ),
    [data]
  );

  const hasActivity = data.some(
    (month) => month.income !== 0 || month.expense !== 0
  );

  if (data.length === 0 || !hasActivity) {
    return (
      <div className="card w-full bg-base-100 shadow">
        <div className="card-body items-center text-center">
          <h2 className={styles.title}>Cash Flow</h2>
          <p className="text-sm text-ink-mute">
            No transactions yet — your cash flow chart will appear here.
          </p>
        </div>
      </div>
    );
  }

  const range = formatRange(data);
  const split = positiveAxis(
    Math.max(...data.map((month) => Math.max(month.income, month.expense)), 0)
  );
  const net = signedAxis(data.map((month) => month.net));
  const netData = data.map((month) => ({
    ...month,
    surplus: month.net > 0 ? month.net : 0,
    deficit: month.net < 0 ? month.net : 0,
  }));

  const incomeMonths = data.filter((month) => month.income > 0);
  const averageIncome =
    incomeMonths.length > 0
      ? incomeMonths.reduce((sum, month) => sum + month.income, 0) /
        incomeMonths.length
      : 0;

  const peakExpenseIndex = data.reduce(
    (best, month, index) => (month.expense > data[best].expense ? index : best),
    0
  );
  const peakExpense = data[peakExpenseIndex];
  const previousExpense =
    peakExpenseIndex > 0 ? data[peakExpenseIndex - 1] : null;
  const emptyMonths = data.filter(
    (month) => month.income === 0 && month.expense === 0
  );

  const positiveMonths = data.filter((month) => month.net > 0);
  const positiveTotal = positiveMonths.reduce(
    (sum, month) => sum + month.net,
    0
  );
  const worstMonth = data.reduce(
    (worst, month) => (month.net < worst.net ? month : worst),
    data[0]
  );
  const positiveIndices = data
    .map((month, index) => (month.net > 0 ? index : -1))
    .filter((index) => index >= 0);
  const consecutivePositive =
    positiveIndices.length > 1 &&
    positiveIndices.every(
      (index, position) =>
        position === 0 || index === positiveIndices[position - 1] + 1
    );
  const positiveLabel =
    positiveMonths.length === 1
      ? monthShort(positiveMonths[0].month)
      : consecutivePositive
        ? `${monthShort(positiveMonths[0].month)}–${monthShort(
            positiveMonths[positiveMonths.length - 1].month
          )}`
        : `${positiveMonths.length} months`;
  const averageNet = totals.net / data.length;
  const netTone =
    worstMonth.net < 0
      ? ("negative" as const)
      : totals.net > 0
        ? ("positive" as const)
        : ("neutral" as const);

  const expenseLabel = (props: BarLabelProps) => {
    const value = Number(props.value ?? 0);
    if (!Number.isFinite(value) || value <= 0) return <g />;
    const x = Number(props.x ?? 0);
    const y = Number(props.y ?? 0);
    const width = Number(props.width ?? 0);
    return (
      <text
        x={x + width / 2}
        y={y - 7}
        textAnchor="middle"
        fill="var(--bi-ink-soft)"
        fontSize={10}
      >
        {formatWhole(value)}
      </text>
    );
  };

  const netLabel = (props: BarLabelProps) => {
    const value = Number(props.value ?? 0);
    if (!Number.isFinite(value) || value === 0) return <g />;
    const positive = value > 0;
    const x = Number(props.x ?? 0);
    const y = Number(props.y ?? 0);
    const width = Number(props.width ?? 0);
    const height = Number(props.height ?? 0);
    return (
      <text
        x={x + width / 2}
        y={positive ? y - 7 : y + height + 15}
        textAnchor="middle"
        fill={positive ? "var(--bi-positive)" : "var(--bi-negative)"}
        fontSize={10}
        fontWeight={600}
      >
        {signedWhole(value, formatWhole)}
      </text>
    );
  };

  const legendItems =
    view === "split"
      ? [
          { label: "Income", color: "var(--bi-positive)" },
          { label: "Expense", color: "var(--bi-negative)" },
        ]
      : [
          { label: "Surplus", color: "var(--bi-positive)" },
          { label: "Deficit", color: "var(--bi-negative)" },
        ];

  return (
    <div className="card w-full bg-base-100 shadow">
      <div className="card-body">
        <ChartHeader
          title="Cash Flow"
          subtitle={
            view === "split"
              ? `${range} · income and expenses`
              : `${range} · monthly net`
          }
          meta={
            <div className={styles.metaStack}>
              <SegmentedControl
                options={[
                  { value: "split", label: "Split" },
                  { value: "net", label: "Net" },
                ]}
                value={view}
                onChange={onViewChange}
                ariaLabel="Cash flow view"
              />
              <ChartLegend items={legendItems} />
            </div>
          }
        />

        {view === "split" ? (
          <div className={styles.split}>
            <aside className={styles.rail}>
              <div className={styles.railItem}>
                <span className={styles.railLabel}>
                  <span
                    className={styles.railSwatch}
                    style={{ backgroundColor: "var(--bi-positive)" }}
                    aria-hidden="true"
                  />
                  Income
                </span>
                <span className={styles.railValue}>
                  {formatWhole(totals.income)}
                </span>
              </div>
              <div className={styles.railItem}>
                <span className={styles.railLabel}>
                  <span
                    className={styles.railSwatch}
                    style={{ backgroundColor: "var(--bi-negative)" }}
                    aria-hidden="true"
                  />
                  Expenses
                </span>
                <span className={styles.railValue}>
                  {formatWhole(totals.expense)}
                </span>
              </div>
              <div className={styles.railNet}>
                <span className={styles.railLabel}>Net</span>
                <span
                  className={`${styles.railValue} ${
                    totals.net < 0 ? styles.negative : styles.positive
                  }`}
                >
                  {signedWhole(totals.net, formatWhole)}
                </span>
                <span className={styles.railSub}>
                  {totals.income > 0
                    ? `${signedPercent(totals.net / totals.income)} of income`
                    : "No income in this period"}
                </span>
              </div>
            </aside>

            <div className={styles.chart} aria-hidden="true">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data}
                  margin={{ top: 26, right: 12, left: 0, bottom: 0 }}
                  barGap={4}
                  barCategoryGap="24%"
                >
                  <CartesianGrid
                    vertical={false}
                    stroke="var(--bi-rule)"
                    strokeOpacity={0.7}
                  />
                  <XAxis
                    dataKey="month"
                    tickFormatter={monthShort}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 11, fill: "var(--bi-ink-soft)" }}
                    tickMargin={8}
                    interval={0}
                  />
                  <YAxis
                    width={58}
                    domain={[split.min, split.max]}
                    ticks={split.ticks}
                    tickFormatter={(value: number) => formatWhole(value)}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 10.5, fill: "var(--bi-ink-mute)" }}
                  />
                  {emptyMonths.map((month) => (
                    <ReferenceDot
                      key={month.month}
                      x={month.month}
                      y={0}
                      r={2.5}
                      fill="var(--bi-surface)"
                      stroke="var(--bi-ink-mute)"
                      strokeOpacity={0.45}
                    />
                  ))}
                  {averageIncome > 0 ? (
                    <ReferenceLine
                      y={averageIncome}
                      stroke="var(--bi-positive)"
                      strokeDasharray="4 5"
                      strokeOpacity={0.55}
                      label={{
                        value: `Avg. income ${formatWhole(averageIncome)}`,
                        position: "insideTopRight",
                        fill: "var(--bi-positive)",
                        fontSize: 10,
                        fontWeight: 600,
                      }}
                    />
                  ) : null}
                  <Tooltip
                    cursor={{ fill: "var(--bi-signal-soft)" }}
                    content={<CashFlowTooltip format={format} />}
                  />
                  <Bar
                    dataKey="income"
                    name="Income"
                    fill="var(--bi-positive)"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={28}
                    isAnimationActive={false}
                  />
                  <Bar
                    dataKey="expense"
                    name="Expense"
                    fill="var(--bi-negative)"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={28}
                    isAnimationActive={false}
                  >
                    {data.map((month, index) => (
                      <Cell
                        key={month.month}
                        fill="var(--bi-negative)"
                        fillOpacity={index === peakExpenseIndex ? 1 : 0.82}
                      />
                    ))}
                    <LabelList dataKey="expense" content={expenseLabel} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        ) : (
          <div className={styles.chart} aria-hidden="true">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={netData}
                margin={{ top: 28, right: 12, left: 0, bottom: 0 }}
                barCategoryGap="24%"
              >
                <CartesianGrid
                  vertical={false}
                  stroke="var(--bi-rule)"
                  strokeOpacity={0.7}
                />
                <XAxis
                  dataKey="month"
                  tickFormatter={monthShort}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: "var(--bi-ink-soft)" }}
                  tickMargin={8}
                  interval={0}
                />
                <YAxis
                  width={64}
                  domain={[net.min, net.max]}
                  ticks={net.ticks}
                  tickFormatter={(value: number) => formatWhole(value)}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 10.5, fill: "var(--bi-ink-mute)" }}
                />
                {data
                  .filter((month) => month.net === 0)
                  .map((month) => (
                    <ReferenceDot
                      key={month.month}
                      x={month.month}
                      y={0}
                      r={2.5}
                      fill="var(--bi-surface)"
                      stroke="var(--bi-ink-mute)"
                      strokeOpacity={0.45}
                    />
                  ))}
                <ReferenceLine
                  y={0}
                  stroke="var(--bi-rule-strong)"
                  strokeOpacity={0.55}
                />
                <Tooltip
                  cursor={{ fill: "var(--bi-signal-soft)" }}
                  content={<CashFlowTooltip format={format} />}
                />
                <Bar
                  dataKey="surplus"
                  name="Surplus"
                  stackId="net"
                  fill="var(--bi-positive)"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={54}
                  isAnimationActive={false}
                >
                  <LabelList dataKey="surplus" content={netLabel} />
                </Bar>
                <Bar
                  dataKey="deficit"
                  name="Deficit"
                  stackId="net"
                  fill="var(--bi-negative)"
                  radius={[0, 0, 4, 4]}
                  maxBarSize={54}
                  isAnimationActive={false}
                >
                  <LabelList dataKey="deficit" content={netLabel} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        <ChartFooter
          tone={view === "split" ? "negative" : netTone}
          note={
            view === "split" ? (
              peakExpense && peakExpense.expense > 0 ? (
                previousExpense &&
                peakExpense.expense - previousExpense.expense >
                  Math.max(previousExpense.expense * 0.05, 25) ? (
                  <>
                    {monthShort(peakExpense.month)} spent{" "}
                    <strong>
                      {formatWhole(peakExpense.expense - previousExpense.expense)}
                    </strong>{" "}
                    more than {monthShort(previousExpense.month)}.
                  </>
                ) : (
                  <>
                    {monthShort(peakExpense.month)} was the highest-spend month
                    at <strong>{formatWhole(peakExpense.expense)}</strong>.
                  </>
                )
              ) : (
                "No expenses recorded in this period."
              )
            ) : worstMonth.net < 0 ? (
              <>
                {positiveTotal > 0 ? (
                  <>
                    {positiveLabel} ran a{" "}
                    <strong>{formatWhole(positiveTotal)}</strong> surplus.{" "}
                  </>
                ) : null}
                {monthShort(worstMonth.month)} ran{" "}
                <strong>{formatWhole(Math.abs(worstMonth.net))}</strong> short.
              </>
            ) : (
              "Every active month added to the balance."
            )
          }
          meta={
            view === "split"
              ? `Average net ${signedWhole(averageNet, formatWhole)} / month`
              : `${data.length}-month net ${signedWhole(totals.net, formatWhole)}`
          }
        />

        <table className="sr-only">
          <caption>Cash flow by month</caption>
          <thead>
            <tr>
              <th scope="col">Month</th>
              <th scope="col">Income</th>
              <th scope="col">Expense</th>
              <th scope="col">Net</th>
            </tr>
          </thead>
          <tbody>
            {data.map((month) => (
              <tr key={month.month}>
                <th scope="row">{month.month}</th>
                <td>{format(month.income)}</td>
                <td>{format(month.expense)}</td>
                <td>{format(month.net)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
