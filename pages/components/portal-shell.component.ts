import type { Locator, Page } from '@playwright/test';
import { PORTAL_TEXT } from '@constants/portal';
import { SCAN_TEXT } from '@constants/scans';
import { logger } from '@helpers/logger';

export class PortalShell {
    private readonly scanActivityLink: Locator;
    private readonly alertsLink: Locator;
    private readonly resetButton: Locator;
    private readonly resetConfirmation: Locator;
    private readonly confirmResetButton: Locator;

    constructor(private readonly page: Page) {
        const navigation = page.getByRole('navigation', {
            name: PORTAL_TEXT.navigation,
        });
        this.scanActivityLink = navigation.getByRole('link', {
            name: SCAN_TEXT.activity,
            exact: true,
        });
        this.alertsLink = navigation.getByRole('link', {
            name: PORTAL_TEXT.alerts,
            exact: true,
        });

        this.resetButton = page
            .getByRole('banner')
            .getByRole('button', { name: PORTAL_TEXT.reset, exact: true });
        const resetDialog = page.getByRole('dialog', {
            name: PORTAL_TEXT.resetDialog,
        });
        this.resetConfirmation = resetDialog.getByRole('textbox', {
            name: PORTAL_TEXT.resetPrompt,
        });
        this.confirmResetButton = resetDialog.getByRole('button', {
            name: PORTAL_TEXT.reset,
            exact: true,
        });
    }

    async openScanActivity(): Promise<void> {
        await this.scanActivityLink.click();
    }

    async openAlerts(): Promise<void> {
        await this.alertsLink.click();
    }

    async resetData(): Promise<void> {
        logger.info('Resetting test data through the UI.');
        await this.resetButton.click();
        await this.resetConfirmation.fill(PORTAL_TEXT.resetConfirmation);
        await Promise.all([
            this.page.waitForEvent('load'),
            this.confirmResetButton.click(),
        ]);
    }
}
