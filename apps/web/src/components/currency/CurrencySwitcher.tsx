"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { Coins } from "lucide-react";
import {
  useCurrency,
  type SupportedCurrency,
} from "@/contexts/CurrencyContext";
import { cn } from "@/lib/utils";

interface CurrencySwitcherProps {
  className?: string;
  compact?: boolean;
}

const CURRENCIES: SupportedCurrency[] = ["EUR", "DZD"];

export function CurrencySwitcher({
  className,
  compact = false,
}: CurrencySwitcherProps) {
  const tCommon = useTranslations("Common");
  const { currency, setCurrency } = useCurrency();

  return (
    <div
      role="group"
      aria-label={tCommon("currency.label")}
      title={
        currency === "DZD"
          ? tCommon("currency.rateNotice")
          : tCommon("currency.label")
      }
      className={cn(
        "flex h-8 items-center gap-0.5 rounded-[6px] border border-slate-200 bg-slate-100/80 p-0.5 dark:border-[#1E293B] dark:bg-[#0F1623]",
        className
      )}
    >
      {!compact && (
        <Coins className="ms-1.5 me-0.5 hidden size-3.5 text-[#059669] dark:text-[#10B981] sm:block" />
      )}
      {CURRENCIES.map((code) => {
        const active = currency === code;
        return (
          <button
            key={code}
            type="button"
            aria-pressed={active}
            onClick={() => setCurrency(code)}
            className={cn(
              "cursor-pointer rounded-[4px] px-2 py-1 font-mono text-[11px] font-semibold transition-colors",
              active
                ? "bg-emerald-50 text-emerald-700 shadow-xs dark:bg-[#10B981]/15 dark:text-[#10B981] dark:shadow-none"
                : "text-slate-600 hover:text-slate-900 dark:text-muted-foreground dark:hover:text-foreground"
            )}
          >
            {tCommon(`currency.short.${code}`)}
          </button>
        );
      })}
    </div>
  );
}
