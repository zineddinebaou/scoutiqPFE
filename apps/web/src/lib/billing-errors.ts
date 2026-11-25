import { ApiError } from "@/lib/api-client";
import type { SubscriptionLimitErrorPayload } from "@/types/billing";

export function extractSubscriptionLimitError(
  err: unknown
): SubscriptionLimitErrorPayload | null {
  if (!(err instanceof ApiError) || err.status !== 403) {
    return null;
  }
  const details = err.details;
  if (!details || typeof details !== "object") {
    return null;
  }
  const payload = details as Partial<SubscriptionLimitErrorPayload>;
  if (
    payload.code === "SUBSCRIPTION_LIMIT_REACHED" &&
    typeof payload.metric === "string" &&
    typeof payload.currentUsage === "number" &&
    typeof payload.limit === "number"
  ) {
    return {
      code: "SUBSCRIPTION_LIMIT_REACHED",
      metric: payload.metric,
      currentUsage: payload.currentUsage,
      limit: payload.limit,
      resetsAt: typeof payload.resetsAt === "string" ? payload.resetsAt : null,
      message:
        typeof payload.message === "string" ? payload.message : err.message,
    };
  }
  return null;
}
