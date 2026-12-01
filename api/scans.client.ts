import type { APIRequestContext } from '@playwright/test';
import type { ScanStatus } from '@constants/scans';
import { ENDPOINTS } from '@constants/endpoints';
import { logger } from '@helpers/logger';
import { readJson } from './response';

export interface ScanRun {
    id: string;
    status: ScanStatus;
    alertsCreatedCount: number;
}

export class ScansClient {
    constructor(private readonly request: APIRequestContext) {}

    async start(): Promise<ScanRun> {
        const response = await this.request.post(ENDPOINTS.scans);
        const scan = await readJson<ScanRun>(response, 201);
        logger.info(`Started scan ${scan.id} through the API.`);
        return scan;
    }

    async get(id: string): Promise<ScanRun> {
        const response = await this.request.get(ENDPOINTS.scan(id));
        return readJson(response, 200);
    }

    async list(): Promise<ScanRun[]> {
        const response = await this.request.get(ENDPOINTS.scans);
        return readJson(response, 200);
    }
}
