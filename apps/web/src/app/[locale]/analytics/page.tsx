import { setRequestLocale } from "next-intl/server";
import { DepartmentAnalyticsView } from "@/components/analytics/DepartmentAnalyticsView";

export default async function DepartmentAnalyticsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <DepartmentAnalyticsView />;
}
