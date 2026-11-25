import { Suspense } from "react";
import { setRequestLocale } from "next-intl/server";
import { LoginView } from "@/components/auth/LoginView";

export default async function LoginPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
          ...
        </div>
      }
    >
      <LoginView />
    </Suspense>
  );
}
