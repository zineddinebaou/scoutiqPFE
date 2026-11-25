import { setRequestLocale } from "next-intl/server";
import { AssistantChatView } from "@/components/assistant/AssistantChatView";

export default async function AssistantPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <AssistantChatView />;
}
