import { SUMMARY_CARDS } from "@/lib/dashboard-cards";

/**
 * Route-level fallback for the dashboard shell.
 *
 * It mirrors the real layout — the same number of summary cards, in the same
 * grid — so the first paint and the streamed content do not disagree.
 */
export default function DashboardLoading() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col gap-6 p-4 sm:p-6">
      <header>
        <div className="h-8 w-48 animate-pulse rounded bg-base-300 motion-reduce:animate-none" />
      </header>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {SUMMARY_CARDS.map((card) => (
          <div
            key={card.id}
            className="h-40 animate-pulse rounded-box bg-base-300 motion-reduce:animate-none"
          />
        ))}
      </div>
      <div className="h-72 animate-pulse rounded-lg bg-base-300 motion-reduce:animate-none" />
      <div className="h-64 animate-pulse rounded-lg bg-base-300 motion-reduce:animate-none" />
    </main>
  );
}
