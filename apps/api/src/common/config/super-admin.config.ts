export function parseSuperAdminEmails(
  raw = process.env.SUPER_ADMIN_EMAILS ?? '',
): Set<string> {
  return new Set(
    raw
      .split(',')
      .map((entry) => entry.trim().toLowerCase())
      .filter(Boolean),
  );
}

export function isSuperAdminEmail(email?: string | null): boolean {
  if (!email) {
    return false;
  }
  return parseSuperAdminEmails().has(email.trim().toLowerCase());
}
