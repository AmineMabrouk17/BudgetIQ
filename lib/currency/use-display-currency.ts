"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";

import {
  BASE_CURRENCY,
  DEFAULT_DISPLAY_CURRENCY,
  formatCurrency,
  formatCurrencyWhole,
  getDisplayCurrencySnapshot,
  hasRateFor,
  subscribeToDisplayCurrency,
  type CurrencyRates,
} from "@/lib/currency";

export function useDisplayCurrency(): string {
  return useSyncExternalStore(
    subscribeToDisplayCurrency,
    getDisplayCurrencySnapshot,
    () => DEFAULT_DISPLAY_CURRENCY
  );
}

let ratesRequest: Promise<CurrencyRates> | null = null;
let ratesSnapshot: CurrencyRates | null = null;
const ratesListeners = new Set<() => void>();

function publishRates(rates: CurrencyRates | null) {
  ratesSnapshot = rates;
  ratesListeners.forEach((listener) => listener());
}

/**
 * Fetches the exchange rates once per page load, no matter how many components
 * ask for them.
 *
 * Caching only the resolved value was not enough: the summary cards, the
 * charts and the transaction table all mount in the same tick, so each called
 * `loadRates()` before the first response had landed and every one of them
 * fired its own `/api/currency-rates` request. Holding the in-flight promise
 * collapses those concurrent callers onto a single network request.
 *
 * A failed or rate-limited request resolves to `{}` and is not retried
 * automatically, so a failing endpoint cannot turn into a retry storm on every
 * render. `retryRates()` is the user-driven way back.
 */
export function loadRates(): Promise<CurrencyRates> {
  if (ratesRequest) return ratesRequest;

  ratesRequest = (async () => {
    let loaded: CurrencyRates = {};
    try {
      const response = await fetch("/api/currency-rates", {
        cache: "no-store",
      });
      if (response.ok) {
        const data: unknown = await response.json();
        loaded = (data as { rates?: CurrencyRates } | null)?.rates ?? {};
      }
    } catch {
      loaded = {};
    }
    publishRates(loaded);
    return loaded;
  })();

  return ratesRequest;
}

/** Drops the cached request so the next `loadRates()` asks again. */
export function retryRates(): Promise<CurrencyRates> {
  ratesRequest = null;
  ratesSnapshot = null;
  ratesListeners.forEach((listener) => listener());
  return loadRates();
}

export type RatesStatus = "ready" | "loading" | "unavailable";

export type RatesState = {
  rates: CurrencyRates | null;
  status: RatesStatus;
  retry: () => void;
};

/**
 * The shared rate state, including whether the selected display currency can
 * actually be converted right now.
 *
 * `rates` is `null` until the first response lands. Callers must not read that
 * as "no rates exist" — it means "not yet", and the formatter falls back to the
 * base currency meanwhile rather than stamping a foreign symbol on a USD
 * amount.
 */
export function useCurrencyRates(): RatesState {
  const code = useDisplayCurrency();
  const [rates, setRates] = useState<CurrencyRates | null>(ratesSnapshot);

  useEffect(() => {
    if (code === BASE_CURRENCY) return;
    let active = true;
    loadRates().then((loaded) => {
      if (active) setRates(loaded);
    });
    return () => {
      active = false;
    };
  }, [code]);

  const retry = useCallback(() => {
    setRates(null);
    void retryRates().then((loaded) => setRates(loaded));
  }, []);

  const status: RatesStatus =
    code === BASE_CURRENCY
      ? "ready"
      : rates === null
        ? "loading"
        : hasRateFor(code, rates)
          ? "ready"
          : "unavailable";

  return { rates, status, retry };
}

export function useCurrencyFormatter(): (amountUsd: number) => string {
  const code = useDisplayCurrency();
  const { rates } = useCurrencyRates();

  return useMemo(
    () => (amountUsd: number) => formatCurrency(amountUsd, code, rates ?? {}),
    [code, rates]
  );
}

/** Whole-unit money for chart marks and summary rails. */
export function useCurrencyWholeFormatter(): (amountUsd: number) => string {
  const code = useDisplayCurrency();
  const { rates } = useCurrencyRates();

  return useMemo(
    () => (amountUsd: number) => formatCurrencyWhole(amountUsd, code, rates ?? {}),
    [code, rates]
  );
}
