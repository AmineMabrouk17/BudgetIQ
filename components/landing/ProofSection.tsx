"use client";

import { useState } from "react";
import { Check, MessageSquare } from "lucide-react";
import ArrowUpRightIcon from "@/components/landing/ArrowUpRightIcon";
import Reveal from "@/components/landing/Reveal";
import styles from "./ProofSection.module.css";

const GITHUB_URL = "https://github.com/AmineMabrouk17/BudgetIQ";

interface Highlight {
  title: string;
  description: string;
  tint: string;
  ink: string;
}

const highlights: Highlight[] = [
  {
    title: "One confirmation",
    description:
      "Say it, confirm once, done. No forms, no spreadsheet, no manual entry.",
    tint: "#e4ecf9",
    ink: "#2f4f8f",
  },
  {
    title: "Phone and desktop",
    description:
      "The same flow one-handed on a phone or on a wide screen. Nothing to install.",
    tint: "#e3f1e8",
    ink: "#1d6b4a",
  },
  {
    title: "Open source",
    description:
      "MIT licensed. Read it, fork it, or self-host on your own Supabase project.",
    tint: "#ece7fa",
    ink: "#5b3f9e",
  },
];

function Star({ className, id }: { className: string; id: string }) {
  return (
    <span aria-hidden="true" className={className}>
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

/**
 * The "Why BudgetIQ" argument, played out instead of asserted: the visitor
 * types a real phrase, the assistant answers, and one confirmation logs it.
 * The three claims underneath are the product's actual behaviour, not quotes.
 */
export default function ProofSection() {
  const [logged, setLogged] = useState(false);

  return (
    <section
      id="proof"
      aria-labelledby="proof-title"
      className={styles.section}
    >
      <div className={styles.wrap}>
        <div className={styles.stage}>
          <Star className={styles.starA} id="proof-star-a" />
          <Star className={styles.starB} id="proof-star-b" />

          <div className={styles.layout}>
            <Reveal variant="up" className={styles.copy}>
              <p className={styles.eyebrow}>
                <span aria-hidden="true" className={styles.eyebrowRule} />
                Why BudgetIQ
              </p>
              <h2 id="proof-title" className={styles.title}>
                Log a transaction the way you say it.
              </h2>
              <p className={styles.lede}>
                Type “I spent $45 on groceries today” and BudgetIQ records it
                after one confirmation. No forms, no spreadsheets.
              </p>

              <p className={styles.note}>
                No testimonials yet. This page would rather show the product
                than quotes we cannot verify.
              </p>

              <a href={GITHUB_URL} className={`${styles.source} group`}>
                Read the source
                <ArrowUpRightIcon className="h-4 w-4" />
              </a>
            </Reveal>

            <Reveal variant="up" delay={90} className={styles.demoCol}>
              <article
                className={styles.demo}
                aria-labelledby="proof-demo-title"
              >
                <div className={styles.demoHeader}>
                  <span aria-hidden="true" className={styles.assistantMark}>
                    <MessageSquare size={17} strokeWidth={1.9} />
                  </span>
                  <h3 id="proof-demo-title" className={styles.demoTitle}>
                    AI assistant
                  </h3>
                  <span className={styles.status}>
                    <span aria-hidden="true" className={styles.statusDot} />
                    live
                  </span>
                </div>

                <div className={styles.thread}>
                  <p className={styles.userBubble}>
                    I spent $45 on groceries today
                  </p>

                  <div className={styles.assistantTurn}>
                    <p className={styles.reply}>
                      Got it — $45 expense, Groceries. Log it?
                    </p>

                    <div className={styles.txCard}>
                      <div className={styles.txTop}>
                        <span className={styles.txLabel}>
                          Expense · Groceries
                        </span>
                        <span className={styles.txAmount}>$45.00</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setLogged(true)}
                        disabled={logged}
                        className={`${styles.logButton} ${
                          logged ? styles.logButtonLogged : ""
                        }`}
                      >
                        {logged ? (
                          <>
                            <Check size={15} strokeWidth={2.6} aria-hidden="true" />
                            Logged
                          </>
                        ) : (
                          "Log transaction"
                        )}
                      </button>
                    </div>
                  </div>

                  <div
                    className={styles.confirmation}
                    aria-live="polite"
                    aria-atomic="true"
                  >
                    {logged ? (
                      <p className={styles.confirmationText}>
                        <span
                          aria-hidden="true"
                          className={styles.checkMark}
                        >
                          <Check size={12} strokeWidth={3} />
                        </span>
                        Logged. Monthly spending: $1,240.00
                      </p>
                    ) : null}
                  </div>
                </div>
              </article>
            </Reveal>
          </div>

          <ul className={styles.proofs} aria-label="Why BudgetIQ">
            {highlights.map(({ title, description, tint, ink }, index) => (
              <li key={title} className={styles.proof}>
                <Reveal variant="up" delay={140 + index * 80}>
                  <article className={styles.proofCard}>
                    <span
                      aria-hidden="true"
                      className={styles.proofNum}
                      style={{ background: tint, color: ink }}
                    >
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <h3 className={styles.proofTitle}>{title}</h3>
                    <p className={styles.proofBody}>{description}</p>
                  </article>
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
