import { setRequestLocale } from "next-intl/server";
import { ShortlistsView } from "@/components/shortlists/ShortlistsView";

export default async function ShortlistsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <ShortlistsView />;
}
