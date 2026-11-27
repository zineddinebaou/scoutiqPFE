"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/contexts/ThemeContext";
import { cn } from "@/lib/utils";

interface ThemeSwitcherProps {
  className?: string;
}

export function ThemeSwitcher({ className }: ThemeSwitcherProps) {
  const tCommon = useTranslations("Common");
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      onClick={toggleTheme}
      aria-label={isDark ? tCommon("theme.switchToLight") : tCommon("theme.switchToDark")}
      title={isDark ? tCommon("theme.switchToLight") : tCommon("theme.switchToDark")}
      className={cn(
        "size-8 rounded-[6px] border border-border bg-secondary/70 text-foreground hover:border-border-elevated hover:bg-accent",
        className
      )}
    >
      {isDark ? (
        <Sun className="size-3.5 text-signal-amber" />
      ) : (
        <Moon className="size-3.5 text-signal-cyan" />
      )}
    </Button>
  );
}
