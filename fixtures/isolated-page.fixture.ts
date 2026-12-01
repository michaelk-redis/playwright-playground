import { expect } from '@playwright/test';
import { ROUTES } from '@constants/routes';
import type { AlertsPage } from '@pages/alerts.page';
import type { PortalShell } from '@pages/components/portal-shell.component';
import type { ScanActivityPage } from '@pages/scan-activity.page';
import { test as base } from './pages.fixture';

interface IsolatedPages {
    alertsPage: AlertsPage;
    portalShell: PortalShell;
    scanActivityPage: ScanActivityPage;
}

export const test = base.extend<{ isolatedPage: IsolatedPages }>({
    isolatedPage: async (
        { page, policiesPage, portalShell, scanActivityPage, alertsPage },
        use
    ) => {
        await base.step(
            'Reset data and open the empty scan history',
            async () => {
                await policiesPage.goto();
                await expect(page).toHaveURL(ROUTES.policies);
                await portalShell.resetData();
                await portalShell.openScanActivity();
                await expect(scanActivityPage.heading).toBeVisible();
                await expect(scanActivityPage.emptyHistory).toBeVisible();
            }
        );

        await use({ alertsPage, portalShell, scanActivityPage });

        await base.step(
            'Reset data and check that scans and alerts are empty',
            async () => {
                await policiesPage.goto();
                await portalShell.resetData();
                await portalShell.openScanActivity();
                await expect(scanActivityPage.emptyHistory).toBeVisible();
                await portalShell.openAlerts();
                await expect(alertsPage.emptyAlerts).toBeVisible();
            }
        );
    },
});
