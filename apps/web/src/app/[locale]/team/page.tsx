import { setRequestLocale } from "next-intl/server";
import { TeamManagementView } from "@/components/team/TeamManagementView";

export default async function TeamPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <TeamManagementView />;
}
