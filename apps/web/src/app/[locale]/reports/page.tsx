import { setRequestLocale } from "next-intl/server";
import { ReportsArchiveView } from "@/components/reports/ReportsArchiveView";

export default async function ReportsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <ReportsArchiveView />;
}
