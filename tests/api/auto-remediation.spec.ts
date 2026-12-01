import assert from 'node:assert/strict';
import type { ScanRun, ScansClient } from '@api/scans.client';
import {
    AlertStatus,
    RemediationOrigin,
    REMEDIATION_VERIFICATION_COMMENT,
} from '@constants/alerts';
import { ScanStatus } from '@constants/scans';
import { test, expect } from '@fixtures/index';

async function runScan(scans: ScansClient): Promise<ScanRun> {
    const started = await scans.start();
    expect(started.status).toBe(ScanStatus.Running);
    let scan = started;
    await expect
        .poll(
            async () => {
                scan = await scans.get(started.id);
                return scan.status;
            },
            {
                timeout: 25_000,
                intervals: [1_000],
                message: `Scan ${started.id} should complete`,
            }
        )
        .toBe(ScanStatus.Completed);
    expect(scan.id).toBe(started.id);
    return scan;
}

test.describe('API auto-remediation and rescan', () => {
    test.describe.configure({ retries: 0 });

    test('a rescan does not recreate a resolved auto-remediated alert', async ({
        isolatedApi: { scans, alerts },
        logger,
    }) => {
        const alert =
            await test.step('Run a scan and find an alert with auto-remediation enabled', async () => {
                const scan = await runScan(scans);
                const candidates = await alerts.list({ runId: scan.id });
                const candidate = candidates.find(
                    ({ policySnapshot, status }) =>
                        policySnapshot?.autoRemediate &&
                        (status === AlertStatus.Open ||
                            status === AlertStatus.RemediationInProgress)
                );
                assert(
                    candidate,
                    `Scan ${scan.id} should produce an open or in-progress auto-remediation alert.`
                );
                expect(candidate.runId).toBe(scan.id);
                return candidate;
            });

        await test.step('Wait for auto-remediation and resolve the alert', async () => {
            await expect
                .poll(async () => (await alerts.get(alert.id)).status, {
                    timeout: 65_000,
                    intervals: [1_000, 2_000, 3_000],
                    message: `Auto-remediation of alert ${alert.id} should finish`,
                })
                .toBe(AlertStatus.AwaitingUserVerification);
            expect(await alerts.get(alert.id)).toMatchObject({
                remediationOrigin: RemediationOrigin.Auto,
                wasRemediated: true,
            });
            expect(
                await alerts.update(alert.id, { status: AlertStatus.Resolved })
            ).toMatchObject({
                id: alert.id,
                status: AlertStatus.Resolved,
            });
        });

        await test.step('Post and verify the resolution comment', async () => {
            const comment = await alerts.addComment(
                alert.id,
                REMEDIATION_VERIFICATION_COMMENT
            );
            expect(comment.message).toBe(REMEDIATION_VERIFICATION_COMMENT);
            expect((await alerts.get(alert.id)).comments).toContainEqual(
                expect.objectContaining({
                    id: comment.id,
                    message: REMEDIATION_VERIFICATION_COMMENT,
                })
            );
        });

        const rescan = await test.step('Run a second scan', async () => {
            const scan = await runScan(scans);
            expect(scan.id).not.toBe(alert.runId);
            return scan;
        });

        const rescanAlerts =
            await test.step('Verify that all alerts from the rescan were returned', async () => {
                const results = await alerts.list({ runId: rescan.id });
                expect(
                    rescan.alertsCreatedCount,
                    'The default policies should still create alerts'
                ).toBeGreaterThan(0);
                expect(results).toHaveLength(rescan.alertsCreatedCount);
                expect(new Set(results.map(({ id }) => id)).size).toBe(
                    rescan.alertsCreatedCount
                );
                expect(new Set(results.map(({ runId }) => runId))).toEqual(
                    new Set([rescan.id])
                );
                return results;
            });

        await test.step('Verify that the rescan found no duplicate of the resolved alert', () => {
            const originalAssetId = alert.assetId ?? alert.asset.id;
            logger.info(
                `Checking ${rescanAlerts.length} alerts from rescan ${rescan.id} for a duplicate of ${alert.id}.`
            );
            const duplicates = rescanAlerts
                .filter(
                    (candidate) =>
                        candidate.policyId === alert.policyId &&
                        (candidate.assetId ?? candidate.asset.id) ===
                            originalAssetId &&
                        candidate.violationType === alert.violationType
                )
                .map((candidate) => ({
                    id: candidate.id,
                    policyId: candidate.policyId,
                    assetId: candidate.assetId ?? candidate.asset.id,
                    violationType: candidate.violationType,
                    redetectedFrom: candidate.evidence.redetectedFrom,
                }));

            expect(
                duplicates,
                `Rescan ${rescan.id} should create no duplicate of resolved alert ${alert.id}`
            ).toEqual([]);
        });
    });
});
