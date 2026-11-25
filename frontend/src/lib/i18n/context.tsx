"use client";

import * as React from "react";
import { ar } from "./dictionaries/ar";
import { en } from "./dictionaries/en";
import { fr } from "./dictionaries/fr";
import type { Dictionary, Direction, Locale } from "./types";

const DICTIONARIES: Record<Locale, Dictionary> = { en, fr, ar };
const STORAGE_KEY = "scoutiq.locale";
const listeners = new Set<() => void>();

function subscribe(callback: () => void) {
  listeners.add(callback);
  const handleStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      callback();
    }
  };
  window.addEventListener("storage", handleStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", handleStorage);
  };
}

function getSnapshot(): Locale {
  const saved = window.localStorage.getItem(STORAGE_KEY) as Locale | null;
  return saved && saved in DICTIONARIES ? saved : "en";
}

function getServerSnapshot(): Locale {
  return "en";
}

interface I18nContextValue {
  locale: Locale;
  dir: Direction;
  t: Dictionary;
  setLocale: (locale: Locale) => void;
}

const I18nContext = React.createContext<I18nContextValue>({
  locale: "en",
  dir: "ltr",
  t: en,
  setLocale: () => {},
});

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const locale = React.useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  const dir: Direction = locale === "ar" ? "rtl" : "ltr";

  React.useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = dir;
  }, [locale, dir]);

  const setLocale = React.useCallback((next: Locale) => {
    window.localStorage.setItem(STORAGE_KEY, next);
    listeners.forEach((listener) => listener());
  }, []);

  const value = React.useMemo<I18nContextValue>(
    () => ({
      locale,
      dir,
      t: DICTIONARIES[locale],
      setLocale,
    }),
    [locale, dir, setLocale]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  return React.useContext(I18nContext);
}
