import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';

/** Which env file to load: `ENVIRONMENT=staging npx playwright test` reads env/.env.staging. */
export const environment = process.env.ENVIRONMENT ?? 'dev';

const envFile = path.resolve(__dirname, '..', 'env', `.env.${environment}`);
dotenv.config({ path: envFile, quiet: true });

const REQUIRED = ['APP_URL', 'API_URL'] as const;
type RequiredKey = (typeof REQUIRED)[number];

const missing = REQUIRED.filter((key) => !process.env[key]);
if (missing.length > 0) {
    throw new Error(
        `Missing environment variables: ${missing.join(', ')}.\n` +
            `  Looked in: ${fs.existsSync(envFile) ? envFile : `${envFile} (file not found)`} and the shell.\n` +
            `  Fix: copy env/.env.example to env/.env.${environment} and fill it in, or export the variables.`
    );
}

const read = (key: RequiredKey): string => process.env[key] as string;

/** Typed, validated environment values. Read these instead of process.env. */
export const env = {
    environment,
    appUrl: read('APP_URL'),
    apiUrl: read('API_URL'),
} as const;
