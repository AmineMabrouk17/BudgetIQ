import type { ReactNode } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  Check,
  Code2,
  LockKeyhole,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Wallet,
} from "lucide-react";

/**
 * The six product boards in the features section. They are illustrations, not
 * live data: every board carries a "Sample data" caption and is hidden from
 * assistive tech so the copy stays the only thing to read. Figures come from
 * the same sample ledger the ticker and hero use.
 */
function Board({
  label,
  children,
  className = "",
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`fv-board ${className}`} aria-hidden="true">
      <div className="fv-board-top">
        <span className="fv-board-label">{label}</span>
        <span className="fv-sample">Sample data</span>
      </div>
      {children}
    </div>
  );
}

function AccountRow({
  name,
  detail,
  amount,
  icon,
  tint,
}: {
  name: string;
  detail: string;
  amount: string;
  icon: ReactNode;
  tint: string;
}) {
  return (
    <div className="fv-account-row">
      <span className="fv-account-icon" style={{ background: tint }}>
        {icon}
      </span>
      <span className="min-w-0">
        <span className="fv-account-name">{name}</span>
        <span className="fv-account-detail">{detail}</span>
      </span>
      <span className="fv-account-amount">{amount}</span>
    </div>
  );
}

function AccountsVisual() {
  return (
    <Board label="All accounts">
      <div className="fv-balance">
        <span className="fv-kicker">Total assets</span>
        <span className="fv-balance-value">$86,200.00</span>
        <span className="fv-delta is-up">
          <TrendingUp size={12} strokeWidth={2.4} />
          +$3,650.00 this cycle
        </span>
      </div>
      <div className="fv-accounts">
        <AccountRow
          name="Everyday"
          detail="Cash · synced"
          amount="$2,410.55"
          tint="#efe4d3"
          icon={<Wallet size={15} strokeWidth={1.9} />}
        />
        <AccountRow
          name="Brokerage"
          detail="Investments"
          amount="$71,389.45"
          tint="#dcecdf"
          icon={<TrendingUp size={15} strokeWidth={1.9} />}
        />
        <AccountRow
          name="Savings"
          detail="Goal · trip"
          amount="$12,400.00"
          tint="#e3def7"
          icon={<ShieldCheck size={15} strokeWidth={1.9} />}
        />
      </div>
    </Board>
  );
}

function AssistantVisual() {
  return (
    <Board label="Assistant">
      <div className="fv-chat">
        <div className="fv-bubble is-user">
          <p>I spent $15 on coffee</p>
          <span className="fv-bubble-note">just now</span>
        </div>
        <div className="fv-bubble is-assistant">
          <span className="fv-assistant-mark">
            <Sparkles size={12} strokeWidth={2} />
          </span>
          <div>
            <p>Logged it — Coffee, Food &amp; drinks.</p>
            <div className="fv-logged-row">
              <span>Coffee</span>
              <span className="fv-money is-out">−$15.00</span>
            </div>
          </div>
        </div>
      </div>
      <div className="fv-typing">
        <MessageSquare size={13} strokeWidth={1.8} />
        Say it in plain language — no form to fill.
      </div>
    </Board>
  );
}

function RealtimeVisual() {
  return (
    <Board label="This cycle">
      <div className="fv-stats">
        <div className="fv-stat">
          <span className="fv-kicker">Income</span>
          <span className="fv-stat-value is-in">+$3,650.00</span>
          <span className="fv-stat-note">Salary + freelance</span>
        </div>
        <div className="fv-stat">
          <span className="fv-kicker">Expenses</span>
          <span className="fv-stat-value is-out">−$249.50</span>
          <span className="fv-stat-note">6 transactions</span>
        </div>
        <div className="fv-stat">
          <span className="fv-kicker">Assets</span>
          <span className="fv-stat-value">$86,200.00</span>
          <span className="fv-stat-note">4 accounts</span>
        </div>
      </div>
      <div className="fv-updated">
        <span className="fv-dot" />
        Updated the moment a transaction lands
      </div>
    </Board>
  );
}

