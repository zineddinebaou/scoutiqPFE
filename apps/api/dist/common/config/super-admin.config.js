export function parseSuperAdminEmails(raw = process.env.SUPER_ADMIN_EMAILS ?? '') {
    return new Set(raw
        .split(',')
        .map((entry) => entry.trim().toLowerCase())
        .filter(Boolean));
}
export function isSuperAdminEmail(email) {
    if (!email) {
        return false;
    }
    return parseSuperAdminEmails().has(email.trim().toLowerCase());
}
//# sourceMappingURL=super-admin.config.js.map