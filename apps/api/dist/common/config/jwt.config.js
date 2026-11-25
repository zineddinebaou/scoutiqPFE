import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
export function getJwtSecret() {
    if (!process.env.JWT_SECRET) {
        const envPath = resolve(import.meta.dirname, '../../../.env');
        if (existsSync(envPath)) {
            process.loadEnvFile(envPath);
        }
    }
    const secret = process.env.JWT_SECRET;
    if (!secret || secret.trim().length < 16) {
        throw new Error('JWT_SECRET environment variable must be configured with at least 16 characters.');
    }
    return secret;
}
export function getJwtExpiresIn() {
    return process.env.JWT_EXPIRES_IN ?? '7d';
}
//# sourceMappingURL=jwt.config.js.map