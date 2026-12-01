import type { APIResponse } from '@playwright/test';
import { logger } from '@helpers/logger';

export class ApiResponseError extends Error {
    constructor(
        readonly endpoint: string,
        readonly status: number,
        readonly expectedStatus: number,
        readonly reason?: string
    ) {
        super(
            `${endpoint} returned HTTP ${status} (expected ${expectedStatus}).` +
                (reason ? ` ${reason}` : '')
        );
        this.name = ApiResponseError.name;
    }
}

async function readErrorReason(
    response: APIResponse
): Promise<string | undefined> {
    const body: unknown = await response.json().catch(() => undefined);
    if (
        typeof body === 'object' &&
        body !== null &&
        'error' in body &&
        typeof body.error === 'string'
    ) {
        return body.error;
    }
}

export async function readJson<T>(
    response: APIResponse,
    expectedStatus: number
): Promise<T> {
    try {
        const status = response.status();
        if (status !== expectedStatus) {
            const endpoint = new URL(response.url()).pathname;
            logger.error(
                `${endpoint} returned HTTP ${status} (expected ${expectedStatus}).`
            );
            throw new ApiResponseError(
                endpoint,
                status,
                expectedStatus,
                await readErrorReason(response)
            );
        }
        return (await response.json()) as T;
    } finally {
        await response.dispose();
    }
}
