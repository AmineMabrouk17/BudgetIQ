import type { ReactNode } from "react";

import styles from "./analytics.module.css";

export type LedgerItem = {
  name: string;
  amount: number;
  color: string;
  note?: ReactNode;
};

export function formatShare(share: number): string {
  const percent = share * 100;
  if (percent > 0 && percent < 0.1) return "<0.1%";
  return percent < 1 ? `${percent.toFixed(1)}%` : `${Math.round(percent)}%`;
}

function LedgerRow({
  item,
  total,
  formatAmount,
}: {
  item: LedgerItem;
  total: number;
  formatAmount: (amount: number) => string;
}) {
  const share = total > 0 ? item.amount / total : 0;

  return (
    <li className={styles.ledgerRow}>
      <span
        className={styles.ledgerSwatch}
        style={{ backgroundColor: item.color }}
        aria-hidden="true"
      />
      <span className={styles.ledgerName}>
        {item.name}
        {item.note ? <em className={styles.ledgerNote}>{item.note}</em> : null}
      </span>
      <span className={styles.ledgerTrack} aria-hidden="true">
        <span
          className={styles.ledgerFill}
          style={{
            display: "block",
            width: `${Math.min(100, Math.max(0, share * 100))}%`,
            backgroundColor: item.color,
          }}
        />
      </span>
      <span className={styles.ledgerAmount}>{formatAmount(item.amount)}</span>
      <span className={styles.ledgerShare}>{formatShare(share)}</span>
    </li>
  );
}

export default function CategoryLedger({
  items,
  total,
  formatAmount,
  ariaLabel,
  twoColumn = false,
}: {
  items: LedgerItem[];
  total: number;
  formatAmount: (amount: number) => string;
  ariaLabel: string;
  twoColumn?: boolean;
}) {
  if (!twoColumn) {
    return (
      <ul className={styles.ledgerList} aria-label={ariaLabel}>
        {items.map((item, index) => (
          <LedgerRow
            key={`${item.name}-${index}`}
            item={item}
            total={total}
            formatAmount={formatAmount}
          />
        ))}
      </ul>
    );
  }

  const midpoint = Math.ceil(items.length / 2);
  const columns = [items.slice(0, midpoint), items.slice(midpoint)];

  return (
    <div className={styles.rankedGrid}>
      {columns.map((column, columnIndex) =>
        column.length > 0 ? (
          <ul
            key={columnIndex}
            className={styles.rankedColumn}
            aria-label={`${ariaLabel} (${columnIndex + 1} of 2)`}
          >
            {column.map((item, index) => (
              <LedgerRow
                key={`${item.name}-${columnIndex}-${index}`}
                item={item}
                total={total}
                formatAmount={formatAmount}
              />
            ))}
          </ul>
        ) : null
      )}
    </div>
  );
}
