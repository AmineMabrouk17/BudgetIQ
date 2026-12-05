import type { ReactNode } from "react";
import styles from "./analytics.module.css";

export type ChartTone = "positive" | "negative" | "neutral";

export default function ChartFooter({
  note,
  meta,
  tone = "neutral",
}: {
  note: ReactNode;
  meta?: ReactNode;
  tone?: ChartTone;
}) {
  const dot =
    tone === "positive"
      ? styles.dotPositive
      : tone === "negative"
        ? styles.dotNegative
        : styles.dotNeutral;

  return (
    <footer className={styles.foot}>
      <span className={styles.footNote}>
        <span className={`${styles.footDot} ${dot}`} aria-hidden="true" />
        {note}
      </span>
      {meta ? <span className={styles.footMeta}>{meta}</span> : null}
    </footer>
  );
}
