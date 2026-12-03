import Link from "next/link";
import {
  Check,
  EyeOff,
  Infinity,
  Server,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import ArrowUpRightIcon from "@/components/landing/ArrowUpRightIcon";
import HeroMockup from "@/components/landing/HeroMockup";

const HEADLINE = [
  { text: "The AI finance app", delay: "60ms" },
  { text: "that keeps your", delay: "130ms" },
  { text: "money in view", delay: "200ms" },
];

const GITHUB_URL = "https://github.com/AmineMabrouk17/BudgetIQ";

function GithubIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.269 2.75 1.026A9.564 9.564 0 0 1 12 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.523 2 12 2Z"
      />
    </svg>
  );
}

function TrophyIcon() {
  return (
    <svg
      aria-hidden="true"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      className="shrink-0"
    >
      <path d="M7 4h10v4a5 5 0 0 1-10 0V4Z" fill="#e9b83f" />
      <path
        d="M7 5H4v2a4 4 0 0 0 4 4M17 5h3v2a4 4 0 0 1-4 4"
        stroke="#c9962a"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M12 13v4"
        stroke="#c9962a"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path d="M8.5 20h7l-.8-3h-5.4l-.8 3Z" fill="#e9b83f" />
    </svg>
  );
}

const badges = [
  {
    label: "Open source",
    icon: <GithubIcon className="h-4 w-4" />,
  },
  {
    label: "RLS private",
    icon: <ShieldCheck size={16} strokeWidth={1.7} aria-hidden="true" />,
  },
  {
    label: "Gemini AI",
    icon: <Sparkles size={16} strokeWidth={1.8} aria-hidden="true" />,
  },
  {
    label: "Free forever",
    icon: <Infinity size={18} strokeWidth={1.7} aria-hidden="true" />,
  },
  {
    label: "No ads",
    icon: <EyeOff size={16} strokeWidth={1.7} aria-hidden="true" />,
  },
  {
    label: "Self-hosted",
    icon: <Server size={16} strokeWidth={1.7} aria-hidden="true" />,
  },
];

/**
 * The landing hero: a pastel stage, one condensed statement, and the product
 * as a physical object. The proof row replaces the usual award badges with
 * claims BudgetIQ can actually back.
 */
export default function LandingHero() {
  return (
    <section
      aria-labelledby="hero-title"
      className="px-3 pb-3 pt-3 sm:px-4 sm:pb-4 sm:pt-4"
    >
      <div className="lh-stage mx-auto max-w-[1400px]">
        <div className="lh-noise" />
        <div className="lh-grid">
          <div className="lh-copy">
            <h1 id="hero-title" className="lh-headline">
              {HEADLINE.map(({ text, delay }) => (
                <span key={text} className="lh-line">
                  <span style={{ animationDelay: delay }}>{text} </span>
                </span>
              ))}
            </h1>

            <p className="lh-sub">
              Income, expenses and assets in one calm place. Say what you
              spent, and your <em>AI assistant</em> logs it after one tap.
            </p>

            <div className="lh-cta-row">
              <Link href="/login" className="lh-cta group">
                Get started
                <ArrowUpRightIcon className="h-[17px] w-[17px]" />
              </Link>
              <a
                href={GITHUB_URL}
                className="lh-ghost hidden sm:inline-flex"
                aria-label="View BudgetIQ on GitHub"
              >
                <GithubIcon className="h-[15px] w-[15px]" />
                View on GitHub
              </a>
            </div>

            <p className="lh-note">
              <Check
                size={14}
                strokeWidth={2.4}
                className="text-positive"
                aria-hidden="true"
              />
              <span>
                <strong>Free forever</strong> · no credit card
              </span>
            </p>
          </div>

          <HeroMockup />

          <div className="lh-proof">
            <p className="lh-proof-label">
              <TrophyIcon />
              The open-source app for your finances
            </p>
            <ul className="lh-badges" aria-label="What BudgetIQ gives you">
              {badges.map(({ label, icon }) => (
                <li key={label} className="lh-badge">
                  {icon}
                  <span>{label}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
