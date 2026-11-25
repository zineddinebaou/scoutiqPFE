"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  AlertCircle,
  Building2,
  Database,
  Globe,
  Languages,
  Lock,
  Mail,
  Radar,
  ShieldCheck,
  User,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/context/AuthContext";
import { usePathname, useRouter } from "@/i18n/navigation";
import { isRtlLocale, routing, type AppLocale } from "@/i18n/routing";
import { ApiError } from "@/lib/api-client";
import { cn } from "@/lib/utils";

type AuthMode = "login" | "register";
type SelfServePlanCode = "SCOUT" | "AGENT" | "CLUB_STARTER" | "CLUB_PRO";

const SELF_SERVE_PLANS: Array<{
  code: SelfServePlanCode;
  name: string;
  price: number;
}> = [
  { code: "SCOUT", name: "Scout", price: 99 },
  { code: "AGENT", name: "Agent", price: 249 },
  { code: "CLUB_STARTER", name: "Club Starter", price: 499 },
  { code: "CLUB_PRO", name: "Club Professional", price: 999 },
];

function parsePlanParam(raw: string | null): SelfServePlanCode {
  if (raw === "SCOUT" || raw === "AGENT" || raw === "CLUB_STARTER" || raw === "CLUB_PRO") {
    return raw;
  }
  if (raw === "CLUB_ENTERPRISE") {
    return "CLUB_PRO";
  }
  return "CLUB_STARTER";
}

