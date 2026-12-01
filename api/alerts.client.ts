import type { APIRequestContext } from '@playwright/test';
import type { AlertStatus, RemediationOrigin } from '@constants/alerts';
import type { Severity } from '@constants/policies';
import { ENDPOINTS } from '@constants/endpoints';
import { readJson } from './response';

interface AlertComment {
    id: string;
    message: string;
}

export interface Alert {
    id: string;
    runId: string;
    policyId: string;
    assetId?: string;
    asset: { id: string };
    violationType: string;
    status: AlertStatus;
    severity: Severity;
    assignedTo?: { id: string; name: string } | null;
    remediationOrigin: RemediationOrigin;
    wasRemediated: boolean;
    policySnapshot?: { autoRemediate: boolean };
    evidence: { redetectedFrom?: string };
    comments: AlertComment[];
}

export type AlertFilters = Partial<
    Pick<Alert, 'runId' | 'policyId' | 'status' | 'severity'>
>;

export type AlertUpdate = Partial<Pick<Alert, 'status' | 'severity'>> & {
    assignedToId?: string | null;
};

export class AlertsClient {
    constructor(private readonly request: APIRequestContext) {}

    async list(filters: AlertFilters = {}): Promise<Alert[]> {
        const response = await this.request.get(ENDPOINTS.alerts, {
            params: filters,
        });
        return readJson(response, 200);
    }

    async get(id: string): Promise<Alert> {
        const response = await this.request.get(ENDPOINTS.alert(id));
        return readJson(response, 200);
    }

    async update(id: string, changes: AlertUpdate): Promise<Alert> {
        const response = await this.request.patch(ENDPOINTS.alert(id), {
            data: changes,
        });
        return readJson(response, 200);
    }

    async addComment(id: string, message: string): Promise<AlertComment> {
        const response = await this.request.post(ENDPOINTS.alertComments(id), {
            data: { message },
        });
        return readJson(response, 201);
    }
}
