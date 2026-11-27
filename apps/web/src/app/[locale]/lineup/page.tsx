import { setRequestLocale } from "next-intl/server";
import { TacticalLineupView } from "@/components/lineup/TacticalLineupView";

export default async function TacticalLineupPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <TacticalLineupView />;
}
