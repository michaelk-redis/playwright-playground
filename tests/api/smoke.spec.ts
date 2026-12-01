import { API_ERROR, API_HEALTH } from '@constants/api';
import { CloudProvider, Severity, SEVERITY_LABEL } from '@constants/policies';
import { ENDPOINTS } from '@constants/endpoints';
import { test, expect } from '@fixtures/index';

test.describe('DSPM API smoke', () => {
    test('reports that the API is healthy', async ({ request }) => {
        const response = await request.get(ENDPOINTS.health);
        expect(response.status()).toBe(200);

        const body: unknown = await response.json();
        expect(body).toMatchObject({
            ...API_HEALTH,
            timestamp: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T.*Z$/),
        });
    });

    test('requires sign-in to read policy config', async ({ request }) => {
        const response = await request.get(ENDPOINTS.policyConfig);
        expect(response.status()).toBe(401);

        const body: unknown = await response.json();
        expect(body).toEqual({ error: API_ERROR.authorizationHeaderRequired });
    });

    test('returns policy config for a signed-in user', async ({
        authenticatedRequest,
    }) => {
        const response = await authenticatedRequest.get(ENDPOINTS.policyConfig);
        expect(response.status()).toBe(200);

        const body: unknown = await response.json();
        expect(body).toMatchObject({
            assets: {
                cloudProviders: expect.arrayContaining([CloudProvider.Aws]),
            },
            enums: { severities: expect.arrayContaining([Severity.High]) },
            labels: {
                severities: { [Severity.High]: SEVERITY_LABEL[Severity.High] },
            },
        });
    });
});
