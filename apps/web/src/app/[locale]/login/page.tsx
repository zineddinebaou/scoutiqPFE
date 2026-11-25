import { setRequestLocale } from "next-intl/server";
import { LoginView } from "@/components/auth/LoginView";

export default async function LoginPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <LoginView />;
}
