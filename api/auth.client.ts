import type { APIRequestContext } from '@playwright/test';
import { ENDPOINTS } from '@constants/endpoints';
import { readJson } from './response';

interface LoginSession {
    token: string;
    user: { id: string; displayName: string; role: string };
}

export class AuthClient {
    constructor(private readonly request: APIRequestContext) {}

    async login(credentials: {
        username: string;
        password: string;
    }): Promise<LoginSession> {
        const response = await this.request.post(ENDPOINTS.login, {
            data: credentials,
            maxRedirects: 0,
            timeout: 10_000,
        });
        const session = await readJson<LoginSession>(response, 200);

        if (
            typeof session?.token !== 'string' ||
            !session.token.trim() ||
            typeof session.user?.id !== 'string' ||
            typeof session.user.displayName !== 'string' ||
            typeof session.user.role !== 'string'
        ) {
            throw new Error('Login did not return a valid token and user.');
        }
        return session;
    }
}
