import { setRequestLocale } from "next-intl/server";
import { AssignmentsView } from "@/components/assignments/AssignmentsView";

export default async function AssignmentsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <AssignmentsView />;
}
