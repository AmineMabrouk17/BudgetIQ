"use client";

import { BASE_CURRENCY } from "@/lib/currency";
import {
  useCurrencyRates,
  useDisplayCurrency,
} from "@/lib/currency/use-display-currency";

/**
 * One visible line when the selected display currency cannot be converted.
 *
 * Without it the dashboard silently shows USD (because a missing rate must
 * never relabel an unconverted amount with a foreign symbol) and the picker
 * looks broken. The retry is the only way back: `loadRates()` deliberately
 * caches a failure so a dead endpoint cannot become a retry storm.
 */
export default function RatesNotice() {
  const code = useDisplayCurrency();
  const { status, retry } = useCurrencyRates();

  if (code === BASE_CURRENCY || status !== "unavailable") return null;

  return (
    <div
      role="status"
      className="alert alert-warning flex-wrap gap-2 py-2 text-sm"
    >
      <span>
        Exchange rates for {code} are unavailable right now, so amounts are
        shown in US dollars — the currency they are stored in.
      </span>
      <button type="button" className="btn btn-sm" onClick={retry}>
        Retry rates
      </button>
    </div>
  );
}
