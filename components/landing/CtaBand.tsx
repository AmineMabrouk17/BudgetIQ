import Link from "next/link";
import ArrowUpRightIcon from "@/components/landing/ArrowUpRightIcon";
import Reveal from "@/components/landing/Reveal";
import styles from "./CtaFooter.module.css";

interface StarProps {
  className: string;
  id: string;
}

function Star({ className, id }: StarProps) {
  return (
    <span aria-hidden="true" className={`${styles.star} ${className}`}>
      <svg viewBox="0 0 48 48" fill="none" focusable="false">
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

export default function CtaBand() {
  return (
    <section id="cta" className={`${styles.section} scroll-mt-20`}>
      <div className="mx-auto max-w-[1400px] px-3 sm:px-4">
        <Reveal variant="up">
          <div className={styles.stage}>
            <Star className={styles.starA} id="cta-star-a" />
            <Star className={styles.starB} id="cta-star-b" />
            <Star className={styles.starC} id="cta-star-c" />

            <div className={styles.inner}>
              <h2 className={styles.heading}>
                Start tracking your money in minutes.
              </h2>
              <p className={styles.sub}>
                Sign in with Google and let the AI assistant take care of the
                data entry.
              </p>

              <div className={styles.ctaRow}>
                <Link href="/login" className={`${styles.cta} group`}>
                  Get started
                  <ArrowUpRightIcon className="h-4 w-4" />
                </Link>
              </div>

              <p className={styles.trust}>
                Free forever · No credit card · Open source
              </p>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
