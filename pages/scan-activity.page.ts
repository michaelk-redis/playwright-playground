import type { Locator, Page } from '@playwright/test';
import { SCAN_TEXT, type ScanStatusLabel } from '@constants/scans';
import { ENDPOINTS } from '@constants/endpoints';
import { logger } from '@helpers/logger';

export class ScanActivityPage {
    readonly heading: Locator;
    readonly emptyHistory: Locator;
    private readonly startScanButton: Locator;

    constructor(private readonly page: Page) {
        this.heading = page.getByRole('heading', {
            name: SCAN_TEXT.activity,
            exact: true,
        });
        this.emptyHistory = page.getByText(SCAN_TEXT.emptyHistory, {
            exact: true,
        });
        this.startScanButton = page.getByRole('button', {
            name: SCAN_TEXT.start,
            exact: true,
        });
    }

    async startScan(): Promise<string> {
        const [response] = await Promise.all([
            this.page.waitForResponse(
                (response) =>
                    new URL(response.url()).pathname === ENDPOINTS.scans &&
                    response.request().method() === 'POST'
            ),
            this.startScanButton.click(),
        ]);
        if (!response.ok()) {
            throw new Error(
                `Starting a scan returned HTTP ${response.status()}.`
            );
        }
        const scan = (await response.json()) as { id?: unknown } | null;
        if (typeof scan?.id !== 'string' || !scan.id) {
            throw new Error('Starting a scan returned no scan ID.');
        }
        logger.info(`Started scan ${scan.id} through the UI.`);
        return scan.id;
    }

    scanStatus(id: string, status: ScanStatusLabel): Locator {
        return this.page
            .getByRole('table')
            .getByRole('row')
            .filter({
                has: this.page.getByRole('cell', { name: id, exact: true }),
            })
            .getByRole('cell', { name: status, exact: true });
    }
}
