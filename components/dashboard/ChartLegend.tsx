import styles from "./analytics.module.css";

export default function ChartLegend({
  items,
}: {
  items: { label: string; color: string }[];
}) {
  return (
    <div className={styles.legend}>
      {items.map((item) => (
        <span key={item.label} className={styles.legendItem}>
          <span
            className={styles.legendSwatch}
            style={{ backgroundColor: item.color }}
            aria-hidden="true"
          />
          {item.label}
        </span>
      ))}
    </div>
  );
}
