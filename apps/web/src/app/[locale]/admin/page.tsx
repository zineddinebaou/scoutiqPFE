import { setRequestLocale } from "next-intl/server";
import { AdminDashboardView } from "@/components/admin/AdminDashboardView";

export default async function AdminPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <AdminDashboardView />;
}
