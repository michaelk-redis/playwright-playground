import { AlertsPage } from '@pages/alerts.page';
import { PortalShell } from '@pages/components/portal-shell.component';
import { LoginPage } from '@pages/login.page';
import { PoliciesPage } from '@pages/policies.page';
import { ScanActivityPage } from '@pages/scan-activity.page';
import { test as base } from './logger.fixture';

export const test = base.extend<{
    loginPage: LoginPage;
    policiesPage: PoliciesPage;
    scanActivityPage: ScanActivityPage;
    alertsPage: AlertsPage;
    portalShell: PortalShell;
}>({
    loginPage: async ({ page }, use) => {
        await use(new LoginPage(page));
    },
    policiesPage: async ({ page }, use) => {
        await use(new PoliciesPage(page));
    },
    scanActivityPage: async ({ page }, use) => {
        await use(new ScanActivityPage(page));
    },
    alertsPage: async ({ page }, use) => {
        await use(new AlertsPage(page));
    },
    portalShell: async ({ page }, use) => {
        await use(new PortalShell(page));
    },
});
