"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import Reveal from "@/components/landing/Reveal";
import styles from "@/components/landing/FaqSection.module.css";

interface FaqData {
  question: string;
  answer: string;
  pills: string[];
  tint: string;
  ink: string;
}

const faqs: FaqData[] = [
  {
    question: "Is BudgetIQ really free?",
    answer:
      "Yes. It is free forever, with no ads. The whole app is open source under MIT, so you can even self-host it if you like.",
    pills: ["Self-hostable"],
    tint: "#e3f1e8",
    ink: "#1d6b4a",
  },
  {
    question: "Is my financial data private?",
    answer:
      "Yes. Every record is protected by row-level security, so you only ever see your own data. Nothing is shared or sold.",
    pills: ["Never shared or sold"],
    tint: "#e4ecf9",
    ink: "#2f4f8f",
  },
  {
    question: "What does the AI assistant do with my data?",
    answer:
      "It acts only on what you tell it. It logs the transactions you describe and never trains on your data.",
    pills: ["Acts only on what you tell it"],
    tint: "#ece7fa",
    ink: "#5b3f9e",
  },
  {
    question: "Is there a budget feature?",
    answer:
      "No. BudgetIQ tracks Income, Expense, and Asset. It has no budgets, limits, or alerts, and that is deliberate.",
    pills: ["Income · Expense · Asset"],
    tint: "#f8eee4",
    ink: "#7a4a1e",
  },
  {
    question: "Which devices does BudgetIQ support?",
    answer:
      "BudgetIQ is a responsive web app that works on desktop, tablet, and phone. No install needed.",
    pills: ["No install"],
    tint: "#e4eef8",
    ink: "#1f4f7a",
  },
  {
    question: "How is BudgetIQ different from other finance apps?",
    answer:
      "AI-assisted logging from plain language, real-time net balance and asset tracking, comparisons that follow your payday, and a fully open-source codebase. All free, with no ads.",
    pills: ["Plain-language logging", "Payday comparisons"],
    tint: "#e9efe6",
    ink: "#2f5330",
  },
];

const quickFacts = [
  { label: "MIT licensed", tint: "#e3f1e8", ink: "#1d6b4a" },
  { label: "Row-level security", tint: "#e4ecf9", ink: "#2f4f8f" },
  { label: "No training on your data", tint: "#ece7fa", ink: "#5b3f9e" },
  { label: "No budgets, by design", tint: "#f8eee4", ink: "#7a4a1e" },
  { label: "Responsive web app", tint: "#e4eef8", ink: "#1f4f7a" },
  { label: "Open source", tint: "#e9efe6", ink: "#2f5330" },
];

function Star({ id, className }: { id: string; className: string }) {
  return (
    <span aria-hidden="true" className={`${styles.star} ${className}`}>
      <svg viewBox="0 0 48 48" fill="none">
        <defs>
          <linearGradient id={id} x1="6" y1="4" x2="42" y2="44">
            <stop stopColor="#bfe4ff" />
            <stop offset=".55" stopColor="#9fd8c6" />
            <stop offset="1" stopColor="#b9a9f2" />
          </linearGradient>
        </defs>
        <path
          d="M24 2c2.4 11.4 8.6 17.6 20 20-11.4 2.4-17.6 8.6-20 20-2.4-11.4-8.6-17.6-20-20C15.4 19.6 21.6 13.4 24 2Z"
          fill={`url(#${id})`}
        />
      </svg>
    </span>
  );
}

export default function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="faq" className={styles.section}>
      <div className={styles.frame}>
        <Reveal variant="up">
          <header className={styles.head}>
            <p className={styles.eyebrow}>
              <span aria-hidden="true" className={styles.eyebrowRule} />
              FAQ
            </p>
            <h2 className={styles.title}>Questions, answered</h2>
            <p className={styles.lede}>
              Everything you might wonder before signing up, answered plainly.
            </p>
          </header>
        </Reveal>

        <Reveal variant="up" delay={90}>
          <div className={styles.stage}>
            <Star id="faq-star-a" className={styles.starA} />
            <Star id="faq-star-b" className={styles.starB} />
            <Star id="faq-star-c" className={styles.starC} />

            <div className={styles.layout}>
              <aside className={styles.aside} aria-label="The short version">
                <p className={styles.asideLabel}>The short version</p>
                <p className={styles.asideTitle}>
                  Free, private, and open source.
                </p>
                <ul className={styles.facts}>
                  {quickFacts.map(({ label, tint, ink }) => (
                    <li
                      key={label}
                      className={styles.fact}
                      style={{ background: tint, color: ink }}
                    >
                      <span aria-hidden="true" className={styles.factDot} />
                      {label}
                    </li>
                  ))}
                </ul>
              </aside>

              <ul className={styles.accordion}>
                {faqs.map((faq, index) => {
                  const open = openIndex === index;
                  const panelId = `faq-panel-${index}`;
                  const triggerId = `faq-trigger-${index}`;

                  return (
                    <li
                      key={faq.question}
                      className={`${styles.item} ${open ? styles.itemOpen : ""}`}
                    >
                      <h3 className={styles.question}>
                        <button
                          type="button"
                          id={triggerId}
                          aria-expanded={open}
                          aria-controls={panelId}
                          onClick={() => setOpenIndex(open ? null : index)}
                          className={styles.trigger}
                        >
                          <span
                            aria-hidden="true"
                            className={styles.index}
                            style={{
                              background: faq.tint,
                              color: faq.ink,
                            }}
                          >
                            {String(index + 1).padStart(2, "0")}
                          </span>
                          <span className={styles.triggerText}>
                            {faq.question}
                          </span>
                          <span aria-hidden="true" className={styles.iconWrap}>
                            <Plus className={styles.icon} strokeWidth={2} />
                          </span>
                        </button>
                      </h3>

                      <div
                        id={panelId}
                        role="region"
                        aria-labelledby={triggerId}
                        aria-hidden={!open}
                        className={`${styles.panel} ${
                          open ? styles.panelOpen : ""
                        }`}
                      >
                        <div className={styles.panelInner}>
                          <div className={styles.panelBody}>
                            <p className={styles.answer}>{faq.answer}</p>
                            <ul className={styles.pills}>
                              {faq.pills.map((pill) => (
                                <li
                                  key={pill}
                                  className={styles.pill}
                                  style={{
                                    background: faq.tint,
                                    color: faq.ink,
                                  }}
                                >
                                  {pill}
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
