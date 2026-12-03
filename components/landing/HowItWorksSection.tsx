import Reveal from "@/components/landing/Reveal";

interface StepData {
  number: string;
  title: string;
  description: string;
  tint: string;
  ink: string;
}

const steps: StepData[] = [
  {
    number: "01",
    title: "Create your account",
    description:
      "Sign in with Google in seconds. No credit card, no setup, no download.",
    tint: "#e3f1e8",
    ink: "#1d6b4a",
  },
  {
    number: "02",
    title: "Add transactions your way",
    description:
      'Type "I spent $15 on coffee" and the AI assistant logs it, or add income, expenses, and assets manually.',
    tint: "#e4ecf9",
    ink: "#2f4f8f",
  },
  {
    number: "03",
    title: "See the bigger picture",
    description:
      "Watch your net balance, monthly expenses, and total assets add up, with category charts along the way.",
    tint: "#ece7fa",
    ink: "#5b3f9e",
  },
];

function Star({ className }: { className: string }) {
  return (
    <span aria-hidden="true" className={`hiw-star ${className}`}>
      <svg viewBox="0 0 48 48" fill="none">
        <defs>
          <linearGradient id={`hiw-${className}`} x1="6" y1="4" x2="42" y2="44">
            <stop stopColor="#bfe4ff" />
            <stop offset=".55" stopColor="#9fd8c6" />
            <stop offset="1" stopColor="#b9a9f2" />
          </linearGradient>
        </defs>
        <path
          d="M24 2c2.4 11.4 8.6 17.6 20 20-11.4 2.4-17.6 8.6-20 20-2.4-11.4-8.6-17.6-20-20C15.4 19.6 21.6 13.4 24 2Z"
          fill={`url(#hiw-${className})`}
        />
      </svg>
    </span>
  );
}

export default function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="hiw-section scroll-mt-20 border-b border-rule bg-canvas py-4 sm:py-5"
    >
      <div className="mx-auto max-w-[1400px] px-3 sm:px-4">
        <div className="hiw-stage">
          <Star className="hiw-star-a" />
          <Star className="hiw-star-b" />
          <Star className="hiw-star-c" />

          <Reveal variant="up">
            <div className="hiw-head">
              <p className="hiw-eyebrow">
                <span aria-hidden="true" className="hiw-eyebrow-rule" />
                How it works
              </p>
              <h2 className="hiw-title">
                Tracking your money in three steps
              </h2>
              <p className="hiw-lede">
                From sign-up to your first logged transaction in under a
                minute.
              </p>
            </div>
          </Reveal>

          <ol className="hiw-steps list-none">
            {steps.map(({ number, title, description, tint, ink }, index) => (
              <li key={number} className="hiw-step">
                <Reveal variant="up" delay={90 + index * 90}>
                  <article className="hiw-card">
                    <span
                      className="hiw-num"
                      style={{ background: tint, color: ink }}
                    >
                      {number}
                    </span>
                    <h3 className="hiw-card-title">{title}</h3>
                    <p className="hiw-card-body">{description}</p>
                  </article>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
