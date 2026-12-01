import { randomUUID } from 'node:crypto';
import { ApiResponseError } from '@api/response';
import { API_ERROR } from '@constants/api';
import { Severity } from '@constants/policies';
import { ENDPOINTS } from '@constants/endpoints';
import { test, expect } from '@fixtures/index';

test.describe('Alert updates', () => {
    test('reports why an update to a missing alert failed', async ({
        alerts,
    }) => {
        const id = randomUUID();

        await expect(
            alerts.update(id, { severity: Severity.High })
        ).rejects.toMatchObject({
            name: ApiResponseError.name,
            endpoint: ENDPOINTS.alert(id),
            status: 404,
            reason: API_ERROR.alertNotFound,
        });
    });
});
