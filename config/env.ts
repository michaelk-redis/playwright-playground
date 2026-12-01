import path from 'node:path';
import dotenv from 'dotenv';

/** Which env file to load: `ENVIRONMENT=staging npx playwright test` reads env/.env.staging. */
export const environment = process.env.ENVIRONMENT ?? 'dev';

const envDirectory = path.resolve(__dirname, '..', 'env');
const envFile = path.join(envDirectory, `.env.${environment}`);
dotenv.config({
    path:
        environment === 'dev'
            ? [envFile, path.join(envDirectory, '.env')]
            : envFile,
    quiet: true,
});

function readRequired(name: string): string {
    const value = process.env[name];
    if (!value) {
        throw new Error(
            `Set ${name} in the shell or the local environment file.`
        );
    }
    return value;
}

function readUrl(name: string, localUrl: string): string {
    return (
        process.env[name] ||
        (environment === 'dev' ? localUrl : readRequired(name))
    );
}

export const env = {
    environment,
    appUrl: readUrl('APP_URL', 'http://localhost:3000'),
    apiUrl: readUrl('API_URL', 'http://localhost:8080'),
} as const;

export function getCredentials(): { username: string; password: string } {
    return {
        username: readRequired('APP_USERNAME'),
        password: readRequired('APP_PASSWORD'),
    };
}
