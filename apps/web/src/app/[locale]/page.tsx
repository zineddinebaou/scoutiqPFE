import { setRequestLocale } from "next-intl/server";
import { DashboardView } from "@/components/dashboard/DashboardView";
import { MOCK_DASHBOARD_SNAPSHOT } from "@/data/mockDashboard";

export default async function DashboardPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <DashboardView snapshot={MOCK_DASHBOARD_SNAPSHOT} />;
}
