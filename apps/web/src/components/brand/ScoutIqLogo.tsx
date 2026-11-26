"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

interface ScoutIqLogoProps {
  variant?: "compact" | "full";
  showWordmark?: boolean;
  showTagline?: boolean;
  className?: string;
  imageClassName?: string;
}

export function ScoutIqLogo({
  variant = "compact",
  showWordmark = true,
  showTagline = false,
  className,
  imageClassName,
}: ScoutIqLogoProps) {
  const tCommon = useTranslations("Common");

  if (variant === "full") {
    return (
      <div
        className={cn(
          "inline-flex items-center justify-center overflow-hidden rounded-[6px] border border-border bg-white p-3 shadow-sm",
          className
        )}
      >
        <Image
          src="/brand/logo.jpg"
          alt={tCommon("appName")}
          width={220}
          height={220}
          priority
          className={cn("h-auto w-36 object-contain", imageClassName)}
        />
      </div>
    );
  }

  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <div className="size-8 shrink-0 overflow-hidden rounded-[6px] bg-white p-0.5 ring-1 ring-border">
        <Image
          src="/brand/logo.jpg"
          alt={tCommon("appName")}
          width={64}
          height={64}
          priority
          className={cn(
            "size-full origin-top scale-[1.55] object-cover object-top",
            imageClassName
          )}
        />
      </div>
      {showWordmark && (
        <div className="flex flex-col">
          <span className="font-heading text-sm leading-none font-bold tracking-tight text-foreground">
            {tCommon("brandName")}
            <span className="text-primary">{tCommon("brandSuffix")}</span>
          </span>
          {showTagline && (
            <span className="mt-1 font-mono text-[10px] font-semibold tracking-widest text-primary uppercase">
              {tCommon("brandTagline")}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
