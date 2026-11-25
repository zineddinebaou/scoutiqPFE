import { setRequestLocale } from "next-intl/server";
import { PipelineBoardView } from "@/components/pipeline/PipelineBoardView";

export default async function PipelinePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <PipelineBoardView />;
}
