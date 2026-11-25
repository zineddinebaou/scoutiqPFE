import { setRequestLocale } from "next-intl/server";
import { BillingDashboardView } from "@/components/billing/BillingDashboardView";

export default async function BillingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <BillingDashboardView />;
}
