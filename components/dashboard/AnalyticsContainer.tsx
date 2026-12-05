"use client";

import { useEffect, useMemo, useState } from "react";

import type { Transaction } from "@/types/transaction";
import { getCashFlow, getTrajectory } from "@/lib/analytics";
import { groupExpensesByCategory } from "@/lib/summary";
import CashFlowChart, {
  type CashFlowView,
} from "@/components/dashboard/CashFlowChart";
import CategoryBreakdown, {
  type CategoryView,
} from "@/components/dashboard/CategoryBreakdown";
import SpendingTrajectoryChart from "@/components/dashboard/SpendingTrajectoryChart";
import styles from "@/components/dashboard/analytics.module.css";

type TabKey = "cashflow" | "trajectory" | "categories";

const TABS: { key: TabKey; label: string }[] = [
  { key: "cashflow", label: "Cash Flow" },
  { key: "trajectory", label: "Spending Trajectory" },
  { key: "categories", label: "Category Breakdown" },
];

const STORAGE_KEY = "analytics-tab";

function getStoredTab(): TabKey {
  if (typeof window === "undefined") return "cashflow";
  const stored = sessionStorage.getItem(STORAGE_KEY);
  if (stored && TABS.some((t) => t.key === stored)) return stored as TabKey;
  return "cashflow";
}

export default function AnalyticsContainer({
  transactions,
}: {
  transactions: Transaction[];
}) {
  const [activeTab, setActiveTab] = useState<TabKey>(getStoredTab);
  const [cashFlowView, setCashFlowView] = useState<CashFlowView>("split");
  const [categoryView, setCategoryView] = useState<CategoryView>("donut");

  useEffect(() => {
    sessionStorage.setItem(STORAGE_KEY, activeTab);
  }, [activeTab]);

  const cashFlowData = useMemo(() => getCashFlow(transactions), [transactions]);
  const trajectoryData = useMemo(
    () => getTrajectory(transactions),
    [transactions]
  );
  const categories = useMemo(
    () => groupExpensesByCategory(transactions),
    [transactions]
  );

  return (
    <div id="analytics" className="flex w-full flex-col gap-4">
      <div className="flex justify-center">
        <div className={styles.mainTabs} role="group" aria-label="Analytics view">
          {TABS.map((tab) => (
            <button
              key={tab.key}
              className={
                activeTab === tab.key ? styles.mainTabActive : styles.mainTab
              }
              onClick={() => setActiveTab(tab.key)}
              aria-pressed={activeTab === tab.key}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === "cashflow" && (
        <CashFlowChart
          data={cashFlowData}
          view={cashFlowView}
          onViewChange={setCashFlowView}
        />
      )}

      {activeTab === "trajectory" && (
        <SpendingTrajectoryChart data={trajectoryData} />
      )}

      {activeTab === "categories" && (
        <CategoryBreakdown
          categories={categories}
          view={categoryView}
          onViewChange={setCategoryView}
        />
      )}
    </div>
  );
}
