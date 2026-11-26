import { setRequestLocale } from "next-intl/server";
import { MatchLogsView } from "@/components/match-logs/MatchLogsView";

export default async function MatchLogsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <MatchLogsView />;
}