const categories = [
  { name: "Utilities", amount: 120, width: 100, tint: "#c9d8f2" },
  { name: "Groceries", amount: 86.4, width: 72, tint: "#d7e9d5" },
  { name: "Subscriptions", amount: 38.9, width: 40, tint: "#e9dcf6" },
  { name: "Coffee", amount: 4.2, width: 12, tint: "#f4ddca" },
];

function CategoriesVisual() {
  return (
    <Board label="Where it goes">
      <div className="fv-cats">
        {categories.map(({ name, amount, width, tint }) => (
          <div key={name} className="fv-cat">
            <div className="fv-cat-top">
              <span>{name}</span>
              <span className="fv-money is-out">
                −${amount.toFixed(2)}
              </span>
            </div>
            <div className="fv-bar">
              <span style={{ width: `${width}%`, background: tint }} />
            </div>
          </div>
        ))}
      </div>
      <div className="fv-cat-total">
        <span>Spent this cycle</span>
        <strong>$249.50</strong>
      </div>
    </Board>
  );
}

const comparisons = [
  { label: "Income", value: "+2.4%", tone: "in" as const, width: 78 },
  { label: "Spending", value: "−6.1%", tone: "out" as const, width: 54 },
  { label: "Savings rate", value: "+4.8%", tone: "in" as const, width: 66 },
];

function PaydayVisual() {
  return (
    <Board label="Payday comparison">
      <div className="fv-payday-note">
        <span className="fv-kicker">Same day, last 3 cycles</span>
        <p>Apples to apples — no reset on the 1st.</p>
      </div>
      <div className="fv-compares">
        {comparisons.map(({ label, value, tone, width }) => (
          <div key={label} className="fv-compare">
            <div className="fv-compare-top">
              <span>{label}</span>
              <span className={`fv-delta is-${tone}`}>
                {tone === "in" ? (
                  <ArrowUpRight size={11} strokeWidth={2.4} />
                ) : (
                  <ArrowDownRight size={11} strokeWidth={2.4} />
                )}
                {value}
              </span>
            </div>
            <div className="fv-compare-bars">
              <span className="fv-bar-ghost" style={{ width: "100%" }} />
              <span
                className={`fv-bar-fill is-${tone}`}
                style={{ width: `${width}%` }}
              />
            </div>
          </div>
        ))}
      </div>
      <div className="fv-payday-legend">
        <span>
          <i className="is-cycle" /> This cycle
        </span>
        <span>
          <i className="is-median" /> Median of last 3
        </span>
      </div>
    </Board>
  );
}

function OpenSourceVisual() {
  return (
    <Board label="Open source">
      <div className="fv-repo">
        <span className="fv-repo-mark">
          <Code2 size={17} strokeWidth={1.8} />
        </span>
        <div>
          <p className="fv-repo-name">AmineMabrouk17 / BudgetIQ</p>
          <p className="fv-repo-meta">Public · MIT licence</p>
        </div>
      </div>
      <div className="fv-open-list">
        <div>
          <Check size={13} strokeWidth={2.4} />
          Inspect every line
        </div>
        <div>
          <LockKeyhole size={13} strokeWidth={2} />
          Row-level security per user
        </div>
        <div>
          <ShieldCheck size={13} strokeWidth={2} />
          Self-host it yourself
        </div>
      </div>
      <div className="fv-google">
        <span className="fv-google-g">G</span>
        Continue with Google
      </div>
    </Board>
  );
}

export type FeatureVisualId =
  | "accounts"
  | "assistant"
  | "realtime"
  | "categories"
  | "payday"
  | "open";

export default function FeatureVisual({ id }: { id: string }) {
  switch (id) {
    case "accounts":
      return <AccountsVisual />;
    case "assistant":
      return <AssistantVisual />;
    case "realtime":
      return <RealtimeVisual />;
    case "categories":
      return <CategoriesVisual />;
    case "payday":
      return <PaydayVisual />;
    case "open":
      return <OpenSourceVisual />;
  }
}
