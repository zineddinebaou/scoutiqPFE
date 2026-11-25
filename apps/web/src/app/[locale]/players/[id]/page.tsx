import { Suspense } from "react";
import { setRequestLocale } from "next-intl/server";
import { PlayerProfileView } from "@/components/players/PlayerProfileView";

async function PlayerProfileContent({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  setRequestLocale(locale);

  return <PlayerProfileView playerId={id} />;
}

export default function PlayerProfilePage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
          ...
        </div>
      }
    >
      <PlayerProfileContent params={params} />
    </Suspense>
  );
}
