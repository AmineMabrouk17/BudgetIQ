"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import {
  ChartPie,
  Gauge,
  LayoutDashboard,
  LogIn,
  MessageSquare,
  Receipt,
} from "lucide-react";
import ArrowUpRightIcon from "@/components/landing/ArrowUpRightIcon";
import FeatureVisual from "@/components/landing/FeatureVisuals";
import Reveal from "@/components/landing/Reveal";

interface FeatureData {
  id: string;
  tab: string;
  icon: LucideIcon;
  title: string;
  description: string;
  tags: string[];
  stage: string;
  tint: string;
  deep: string;
}

const features: FeatureData[] = [
  {
    id: "accounts",
    tab: "One place",
    icon: Receipt,
    title: "Track it all in one place",
    description:
      "Income, expenses, and assets in one view: salary, bills, subscriptions, cash, and investments.",
    tags: ["Income", "Bills & subscriptions", "Cash", "Investments"],
    stage: "#e6f2ec",
    tint: "#d3ebdf",
    deep: "#14563c",
  },
  {
    id: "assistant",
    tab: "Type to log",
    icon: MessageSquare,
    title: "Log transactions by typing",
    description:
      'Just say "I spent $15 on coffee" and the AI assistant records it for you. No forms, no spreadsheets.',
    tags: ["Plain language", "One tap", "No forms"],
    stage: "#ece9f9",
    tint: "#dfd8f5",
    deep: "#43318c",
  },
  {
    id: "realtime",
    tab: "Real time",
    icon: Gauge,
    title: "Know your numbers in real time",
    description:
      "Net balance, monthly expenses, and total assets update the moment you add a transaction.",
    tags: ["Net balance", "Monthly expenses", "Total assets"],
    stage: "#e4eef8",
    tint: "#d3e4f5",
    deep: "#1f4f7a",
  },
  {
    id: "categories",
    tab: "Categories",
    icon: ChartPie,
    title: "See where your money goes",
    description:
      "Interactive category breakdowns and charts turn your habits into something you can act on.",
    tags: ["Category breakdown", "Charts", "Habits"],
    stage: "#f8eee4",
    tint: "#f3e1cf",
    deep: "#7a4a1e",
  },
  {
    id: "paycycle",
    tab: "Payday",
    icon: LayoutDashboard,
    title: "Comparisons that follow your payday",
    description:
      "Income, spending and savings measured on the same day of each pay cycle — not against a calendar month that starts on the 1st.",
    tags: ["Pay cycle", "Like-for-like days", "Median of 3"],
    stage: "#f6f0da",
    tint: "#efe5c2",
    deep: "#6b5615",
  },
  {
    id: "source",
    tab: "Open source",
    icon: LogIn,
    title: "One-click sign-in, open source",
    description:
      "Sign in with Google in seconds. BudgetIQ is open source under MIT, so you can inspect every line.",
    tags: ["Google sign-in", "MIT licence", "Inspect every line"],
    stage: "#e9efe6",
    tint: "#dbe7d6",
    deep: "#2f5330",
  },
];

export default function FeaturesSection() {
  const [active, setActive] = useState(features[0].id);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const current = features.find((feature) => feature.id === active) ?? features[0];

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const index = features.findIndex((feature) => feature.id === active);
    let next = index;

    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      next = (index + 1) % features.length;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      next = (index - 1 + features.length) % features.length;
    } else if (event.key === "Home") {
      next = 0;
    } else if (event.key === "End") {
      next = features.length - 1;
    } else {
      return;
    }

    event.preventDefault();
    const feature = features[next];
    setActive(feature.id);
    tabRefs.current[feature.id]?.focus();
  }

  return (
    <section
      id="features"
      className="fx-section scroll-mt-20 border-b border-rule bg-canvas py-24 lg:py-28"
    >
      <div className="mx-auto max-w-6xl px-6 lg:px-10">
        <Reveal variant="up">
          <div className="fx-head">
            <p className="fx-eyebrow">
              <span aria-hidden="true" className="fx-eyebrow-rule" />
              Features
            </p>
            <h2 className="fx-title">
              Everything you need to take control of your money
            </h2>
            <p className="fx-lede">
              A complete money tracker with an AI assistant that handles the
              data entry. Free and open source.
            </p>
          </div>
        </Reveal>

        <Reveal variant="up" delay={90} className="mt-14">
          <div
            className="fx-shell"
            style={
              {
                "--fx-stage": current.stage,
                "--fx-tint": current.tint,
                "--fx-deep": current.deep,
              } as React.CSSProperties
            }
          >
          <div
            role="tablist"
            aria-label="BudgetIQ features"
            className="fx-tabs"
            onKeyDown={handleKeyDown}
          >
            {features.map((feature) => {
              const { id, tab, icon: Icon, stage, deep } = feature;
              const selected = id === active;
              return (
                <button
                  key={id}
                  ref={(node) => {
                    tabRefs.current[id] = node;
                  }}
                  role="tab"
                  id={`fx-tab-${id}`}
                  aria-selected={selected}
                  aria-controls={`fx-panel-${id}`}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setActive(id)}
                  className="fx-tab"
                  style={
                    selected
                      ? {
                          background: stage,
                          color: deep,
                        }
                      : undefined
                  }
                >
                  <Icon size={15} strokeWidth={1.9} aria-hidden="true" />
                  {tab}
                </button>
              );
            })}
          </div>

          <div className="fx-stage">
            <div
              key={current.id}
              role="tabpanel"
              id={`fx-panel-${current.id}`}
              aria-labelledby={`fx-tab-${current.id}`}
              className="fx-pane"
            >
              <div className="fx-copy">
                <span className="fx-icon">
                  <current.icon
                    size={22}
                    strokeWidth={1.7}
                    aria-hidden="true"
                  />
                </span>
                <h3 className="fx-panel-title">{current.title}</h3>
                <p className="fx-body">{current.description}</p>

                <div className="fx-actions">
                  <Link href="/login" className="fx-cta group">
                    Get started
                    <ArrowUpRightIcon className="h-4 w-4" />
                  </Link>
                  <a href="#how-it-works" className="fx-cta-ghost">
                    See how it works
                  </a>
                </div>

                <ul className="fx-tags" aria-label="In this feature">
                  {current.tags.map((tag) => (
                    <li key={tag} className="fx-tag">
                      {tag}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="fx-visual">
                <FeatureVisual id={current.id} />
              </div>
            </div>
          </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
