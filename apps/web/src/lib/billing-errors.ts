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
    (payload.code === "PLAN_LIMIT_EXCEEDED" ||
      payload.code === "SUBSCRIPTION_LIMIT_REACHED") &&
    typeof payload.metric === "string"
  ) {
    return {
      code: payload.code,
      metric: payload.metric,
      currentUsage:
        typeof payload.currentUsage === "number" ? payload.currentUsage : 0,
      limit: typeof payload.limit === "number" ? payload.limit : 0,
      resetsAt: typeof payload.resetsAt === "string" ? payload.resetsAt : null,
      upgradeHint:
        typeof payload.upgradeHint === "string"
          ? payload.upgradeHint
          : undefined,
      message:
        typeof payload.message === "string" ? payload.message : err.message,
    };
  }
  return null;
}
