"use client";

import * as React from "react";
import { useLocale } from "next-intl";

export type SupportedCurrency = "EUR" | "DZD";

export const EUR_TO_DZD_RATE = 260;

const CURRENCY_STORAGE_KEY = "scoutiq_currency";
const CURRENCY_CHANGE_EVENT = "scoutiq-currency-change";

export interface FormatMoneyOptions {
  compact?: boolean;
}

export interface CurrencyContextValue {
  currency: SupportedCurrency;
  setCurrency: (currency: SupportedCurrency) => void;
  exchangeRate: number;
  convertFromEur: (amountInEur: number) => number;
  formatMoney: (amountInEur: number, options?: FormatMoneyOptions) => string;
}

const CurrencyContext = React.createContext<CurrencyContextValue | null>(null);

function readStoredCurrency(): SupportedCurrency {
  if (typeof window === "undefined") {
    return "EUR";
  }
  try {
    const raw = window.localStorage.getItem(CURRENCY_STORAGE_KEY);
    return raw === "DZD" ? "DZD" : "EUR";
  } catch {
    return "EUR";
  }
}

function getServerCurrencySnapshot(): SupportedCurrency {
  return "EUR";
}

function subscribeCurrencyStore(listener: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === CURRENCY_STORAGE_KEY) {
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(CURRENCY_CHANGE_EVENT, listener);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(CURRENCY_CHANGE_EVENT, listener);
  };
}

function getNumericLocale(locale: string): string {
  if (locale === "ar") return "ar-DZ";
  if (locale === "fr") return "fr-FR";
  return "en-US";
}

function formatCompactDecimal(value: number, numericLocale: string): string {
  return new Intl.NumberFormat(numericLocale, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(value);
}

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const locale = useLocale();

  const currency = React.useSyncExternalStore(
    subscribeCurrencyStore,
    readStoredCurrency,
    getServerCurrencySnapshot
  );

  const setCurrency = React.useCallback((nextCurrency: SupportedCurrency) => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(CURRENCY_STORAGE_KEY, nextCurrency);
      window.dispatchEvent(new Event(CURRENCY_CHANGE_EVENT));
    } catch {
      // Ignore storage failures in restricted browser modes
    }
  }, []);

  const convertFromEur = React.useCallback(
    (amountInEur: number): number => {
      if (!Number.isFinite(amountInEur)) return 0;
      return currency === "DZD"
        ? Math.round(amountInEur * EUR_TO_DZD_RATE)
        : amountInEur;
    },
    [currency]
  );

  const formatMoney = React.useCallback(
    (amountInEur: number, options?: FormatMoneyOptions): string => {
      const safeEur = Number.isFinite(amountInEur) ? amountInEur : 0;
      const numericLocale = getNumericLocale(locale);
      const compact = options?.compact ?? false;

      if (currency === "DZD") {
        const dzdAmount = Math.round(safeEur * EUR_TO_DZD_RATE);
        const absDzd = Math.abs(dzdAmount);
        const suffix = locale === "ar" ? "د.ج" : "DA";

        if (compact) {
          if (absDzd >= 1_000_000_000) {
            return `${formatCompactDecimal(dzdAmount / 1_000_000_000, numericLocale)}B ${suffix}`;
          }
          if (absDzd >= 1_000_000) {
            return `${formatCompactDecimal(dzdAmount / 1_000_000, numericLocale)}M ${suffix}`;
          }
          if (absDzd >= 10_000) {
            return `${formatCompactDecimal(dzdAmount / 1_000, numericLocale)}K ${suffix}`;
          }
        }

        const formatted = new Intl.NumberFormat(numericLocale, {
          maximumFractionDigits: 0,
        }).format(dzdAmount);
        return `${formatted} ${suffix}`;
      }

      const absEur = Math.abs(safeEur);
      if (compact) {
        if (absEur >= 1_000_000_000) {
          return `€${formatCompactDecimal(safeEur / 1_000_000_000, numericLocale)}B`;
        }
        if (absEur >= 1_000_000) {
          return `€${formatCompactDecimal(safeEur / 1_000_000, numericLocale)}M`;
        }
        if (absEur >= 10_000) {
          return `€${formatCompactDecimal(safeEur / 1_000, numericLocale)}K`;
        }
      }

      const formatted = new Intl.NumberFormat(numericLocale, {
        maximumFractionDigits: Number.isInteger(safeEur) ? 0 : 2,
      }).format(safeEur);
      return `€${formatted}`;
    },
    [currency, locale]
  );

  const value = React.useMemo<CurrencyContextValue>(
    () => ({
      currency,
      setCurrency,
      exchangeRate: EUR_TO_DZD_RATE,
      convertFromEur,
      formatMoney,
    }),
    [currency, setCurrency, convertFromEur, formatMoney]
  );

  return (
    <CurrencyContext.Provider value={value}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency(): CurrencyContextValue {
  const ctx = React.useContext(CurrencyContext);
  if (!ctx) {
    throw new Error("useCurrency must be used within a CurrencyProvider.");
  }
  return ctx;
}
