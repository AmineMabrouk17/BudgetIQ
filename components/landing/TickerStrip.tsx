import { ledgerSamples } from "@/components/landing/ledger";

const entries = ledgerSamples;

function EntryList({ hidden }: { hidden?: boolean }) {
  return (
    <ul
      aria-hidden={hidden || undefined}
      className="tk-entries flex shrink-0 items-center gap-2.5 pr-2.5"
    >
      {entries.map((entry) => (
        <li key={entry.category} className="tk-entry">
          <span className="tk-cat">{entry.category}</span>
          <span className={`tk-amt is-${entry.tone}`}>{entry.amount}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * A ledger that keeps moving while you read: the page's only ambient motion.
 * The second list is a duplicate so the -50% loop is seamless; screen readers
 * hear the entries once. Pointer hover and keyboard focus both pause it.
 */
export default function TickerStrip() {
  return (
    <section
      id="live-ledger"
      aria-label="Live ledger"
      className="tk-section scroll-mt-20 px-3 pt-2 sm:px-4"
    >
      <div className="tk-stage mx-auto max-w-[1400px]">
        <span className="tk-label">
          <span aria-hidden="true" className="tk-live-dot" />
          <span className="hidden sm:inline">Live ledger</span>
          <span className="sm:hidden">Live</span>
        </span>

        <div
          tabIndex={0}
          aria-label="Recent transactions. Focus to pause the ledger."
          className="bi-marquee-host tk-track"
        >
          <div className="bi-marquee tk-list flex w-max">
            <EntryList />
            <EntryList hidden />
          </div>
        </div>
      </div>
    </section>
  );
}
