import BrandMark from "@/components/landing/BrandMark";
import styles from "./CtaFooter.module.css";

const productLinks = [
  { href: "#features", label: "Features" },
  { href: "#how-it-works", label: "How it works" },
  { href: "#proof", label: "Why BudgetIQ" },
  { href: "#faq", label: "FAQ" },
];

const repositoryUrl = "https://github.com/AmineMabrouk17/BudgetIQ";

export default function LandingFooter() {
  return (
    <footer className={styles.footer}>
      <div className="mx-auto max-w-[1400px] px-3 sm:px-4">
        <div className={styles.footerCard}>
          <div className={styles.footerGrid}>
            <div className={styles.footerBrand}>
              <div className={styles.footerMark}>
                <BrandMark theme="light" />
              </div>
              <p className={styles.footerNote}>
                BudgetIQ · Open source under MIT
              </p>
            </div>

            <nav aria-label="Footer" className={styles.footerNav}>
              <p className={styles.footerNavLabel}>Product</p>
              <ul className={styles.footerLinks}>
                {productLinks.map(({ href, label }) => (
                  <li key={href}>
                    <a href={href} className={styles.footerLink}>
                      {label}
                    </a>
                  </li>
                ))}
                <li>
                  <a
                    href={repositoryUrl}
                    className={`${styles.footerLink} ${styles.footerGithub}`}
                  >
                    GitHub
                  </a>
                </li>
              </ul>
            </nav>
          </div>
        </div>
      </div>
    </footer>
  );
}
