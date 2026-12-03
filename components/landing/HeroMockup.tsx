import {
  Banknote,
  BatteryFull,
  ChevronDown,
  Coffee,
  Ellipsis,
  House,
  List,
  Plus,
  Repeat,
  Search,
  Settings2,
  ShieldCheck,
  ShoppingCart,
  Signal,
  Sparkles,
  TrendingUp,
  Wallet,
  Wifi,
} from "lucide-react";
import { ledgerSamples, type LedgerTone } from "@/components/landing/ledger";

const assets = ledgerSamples.find((entry) => entry.category === "Assets");

/** Monthly outflows, derived from the same sample ledger the ticker uses. */
const monthlySpending = ledgerSamples
  .filter((entry) => entry.tone === "out")
  .reduce((total, entry) => total + Number(entry.amount.replace(/[^0-9.]/g, "")), 0)
  .toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const rows = [
  {
    category: "Groceries",
    amount: "−$86.40",
    tone: "out" as LedgerTone,
    meta: "Food & drinks",
    icon: ShoppingCart,
    tint: "bg-[#efe4d3] text-[#7a5a33]",
  },
  {
    category: "Salary",
    amount: "+$3,200.00",
    tone: "in" as LedgerTone,
    meta: "Income · August",
    icon: Banknote,
    tint: "bg-[#dcecdf] text-[#2c6b4c]",
  },
  {
    category: "Coffee",
    amount: "−$4.20",
    tone: "out" as LedgerTone,
    meta: "Food & drinks",
    icon: Coffee,
    tint: "bg-[#f6e2d5] text-[#a0522e]",
  },
  {
    category: "Subscriptions",
    amount: "−$38.90",
    tone: "out" as LedgerTone,
    meta: "Bills · monthly",
    icon: Repeat,
    tint: "bg-[#e7def8] text-[#6b46b8]",
  },
];

const tabs = [
  { label: "Overview", icon: House, active: true },
  { label: "Transactions", icon: List, active: false },
  { label: "Analytics", icon: TrendingUp, active: false },
  { label: "Assets", icon: Wallet, active: false },
  { label: "More", icon: Ellipsis, active: false },
];

function amountClass(tone: LedgerTone) {
  if (tone === "in") return "text-[#08734e]";
  if (tone === "out") return "text-[#1b1e24]";
  return "text-[#1b1e24]";
}

