import { setRequestLocale } from "next-intl/server";
import { RootEntryGate } from "@/components/landing/RootEntryGate";

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <RootEntryGate />;
}
