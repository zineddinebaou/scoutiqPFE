"use client";

import * as React from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowRight,
  Bot,
  Cpu,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  User,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { SubscriptionLimitBanner } from "@/components/billing/SubscriptionLimitBanner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Link } from "@/i18n/navigation";
import { apiClient, ApiError } from "@/lib/api-client";
import { extractSubscriptionLimitError } from "@/lib/billing-errors";
import { getRatingBadgeClass } from "@/lib/player-metrics";
import { cn } from "@/lib/utils";
import type {
  AssistantChatApiResponse,
  AssistantMessage,
  AssistantMode,
} from "@/types/assistant";
import type { SubscriptionLimitErrorPayload } from "@/types/billing";

const STARTER_PROMPT_KEYS = [
  "u23Midfielders",
  "wingers",
  "shortlists",
  "pipeline",
] as const;

export function AssistantChatView() {
  const locale = useLocale();
  const t = useTranslations("Assistant");

  const [messages, setMessages] = React.useState<AssistantMessage[]>([]);
  const [inputValue, setInputValue] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const [latestMode, setLatestMode] = React.useState<AssistantMode | null>(
    null
  );
  const [limitError, setLimitError] =
    React.useState<SubscriptionLimitErrorPayload | null>(null);

  const bottomAnchorRef = React.useRef<HTMLDivElement | null>(null);
  const msgCounterRef = React.useRef(0);

  const nextMsgId = (prefix: string) => {
    msgCounterRef.current += 1;
    return `${prefix}-${msgCounterRef.current}`;
  };

  React.useEffect(() => {
    bottomAnchorRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, sending]);

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || sending) return;

    const userMsg: AssistantMessage = {
      id: nextMsgId("user"),
      role: "user",
      content: trimmed,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputValue("");
    setLimitError(null);
    setSending(true);

    try {
      const normalizedLocale: "en" | "fr" | "ar" =
        locale === "fr" || locale === "ar" ? locale : "en";

      const response = await apiClient.post<AssistantChatApiResponse>(
        "/assistant/chat",
        {
          message: trimmed,
          locale: normalizedLocale,
        }
      );

      setLatestMode(response.mode);
      const assistantMsg: AssistantMessage = {
        id: nextMsgId("assistant"),
        role: "assistant",
        content: response.reply,
        referencedPlayers: response.referencedPlayers,
        mode: response.mode,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 401) return;
      const limitPayload = extractSubscriptionLimitError(err);
      if (limitPayload) {
        setLimitError(limitPayload);
        return;
      }
      const errMsg: AssistantMessage = {
        id: nextMsgId("error"),
        role: "assistant",
        content: err instanceof Error ? err.message : t("errorFallback"),
        isError: true,
      };
      setMessages((prev) => [...prev, errMsg]);
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(inputValue);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void sendMessage(inputValue);
    }
  };

  const handleResetSession = () => {
    if (sending) return;
    setMessages([]);
    setLatestMode(null);
  };

  return (
    <AppShell>
      <div className="mx-auto flex h-[calc(100vh-7.5rem)] max-w-5xl flex-col gap-4">
        {/* Header Bar */}
        <header className="flex flex-col gap-3 rounded-xl border border-border bg-card px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex size-8 items-center justify-center rounded-lg border border-primary/30 bg-primary/10 text-primary">
                <Bot className="size-4" />
              </div>
              <h1 className="text-xl font-bold tracking-tight text-foreground">
                {t("title")}
              </h1>
            </div>
            <p className="text-xs text-muted-foreground">{t("subtitle")}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant="outline"
              className="gap-1.5 border-signal-emerald/35 bg-signal-emerald/10 px-2.5 py-1 text-[11px] font-medium text-signal-emerald"
            >
              <ShieldCheck className="size-3.5" />
              {t("groundingNotice")}
            </Badge>

            <Badge
              variant="outline"
              className={cn(
                "gap-1.5 px-2.5 py-1 font-mono text-[11px]",
                latestMode === "gemini-free"
                  ? "border-primary/40 bg-primary/15 text-primary"
                  : latestMode === "local-fallback"
                    ? "border-signal-cyan/40 bg-signal-cyan/15 text-signal-cyan"
                    : "border-border bg-secondary text-muted-foreground"
              )}
            >
              <Cpu className="size-3" />
              <span>{t("modeLabel")}:</span>
              <span className="font-semibold">
                {latestMode
                  ? t(`modes.${latestMode}`)
                  : t("modes.idle")}
              </span>
            </Badge>

            {messages.length > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={sending}
                onClick={handleResetSession}
                className="h-7 gap-1.5 border-border bg-secondary px-2.5 text-xs"
              >
                <RotateCcw className="size-3" />
                {t("clearChat")}
              </Button>
            )}
          </div>
        </header>

        {/* Scrollable Conversation Thread */}
        <div className="flex-1 space-y-5 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50/80 p-4 dark:border-border dark:bg-secondary/35 sm:p-6">
          {messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-8 text-center">
              <div className="mb-4 flex size-12 items-center justify-center rounded-xl border border-primary/30 bg-primary/10 text-primary">
                <Bot className="size-6" />
              </div>
              <h2 className="text-base font-semibold text-foreground">
                {t("emptyTitle")}
              </h2>
              <p className="mt-1.5 max-w-lg text-xs leading-relaxed text-muted-foreground">
                {t("emptyDescription")}
              </p>

              <div className="mt-6 w-full max-w-2xl space-y-2.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {t("starterPromptsTitle")}
                </p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {STARTER_PROMPT_KEYS.map((key) => {
                    const promptText = t(`starterPrompts.${key}`);
                    return (
                      <button
                        key={key}
                        type="button"
                        disabled={sending}
                        onClick={() => void sendMessage(promptText)}
                        className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card px-4 py-3 text-start text-xs font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-card/80 disabled:opacity-50"
                      >
                        <span className="leading-snug">{promptText}</span>
                        <ArrowRight className="size-3.5 shrink-0 text-primary rtl:rotate-180" />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {messages.map((msg) => {
                const isUser = msg.role === "user";

                return (
                  <div
                    key={msg.id}
                    className={cn(
                      "flex flex-col gap-2",
                      isUser ? "items-end" : "items-start"
                    )}
                  >
                    <div
                      className={cn(
                        "flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground",
                        isUser && "flex-row-reverse"
                      )}
                    >
                      {isUser ? (
                        <User className="size-3.5 text-primary" />
                      ) : (
                        <Bot className="size-3.5 text-primary" />
                      )}
                      <span>
                        {isUser ? t("userLabel") : t("assistantLabel")}
                      </span>
                      {!isUser && msg.mode && (
                        <Badge
                          variant="outline"
                          className="border-border bg-secondary px-1.5 py-0 font-mono text-[9px] text-muted-foreground"
                        >
                          {t(`modes.${msg.mode}`)}
                        </Badge>
                      )}
                    </div>

                    <div
                      className={cn(
                        "max-w-3xl rounded-xl border px-4 py-3 text-sm leading-relaxed",
                        isUser
                          ? "border-[#059669] bg-[#059669] text-white shadow-xs dark:border-primary/35 dark:bg-primary/15 dark:text-foreground"
                          : msg.isError
                            ? "border-red-200 bg-red-50 text-red-700 dark:border-signal-crimson/40 dark:bg-signal-crimson/10 dark:text-signal-crimson"
                            : "border-slate-200 bg-white text-slate-900 shadow-xs dark:border-border dark:bg-card dark:text-foreground"
                      )}
                    >
                      <div className="whitespace-pre-wrap text-start">
                        {msg.content}
                      </div>
                    </div>

                    {/* Referenced Players Cards */}
                    {!isUser &&
                      msg.referencedPlayers &&
                      msg.referencedPlayers.length > 0 && (
                        <div className="w-full max-w-3xl space-y-2 pt-1">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                            {t("referencedPlayersTitle", {
                              count: msg.referencedPlayers.length,
                            })}
                          </p>
                          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                            {msg.referencedPlayers.map((player) => (
                              <Link
                                key={player.id}
                                href={`/players/${player.id}`}
                                className="group flex items-center justify-between gap-3 rounded-lg border border-border bg-card p-3 transition-colors hover:border-primary/50 hover:bg-secondary/70"
                              >
                                <div className="min-w-0 space-y-1">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="truncate text-xs font-semibold text-foreground group-hover:text-primary">
                                      {player.fullName}
                                    </span>
                                    <Badge
                                      variant="outline"
                                      className="border-primary/35 bg-primary/10 font-mono text-[10px] text-primary"
                                    >
                                      {player.primaryPosition}
                                    </Badge>
                                    {player.isSynthetic && (
                                      <Badge
                                        variant="outline"
                                        className="gap-1 border-signal-amber/40 bg-signal-amber/10 font-mono text-[9px] text-signal-amber"
                                      >
                                        <Sparkles className="size-2.5" />
                                        {t("syntheticBadge")}
                                      </Badge>
                                    )}
                                  </div>

                                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                                    <span className="truncate">
                                      {player.clubName ?? t("clubFreeAgent")}
                                    </span>
                                    <span>·</span>
                                    <span className="font-mono tabular-nums">
                                      {player.age !== null
                                        ? t("ageValue", { age: player.age })
                                        : t("ageUnknown")}
                                    </span>
                                  </div>
                                </div>

                                <div className="flex shrink-0 items-center gap-2">
                                  <div className="text-end">
                                    <span className="block text-[9px] uppercase text-muted-foreground">
                                      {t("scoutIqLabel")}
                                    </span>
                                    <span
                                      className={cn(
                                        "inline-flex min-w-10 items-center justify-center rounded border px-1.5 py-0.5 font-mono text-xs font-bold tabular-nums",
                                        getRatingBadgeClass(
                                          player.scoutIqRating
                                        )
                                      )}
                                    >
                                      {player.scoutIqRating !== null
                                        ? player.scoutIqRating.toFixed(1)
                                        : "—"}
                                    </span>
                                  </div>
                                  <ArrowRight
                                    aria-label={t("viewProfile")}
                                    className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary rtl:rotate-180 rtl:group-hover:-translate-x-0.5"
                                  />
                                </div>
                              </Link>
                            ))}
                          </div>
                        </div>
                      )}
                  </div>
                );
              })}

              {sending && (
                <div className="flex items-center gap-2.5 rounded-xl border border-border bg-card px-4 py-3 text-xs text-muted-foreground">
                  <Bot className="size-4 animate-pulse text-primary" />
                  <span>{t("analyzing")}</span>
                </div>
              )}

              <div ref={bottomAnchorRef} />
            </div>
          )}
        </div>

        {/* Bottom Composer */}
        {limitError && (
          <SubscriptionLimitBanner
            limitError={limitError}
            onDismiss={() => setLimitError(null)}
          />
        )}

        <form
          onSubmit={handleSubmit}
          className="space-y-2 rounded-xl border border-border bg-card p-3"
        >
          <div className="flex items-end gap-2.5">
            <Textarea
              rows={2}
              value={inputValue}
              disabled={sending}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={t("inputPlaceholder")}
              aria-label={t("inputPlaceholder")}
              className="min-h-12 flex-1 resize-none border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus-visible:border-[#059669] dark:border-border dark:bg-secondary dark:text-foreground dark:placeholder:text-muted-foreground/70"
            />
            <Button
              type="submit"
              disabled={sending || inputValue.trim().length === 0}
              className="h-10 gap-1.5 bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
            >
              <Send className="size-3.5 rtl:-scale-x-100" />
              <span>{t("sendButton")}</span>
            </Button>
          </div>
          <p className="text-[11px] text-muted-foreground">{t("inputHint")}</p>
        </form>
      </div>
    </AppShell>
  );
}
