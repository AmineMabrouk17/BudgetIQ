import type { LucideIcon } from "lucide-react";
import {
  ChartPie,
  Gauge,
  LayoutDashboard,
  LogIn,
  MessageSquare,
  Receipt,
} from "lucide-react";
import InfoCard from "@/components/landing/InfoCard";
import Reveal from "@/components/landing/Reveal";
import SectionIntro from "@/components/landing/SectionIntro";

interface FeatureData {
  icon: LucideIcon;
  title: string;
  description: string;
}

const features: FeatureData[] = [
  {
    icon: Receipt,
    title: "Track it all in one place",
    description:
      "Income, expenses, and assets in one view: salary, bills, subscriptions, cash, and investments.",
  },
  {
    icon: MessageSquare,
    title: "Log transactions by typing",
    description:
      'Just say "I spent $15 on coffee" and the AI assistant records it for you. No forms, no spreadsheets.',
  },
  {
    icon: Gauge,
    title: "Know your numbers in real time",
    description:
      "Net balance, monthly expenses, and total assets update the moment you add a transaction.",
  },
  {
    icon: ChartPie,
    title: "See where your money goes",
    description:
      "Interactive category breakdowns and charts turn your habits into something you can act on.",
  },
  {
    icon: LayoutDashboard,
    title: "Comparisons that follow your payday",
    description:
      "Income, spending and savings measured on the same day of each pay cycle — not against a calendar month that starts on the 1st.",
  },
  {
    icon: LogIn,
    title: "One-click sign-in, open source",
    description:
      "Sign in with Google in seconds. BudgetIQ is open source under MIT, so you can inspect every line.",
  },
];

export default function FeaturesSection() {
  return (
    <section
      id="features"
      className="scroll-mt-20 border-b border-rule bg-canvas py-24 lg:py-28"
    >
      <div className="mx-auto max-w-6xl px-6 lg:px-10">
        <Reveal variant="up">
          <div className="grid gap-6 lg:grid-cols-12">
            <SectionIntro
              eyebrow="Features"
              title="Everything you need to take control of your money"
              description="A complete money tracker with an AI assistant that handles the data entry. Free and open source."
              titleClassName="lg:col-span-7"
              descriptionClassName="lg:col-span-4 lg:col-start-9"
            />
          </div>
        </Reveal>

        <div className="mt-14 grid border-t border-rule-strong md:grid-cols-2">
          {features.map(({ icon: Icon, title, description }, index) => (
            <Reveal
              key={title}
              variant="up"
              delay={index * 60}
              className={`border-b border-rule ${
                index % 2 === 1
                  ? "md:border-l md:border-rule md:pl-8"
                  : "md:pr-8"
              }`}
            >
              <InfoCard
                icon={Icon}
                title={title}
                description={description}
                className="h-full py-8"
                iconClassName="transition-transform duration-300 group-hover:-translate-y-0.5 motion-reduce:group-hover:translate-y-0"
              />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
