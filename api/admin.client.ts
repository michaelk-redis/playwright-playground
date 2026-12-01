import type { APIRequestContext } from '@playwright/test';
import { ENDPOINTS } from '@constants/endpoints';
import { logger } from '@helpers/logger';
import { readJson } from './response';

export class AdminClient {
    constructor(private readonly request: APIRequestContext) {}

    async resetData(): Promise<void> {
        logger.info('Resetting test data through the API.');
        const response = await this.request.post(ENDPOINTS.resetData);
        const result = await readJson<{ success: boolean }>(response, 200);
        if (result?.success !== true)
            throw new Error('Reset Data did not report success.');
    }
}