function Star({
  className,
  id,
  from,
  to,
}: {
  className: string;
  id: string;
  from: string;
  to: string;
}) {
  return (
    <span className={`lh-star ${className}`}>
      <svg viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id={id} x1="6" y1="4" x2="42" y2="44">
            <stop stopColor={from} />
            <stop offset=".55" stopColor={to} />
            <stop offset="1" stopColor="#9b8cf0" />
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
 * The product as a physical artifact: a phone on the pastel stage with two
 * account cards and today's sample activity floating in front of it. Every
 * figure comes from the shared sample ledger, and the card is labelled
 * "sample data" so the illustration never reads as a real balance.
 */
export default function HeroMockup() {
  return (
    <div className="lh-visual" aria-hidden="true">
      <div className="lh-visual-inner">
        <div className="lh-glow" />

        <div className="lh-side-card lh-side-daily px-3.5 py-3 text-[#252a33]">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[9px] font-semibold">Monthly spending</p>
              <p className="mt-0.5 text-[7.5px] text-[#6f7380]">
                4 categories · sample
              </p>
            </div>
            <span className="grid h-6 w-6 place-items-center rounded-full bg-white/65 text-[#4f5564]">
              <Wallet size={11} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 font-display text-[19px] font-extrabold tracking-[-0.04em]">
            ${monthlySpending}
          </p>
        </div>

        <div className="lh-side-card lh-side-account px-3.5 py-3 text-[#252a33]">
          <div className="flex items-center gap-1.5">
            <span className="h-[7px] w-[7px] rounded-full bg-gradient-to-br from-[#3f7cf6] to-[#2a34d6]" />
            <p className="text-[9px] font-semibold">Assets</p>
            <Settings2
              size={11}
              className="ml-auto text-[#a3a9b4]"
              aria-hidden="true"
            />
          </div>
          <p className="mt-0.5 text-[7.5px] text-[#6f7885]">
            {assets?.meta ?? "4 accounts"} · sample
          </p>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <p className="font-display text-[17px] font-extrabold tracking-[-0.03em]">
              {assets?.amount ?? "$86,200.00"}
            </p>
            <ShieldCheck size={12} className="text-[#a3a9b4]" aria-hidden="true" />
          </div>
        </div>

        <div className="lh-phone-wrap">
          <div className="lh-phone">
            <div className="lh-screen">
              <div className="lh-island" />

              <div className="flex items-center justify-between px-5 pb-1 pt-3 text-[10.5px] font-semibold text-[#17181b]">
                <span>9:41</span>
                <span className="flex items-center gap-1">
                  <Signal size={12} strokeWidth={2.4} aria-hidden="true" />
                  <Wifi size={12} strokeWidth={2.4} aria-hidden="true" />
                  <BatteryFull size={15} strokeWidth={1.6} aria-hidden="true" />
                </span>
              </div>

              <div className="flex min-h-0 flex-1 flex-col px-3.5 pt-4">
                <div className="mb-3 flex items-center justify-between">
                  <span className="flex items-center gap-1 text-[11.5px] font-semibold text-[#1a1c20]">
                    All accounts · 4
                    <ChevronDown
                      size={9}
                      strokeWidth={2.4}
                      className="text-[#1a1c20]/55"
                      aria-hidden="true"
                    />
                  </span>
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-white text-[#17181b] shadow-[0_4px_10px_-4px_rgba(20,28,40,0.35)]">
                    <Plus size={13} strokeWidth={2.2} />
                  </span>
                </div>

                <div className="relative overflow-hidden rounded-[17px] border border-white/70 bg-gradient-to-br from-[#d5e3f5] via-[#c8dbf1] to-[#cfe0f3] px-3.5 py-3 shadow-[0_10px_24px_-18px_rgba(33,55,95,0.5)]">
                  <p className="text-[8px] font-semibold uppercase tracking-[0.11em] text-[#58657a]">
                    Net balance
                  </p>
                  <p className="mt-0.5 font-display text-[22px] font-extrabold tracking-[-0.035em] text-[#151a22]">
                    $12,450
                    <span className="text-[15px] font-semibold text-[#66748a]">
                      .00
                    </span>
                  </p>
                  <p className="mt-1 flex items-center gap-1 text-[9px] font-semibold text-[#0d6b4a]">
                    <TrendingUp size={9} strokeWidth={2.6} aria-hidden="true" />
                    +$1,250 this month
                  </p>
                  <Settings2
                    size={12}
                    className="absolute right-3 top-3 text-[#6a7a92]/80"
                    aria-hidden="true"
                  />
                </div>

                <div className="mt-3 flex items-center gap-1.5">
                  <span className="rounded-full bg-white px-2.5 py-1 text-[8.5px] font-semibold text-[#1c2027] shadow-[0_2px_6px_-4px_rgba(20,28,40,0.4)]">
                    This month
                  </span>
                  <span className="rounded-full bg-white/50 px-2.5 py-1 text-[8.5px] font-semibold text-[#6b7180]">
                    All
                  </span>
                  <Search
                    size={11}
                    className="ml-auto text-[#8b93a1]"
                    aria-hidden="true"
                  />
                </div>
              </div>

              <div className="relative z-10 mt-auto flex items-end justify-around border-t border-[#141a24]/[0.06] bg-[#f7f3ec]/95 px-1.5 pb-3 pt-2">
                {tabs.map(({ label, icon: Icon, active }) => (
                  <span
                    key={label}
                    className={`flex flex-col items-center gap-0.5 text-[6.5px] font-semibold ${
                      active ? "text-[#2a34d6]" : "text-[#8d929c]"
                    }`}
                  >
                    <Icon size={14} strokeWidth={1.8} aria-hidden="true" />
                    {label}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="lh-tx-card text-[#1b2027]">
          <div className="flex items-center justify-between px-2 pb-1 pt-2 text-[8px] font-semibold uppercase tracking-[0.1em] text-[#8a929b]">
            <span>Sample data</span>
            <span className="text-[9px] font-medium normal-case tracking-normal text-[#4a5160]">
              4 entries
            </span>
          </div>

          {rows.map(({ category, amount, tone, meta, icon: Icon, tint }) => (
            <div
              key={category}
              className="flex items-center gap-2.5 border-t border-[#141a24]/[0.055] py-[9px]"
            >
              <span
                className={`grid h-[30px] w-[30px] shrink-0 place-items-center rounded-full border border-white/90 ${tint}`}
              >
                <Icon size={15} strokeWidth={1.9} aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[12px] font-semibold leading-tight">
                  {category}
                </span>
                <span className="mt-0.5 block text-[8.5px] text-[#8a929b]">
                  {meta}
                </span>
              </span>
              <span
                className={`ml-auto text-[12.5px] font-semibold tabular-nums tracking-[-0.015em] ${amountClass(
                  tone
                )}`}
              >
                {amount}
              </span>
            </div>
          ))}

          <div className="mt-1 flex items-center gap-1.5 border-t border-[#141a24]/[0.07] pt-2.5 text-[8.5px] font-medium text-[#7b8290]">
            <Sparkles size={11} className="text-[#2a34d6]" aria-hidden="true" />
            <span>
              Say it. It&rsquo;s{" "}
              <strong className="font-semibold text-[#242a33]">logged</strong>{" "}
              after one tap.
            </span>
          </div>
        </div>

        <Star
          className="lh-star-a"
          id="lh-star-a"
          from="#bfe4ff"
          to="#7cc3f5"
        />
        <Star
          className="lh-star-b"
          id="lh-star-b"
          from="#8fd6e8"
          to="#9fd8c6"
        />
        <Star
          className="lh-star-c"
          id="lh-star-c"
          from="#a7c8f7"
          to="#c7b8f2"
        />
        <Star
          className="lh-star-d"
          id="lh-star-d"
          from="#9fd8c6"
          to="#7cc3f5"
        />
      </div>
    </div>
  );
}

