import { Suspense } from "react";
import { setRequestLocale } from "next-intl/server";
import { PlayerComparisonView } from "@/components/compare/PlayerComparisonView";

export default async function ComparePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
          ...
        </div>
      }
    >
      <PlayerComparisonView />
    </Suspense>
  );
}
