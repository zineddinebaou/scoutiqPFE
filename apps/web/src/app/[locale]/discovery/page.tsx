import { setRequestLocale } from "next-intl/server";
import { DiscoveryView } from "@/components/discovery/DiscoveryView";

export default async function DiscoveryPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <DiscoveryView />;
}
