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
        "flex h-8 items-center gap-0.5 rounded-[6px] border border-[#1E293B] bg-[#0F1623] p-0.5",
        className
      )}
    >
      {!compact && (
        <Coins className="ms-1.5 me-0.5 hidden size-3.5 text-[#10B981] sm:block" />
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
                ? "bg-[#10B981]/15 text-[#10B981]"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {tCommon(`currency.short.${code}`)}
          </button>
        );
      })}
    </div>
  );
}
