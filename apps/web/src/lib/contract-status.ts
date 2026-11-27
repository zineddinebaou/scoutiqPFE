export type ContractStatusBadgeType = "FREE_AGENT" | "EXPIRING_6M" | "ACTIVE";

const SIX_MONTHS_MS = 180 * 24 * 60 * 60 * 1000;

/**
 * Classifies a player's contract expiry timestamp relative to now:
 * - `FREE_AGENT`: null or in the past (`<= now`)
 * - `EXPIRING_6M`: active and expiring within 180 days (`<= now + 180d`)
 * - `ACTIVE`: expiring after 180 days
 */
export function getContractStatus(
  contractExpiresAt: string | null | undefined,
  referenceNowMs: number = Date.now()
): ContractStatusBadgeType {
  if (!contractExpiresAt) {
    return "FREE_AGENT";
  }
  const timestamp = new Date(contractExpiresAt).getTime();
  if (Number.isNaN(timestamp) || timestamp <= referenceNowMs) {
    return "FREE_AGENT";
  }
  if (timestamp <= referenceNowMs + SIX_MONTHS_MS) {
    return "EXPIRING_6M";
  }
  return "ACTIVE";
}

/**
 * Formats an ISO contract expiry date cleanly in the active locale.
 */
export function formatContractDate(
  contractExpiresAt: string | null | undefined,
  locale: string
): string | null {
  if (!contractExpiresAt) return null;
  const date = new Date(contractExpiresAt);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date);
}