export function LoginView() {
  const locale = useLocale() as AppLocale;
  const dir = isRtlLocale(locale) ? "rtl" : "ltr";
  const router = useRouter();
  const pathname = usePathname();
  const tCommon = useTranslations("Common");
  const tAuth = useTranslations("Authentication");
  const tPricing = useTranslations("Pricing");
  const searchParams = useSearchParams();
  const { login, register, isAuthenticated, isHydrated } = useAuth();

  const initialQueryMode: AuthMode =
    searchParams.get("mode") === "register" ? "register" : "login";
  const initialQueryPlan = parsePlanParam(searchParams.get("plan"));
  const [modeOverride, setModeOverride] = React.useState<AuthMode | null>(null);
  const [planOverride, setPlanOverride] =
    React.useState<SelfServePlanCode | null>(null);
  const mode = modeOverride ?? initialQueryMode;
  const planCode = planOverride ?? initialQueryPlan;
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [fullName, setFullName] = React.useState("");
  const [clubName, setClubName] = React.useState("");
  const [preferredLocaleOverride, setPreferredLocaleOverride] =
    React.useState<AppLocale | null>(null);
  const preferredLocale = preferredLocaleOverride ?? locale;
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (isHydrated && isAuthenticated) {
      router.replace("/");
    }
  }, [isHydrated, isAuthenticated, router]);

  const handleLocaleSwitch = (nextLocale: AppLocale) => {
    if (nextLocale !== locale) {
      router.replace(pathname, { locale: nextLocale });
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setErrorMessage(null);

    if (!email.trim() || !email.includes("@")) {
      setErrorMessage(tAuth("errors.invalidEmail"));
      return;
    }

    if (mode === "register") {
      if (!fullName.trim() || !clubName.trim()) {
        setErrorMessage(tAuth("errors.requiredField"));
        return;
      }
      if (password.length < 8) {
        setErrorMessage(tAuth("errors.passwordTooShort"));
        return;
      }
    } else if (!password) {
      setErrorMessage(tAuth("errors.requiredField"));
      return;
    }

    setSubmitting(true);
    try {
      if (mode === "login") {
        await login({ email: email.trim(), password });
      } else {
        await register({
          email: email.trim(),
          password,
          fullName: fullName.trim(),
          clubName: clubName.trim(),
          preferredLocale,
          planCode,
        });
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage(tAuth("errors.generic"));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const briefingPoints = [
    {
      icon: ShieldCheck,
      title: tAuth("briefing.points.isolationTitle"),
      body: tAuth("briefing.points.isolationBody"),
      accent: "text-primary",
    },
    {
      icon: Database,
      title: tAuth("briefing.points.integrityTitle"),
      body: tAuth("briefing.points.integrityBody"),
      accent: "text-signal-cyan",
    },
    {
      icon: Languages,
      title: tAuth("briefing.points.multilingualTitle"),
      body: tAuth("briefing.points.multilingualBody"),
      accent: "text-signal-amber",
    },
  ];

  return (
    <div
      dir={dir}
      className="grid min-h-screen w-full grid-cols-1 bg-background text-foreground lg:grid-cols-12"
    >
      {/* Form Column */}
      <section className="flex flex-col justify-between p-6 sm:p-10 lg:col-span-6 lg:p-14">
        {/* Top Brand + Language Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-lg border border-border bg-card text-primary">
              <Radar className="size-5" />
            </div>
            <div className="flex flex-col">
              <span className="font-heading text-lg leading-none font-semibold tracking-tight text-foreground">
                {tCommon("brandName")}
                <span className="text-primary">{tCommon("brandSuffix")}</span>
              </span>
              <span className="mt-1 font-mono text-[10px] font-semibold tracking-widest text-muted-foreground uppercase">
                {tCommon("brandTagline")}
              </span>
            </div>
          </div>

          <div
            role="group"
            aria-label={tCommon("language")}
            className="flex items-center gap-1 rounded-md border border-border bg-secondary p-1"
          >
            <Globe className="ms-1.5 me-1 size-3.5 text-primary" />
            {routing.locales.map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => handleLocaleSwitch(code)}
                className={cn(
                  "rounded px-2 py-1 font-mono text-[11px] font-semibold transition-colors",
                  locale === code
                    ? "bg-card text-primary"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {tCommon(`languages.${code}`)}
              </button>
            ))}
          </div>
        </div>

        {/* Auth Card */}
        <div className="mx-auto my-8 w-full max-w-md space-y-6">
          <div className="space-y-2">
            <Badge
              variant="outline"
              className="inline-flex items-center gap-1.5 rounded border-primary/30 bg-primary/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-primary"
            >
              <span className="size-1.5 rounded-full bg-primary" />
              {tAuth("badge")}
            </Badge>

            <h1 className="font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              {mode === "login"
                ? tAuth("login.title")
                : tAuth("register.title")}
            </h1>
            <p className="text-sm text-muted-foreground">
              {mode === "login"
                ? tAuth("login.subtitle")
                : tAuth("register.subtitle")}
            </p>
          </div>

          {/* Mode Tabs */}
          <div className="grid grid-cols-2 gap-1 rounded-md border border-border bg-secondary p-1">
            <button
              type="button"
              onClick={() => {
                setModeOverride("login");
                setErrorMessage(null);
              }}
              className={cn(
                "rounded px-3 py-1.5 text-xs font-semibold transition-colors",
                mode === "login"
                  ? "bg-card text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {tAuth("tabs.login")}
            </button>
            <button
              type="button"
              onClick={() => {
                setModeOverride("register");
                setErrorMessage(null);
              }}
              className={cn(
                "rounded px-3 py-1.5 text-xs font-semibold transition-colors",
                mode === "register"
                  ? "bg-card text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {tAuth("tabs.register")}
            </button>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "register" && (
              <>
                <div className="space-y-1.5">
                  <label
                    htmlFor="fullName"
                    className="block text-xs font-medium text-foreground"
                  >
                    {tAuth("fields.fullName")}
                  </label>
                  <div className="relative flex items-center">
                    <User className="pointer-events-none absolute start-3 size-4 text-muted-foreground" />
                    <Input
                      id="fullName"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder={tAuth("fields.fullNamePlaceholder")}
                      required
                      className="h-10 rounded-md border-border bg-secondary ps-9 text-sm text-foreground placeholder:text-muted-foreground/60 focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="clubName"
                    className="block text-xs font-medium text-foreground"
                  >
                    {tAuth("fields.clubName")}
                  </label>
                  <div className="relative flex items-center">
                    <Building2 className="pointer-events-none absolute start-3 size-4 text-muted-foreground" />
                    <Input
                      id="clubName"
                      type="text"
                      value={clubName}
                      onChange={(e) => setClubName(e.target.value)}
                      placeholder={tAuth("fields.clubNamePlaceholder")}
                      required
                      className="h-10 rounded-md border-border bg-secondary ps-9 text-sm text-foreground placeholder:text-muted-foreground/60 focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="planCode"
                    className="block text-xs font-medium text-foreground"
                  >
                    {tAuth("fields.plan")}
                  </label>
                  <Select
                    value={planCode}
                    onValueChange={(value) =>
                      setPlanOverride(value as SelfServePlanCode)
                    }
                  >
                    <SelectTrigger
                      id="planCode"
                      className="h-10 w-full rounded-md border-border bg-secondary text-xs text-foreground"
                    >
                      <SelectValue>
                        {(() => {
                          const found = SELF_SERVE_PLANS.find(
                            (p) => p.code === planCode
                          );
                          return found
                            ? `${found.name} (€${found.price} ${tPricing("cards.perYear")})`
                            : planCode;
                        })()}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent className="border border-border-elevated bg-popover text-popover-foreground">
                      {SELF_SERVE_PLANS.map((p) => (
                        <SelectItem
                          key={p.code}
                          value={p.code}
                          className="text-xs"
                        >
                          {`${p.name} (€${p.price} ${tPricing("cards.perYear")})`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="email"
                className="block text-xs font-medium text-foreground"
              >
                {tAuth("fields.email")}
              </label>
              <div className="relative flex items-center">
                <Mail className="pointer-events-none absolute start-3 size-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={tAuth("fields.emailPlaceholder")}
                  required
                  className="h-10 rounded-md border-border bg-secondary ps-9 text-sm text-foreground placeholder:text-muted-foreground/60 focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="password"
                className="block text-xs font-medium text-foreground"
              >
                {tAuth("fields.password")}
              </label>
              <div className="relative flex items-center">
                <Lock className="pointer-events-none absolute start-3 size-4 text-muted-foreground" />
                <Input
                  id="password"
                  type="password"
                  autoComplete={
                    mode === "login" ? "current-password" : "new-password"
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={tAuth("fields.passwordPlaceholder")}
                  required
                  minLength={mode === "register" ? 8 : 1}
                  className="h-10 rounded-md border-border bg-secondary ps-9 text-sm text-foreground placeholder:text-muted-foreground/60 focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring"
                />
              </div>
            </div>

            {mode === "register" && (
              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-foreground">
                  {tAuth("fields.preferredLocale")}
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {routing.locales.map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setPreferredLocaleOverride(code)}
                      className={cn(
                        "rounded-md border px-3 py-2 text-xs font-medium transition-colors",
                        preferredLocale === code
                          ? "border-primary bg-primary/15 text-primary"
                          : "border-border bg-secondary text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {tCommon(`languages.${code}`)}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <Button
              type="submit"
              disabled={submitting}
              className="h-10 w-full rounded-md bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary/90"
            >
              {submitting
                ? mode === "login"
                  ? tAuth("login.submitting")
                  : tAuth("register.submitting")
                : mode === "login"
                  ? tAuth("login.submit")
                  : tAuth("register.submit")}
            </Button>
          </form>
        </div>

        <p className="font-mono text-[11px] text-muted-foreground">
          {tCommon("brandName")}
          {tCommon("brandSuffix")} • {tCommon("activeWindow")}
        </p>
      </section>

      {/* Right Intelligence Briefing Column */}
      <aside className="hidden flex-col justify-between border-s border-border bg-secondary p-12 lg:col-span-6 lg:flex">
        <div className="space-y-4">
          <p className="font-mono text-xs font-semibold tracking-widest text-primary uppercase">
            {tAuth("briefing.eyebrow")}
          </p>
          <h2 className="font-heading text-3xl leading-tight font-semibold tracking-tight text-foreground">
            {tAuth("briefing.headline")}
          </h2>
          <p className="max-w-lg text-sm leading-relaxed text-muted-foreground">
            {tAuth("briefing.description")}
          </p>
        </div>

        <div className="space-y-3">
          {briefingPoints.map((point) => {
            const Icon = point.icon;
            return (
              <div
                key={point.title}
                className="flex items-start gap-3.5 rounded-lg border border-border bg-card p-4"
              >
                <div className="flex size-9 shrink-0 items-center justify-center rounded-md border border-border bg-secondary">
                  <Icon className={`size-4 ${point.accent}`} />
                </div>
                <div className="space-y-1">
                  <h3 className="font-heading text-sm font-semibold text-foreground">
                    {point.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {point.body}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between border-t border-border pt-4 font-mono text-[11px] text-muted-foreground">
          <span>{tAuth("badge")}</span>
          <span className="text-primary">v1</span>
        </div>
      </aside>
    </div>
  );
}
