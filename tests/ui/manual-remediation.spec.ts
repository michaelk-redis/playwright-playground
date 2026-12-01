import {
    AlertAssignee,
    AlertStatusLabel,
    REMEDIATION_NOTE,
    REMEDIATION_VERIFICATION_COMMENT,
} from '@constants/alerts';
import { ScanStatusLabel } from '@constants/scans';
import { test, expect } from '@fixtures/index';

test.use({ trace: 'off', screenshot: 'off', video: 'off' });

test.describe('Manual remediation', () => {
    test('manually remediates an alert and verifies resolution', async ({
        page,
        isolatedPage: { scanActivityPage, portalShell, alertsPage },
    }) => {
        await test.step('Run a scan and find an open alert with Auto Remediate off', async () => {
            const id = await scanActivityPage.startScan();
            await expect(
                scanActivityPage.scanStatus(id, ScanStatusLabel.Completed)
            ).toBeVisible({
                timeout: 25_000,
            });
            await portalShell.openAlerts();
            await alertsPage.openAnyAlert({
                status: AlertStatusLabel.Open,
                autoRemediate: false,
            });
        });

        await test.step('Move the alert to In Progress and assign Security Analyst', async () => {
            await alertsPage.changeStatus(AlertStatusLabel.InProgress);
            await expect(alertsPage.status).toHaveText(
                AlertStatusLabel.InProgress
            );
            await alertsPage.assignTo(AlertAssignee.SecurityAnalyst);
            await expect(alertsPage.assignee).toHaveText(
                AlertAssignee.SecurityAnalyst
            );
        });

        await test.step('Add a remediation note and wait for verification', async () => {
            await alertsPage.remediate(REMEDIATION_NOTE);
            await expect(alertsPage.status).toHaveText(
                AlertStatusLabel.AwaitingUserVerification,
                {
                    timeout: 65_000,
                }
            );
            await alertsPage.openRemediation();
            await expect(
                alertsPage.remediationNote(REMEDIATION_NOTE)
            ).toBeVisible();
        });

        await test.step('Resolve the alert and post the verification comment', async () => {
            await alertsPage.changeStatus(AlertStatusLabel.Resolved);
            await expect(alertsPage.status).toHaveText(
                AlertStatusLabel.Resolved
            );
            await alertsPage.postComment(REMEDIATION_VERIFICATION_COMMENT);
            await expect(
                alertsPage.comment(REMEDIATION_VERIFICATION_COMMENT)
            ).toBeVisible();
        });

        await test.step('Reopen the resolved alert and verify its saved note and comment', async () => {
            const displayName = await alertsPage.title.innerText();
            await page.reload();
            await alertsPage.openAlert(displayName, {
                status: AlertStatusLabel.Resolved,
            });
            await expect(alertsPage.status).toHaveText(
                AlertStatusLabel.Resolved
            );
            await expect(
                alertsPage.comment(REMEDIATION_VERIFICATION_COMMENT)
            ).toBeVisible();
            await alertsPage.openRemediation();
            await expect(
                alertsPage.remediationNote(REMEDIATION_NOTE)
            ).toBeVisible();
        });
    });
});
