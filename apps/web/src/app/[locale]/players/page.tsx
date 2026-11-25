import { setRequestLocale } from "next-intl/server";
import { PlayersDatabaseView } from "@/components/players/PlayersDatabaseView";

export default async function PlayersPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <PlayersDatabaseView />;
}
