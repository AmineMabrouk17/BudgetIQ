import Link from "next/link";
import BrandMark from "@/components/landing/BrandMark";
import styles from "./auth-layout.module.css";

export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className={styles.page}>
      <div className={styles.stage}>
        <span aria-hidden="true" className={styles.bloomA} />
        <span aria-hidden="true" className={styles.bloomB} />
        <Star className={styles.starA} />
        <Star className={styles.starB} />

        <header className={styles.top}>
          <Link href="/" className={styles.brand} aria-label="BudgetIQ home">
            <BrandMark theme="light" />
          </Link>
          <Link href="/" className={styles.back}>
            Back to site
          </Link>
        </header>

        <main className={styles.main}>{children}</main>

        <p className={styles.foot}>Free forever · Open source under MIT</p>
      </div>
    </div>
  );
}

function Star({ className }: { className: string }) {
  return (
    <span aria-hidden="true" className={`${styles.star} ${className}`}>
      <svg viewBox="0 0 48 48" fill="none">
        <defs>
          <linearGradient
            id={`auth-star-${className}`}
            x1="6"
            y1="4"
            x2="42"
            y2="44"
          >
            <stop stopColor="#bfe4ff" />
            <stop offset=".55" stopColor="#9fd8c6" />
            <stop offset="1" stopColor="#b9a9f2" />
          </linearGradient>
        </defs>
        <path
          d="M24 2c2.4 11.4 8.6 17.6 20 20-11.4 2.4-17.6 8.6-20 20-2.4-11.4-8.6-17.6-20-20C15.4 19.6 21.6 13.4 24 2Z"
          fill={`url(#auth-star-${className})`}
        />
      </svg>
    </span>
  );
}
