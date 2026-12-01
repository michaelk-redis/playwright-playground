import { expect, type APIRequestContext } from '@playwright/test';
import { AdminClient } from '@api/admin.client';
import { AlertsClient } from '@api/alerts.client';
import { AuthClient } from '@api/auth.client';
import { withRequestLogging } from '@api/logged-request';
import { ScansClient } from '@api/scans.client';
import { env, getCredentials } from '@config/env';
import { ADMIN_ROLE } from '@constants/auth';
import { test as base } from './logger.fixture';

interface IsolatedApi {
    scans: ScansClient;
    alerts: AlertsClient;
}

export const test = base.extend<
    {
        authenticatedRequest: APIRequestContext;
        scans: ScansClient;
        alerts: AlertsClient;
        admin: AdminClient;
        isolatedApi: IsolatedApi;
    },
    { apiToken: string }
>({
    request: async ({ request, baseURL }, use) => {
        await use(withRequestLogging(request, baseURL));
    },

    apiToken: [
        async ({ playwright, logger }, use): Promise<void> => {
            const loginRequest = await playwright.request.newContext({
                baseURL: env.apiUrl,
            });
            let token: string;
            try {
                const auth = new AuthClient(
                    withRequestLogging(loginRequest, env.apiUrl)
                );
                const session = await auth.login(getCredentials());
                expect(session.user.role).toBe(ADMIN_ROLE);
                token = session.token;
                logger.info('Authenticated the API worker.');
            } finally {
                await loginRequest.dispose();
            }
            await use(token);
        },
        { scope: 'worker' },
    ],

    authenticatedRequest: async ({ playwright, apiToken }, use) => {
        const context = await playwright.request.newContext({
            baseURL: env.apiUrl,
            extraHTTPHeaders: { Authorization: `Bearer ${apiToken}` },
            maxRedirects: 0,
            timeout: 10_000,
        });
        try {
            await use(withRequestLogging(context, env.apiUrl));
        } finally {
            await context.dispose();
        }
    },

    scans: async ({ authenticatedRequest }, use) => {
        await use(new ScansClient(authenticatedRequest));
    },

    alerts: async ({ authenticatedRequest }, use) => {
        await use(new AlertsClient(authenticatedRequest));
    },

    admin: async ({ authenticatedRequest }, use) => {
        await use(new AdminClient(authenticatedRequest));
    },

    isolatedApi: async ({ admin, scans, alerts }, use) => {
        await base.step(
            'Reset Data to start with the default policies and an empty scan history',
            async () => {
                await admin.resetData();
            }
        );

        await use({ scans, alerts });

        await base.step(
            'Reset Data and verify scan and alert cleanup',
            async () => {
                await admin.resetData();
                const [scanList, alertList] = await Promise.all([
                    scans.list(),
                    alerts.list(),
                ]);
                expect(scanList).toEqual([]);
                expect(alertList).toEqual([]);
            }
        );
    },
});
