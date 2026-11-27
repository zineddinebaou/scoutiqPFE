import * as React from "react";
import { LiveScorecardView } from "@/components/live-scout/LiveScorecardView";

export default function LiveScoutPage() {
  return (
    <React.Suspense fallback={null}>
      <LiveScorecardView />
    </React.Suspense>
  );
}
