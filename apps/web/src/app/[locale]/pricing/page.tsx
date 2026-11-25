import { Suspense } from "react";
import { setRequestLocale } from "next-intl/server";
import { PricingView } from "@/components/pricing/PricingView";

export default async function PricingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#0B111E] text-sm text-[#94A3B8]">
          ...
        </div>
      }
    >
      <PricingView />
    </Suspense>
  );
}
