"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bot, LayoutDashboard, PiggyBank } from "lucide-react";
import { useAssistant } from "@/components/ai/assistant-context";

/**
 * Destinations for screens where the sidebar is hidden (below `lg`).
 *
 * It shares `DashboardSidebar`'s route set — no extra pages — and adds the
 * assistant, which is a product surface rather than a route, so the bottom bar
 * can open the same drawer the floating button does.
 */
export default function MobileNav() {
  const pathname = usePathname();
  const assistant = useAssistant();

  const destinations = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/salary-planner", label: "Salary Planner", icon: PiggyBank },
  ];

  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-base-300/70 bg-base-100/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
    >
      <ul className="grid grid-cols-3">
        {destinations.map((item) => {
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex h-14 flex-col items-center justify-center gap-1 text-[11px] font-medium ${
                  active
                    ? "text-primary"
                    : "text-base-content/60 hover:text-base-content"
                }`}
              >
                <item.icon className="h-5 w-5" aria-hidden />
                <span>{item.label}</span>
              </Link>
            </li>
          );
        })}
        <li>
          <button
            type="button"
            onClick={() => assistant?.open()}
            aria-label="Open AI assistant"
            className="flex h-14 w-full flex-col items-center justify-center gap-1 text-[11px] font-medium text-base-content/60 hover:text-base-content"
          >
            <Bot className="h-5 w-5" aria-hidden />
            <span>Assistant</span>
          </button>
        </li>
      </ul>
    </nav>
  );
}
