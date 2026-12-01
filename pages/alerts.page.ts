import type { Locator, Page } from '@playwright/test';
import {
    ALERT_TEXT,
    type AlertAssignee,
    type AlertStatusLabel,
} from '@constants/alerts';

interface AlertRowFilters {
    status?: AlertStatusLabel;
    autoRemediate?: boolean;
    violation?: string;
}

export class AlertsPage {
    readonly emptyAlerts: Locator;
    readonly title: Locator;
    readonly status: Locator;
    readonly assignee: Locator;

    private readonly alertsTable: Locator;
    private readonly details: Locator;
    private readonly remediationSection: Locator;
    private readonly noteInput: Locator;
    private readonly remediateButton: Locator;
    private readonly commentInput: Locator;
    private readonly postCommentButton: Locator;

    constructor(private readonly page: Page) {
        this.emptyAlerts = page.getByText(ALERT_TEXT.empty, { exact: true });
        this.alertsTable = page.getByRole('table', { name: ALERT_TEXT.list });

        this.details = page.getByTestId('alert-details-drawer');
        this.title = this.details.getByRole('heading', { level: 2 });
        this.status = this.details.getByRole('button', {
            name: ALERT_TEXT.changeStatus,
        });
        this.assignee = this.details.getByRole('button', {
            name: ALERT_TEXT.assign,
        });
        this.remediationSection = this.details.getByRole('button', {
            name: /^Remediation\b/,
        });
        this.noteInput = this.details.getByRole('textbox', {
            name: ALERT_TEXT.remediationNote,
            exact: true,
        });
        this.remediateButton = this.details.getByRole('button', {
            name: ALERT_TEXT.remediate,
            exact: true,
        });
        this.commentInput = this.details.getByRole('textbox', {
            name: ALERT_TEXT.commentMessage,
            exact: true,
        });
        this.postCommentButton = this.details.getByRole('button', {
            name: ALERT_TEXT.postComment,
            exact: true,
        });
    }

    private alertRows(filters: AlertRowFilters): Locator {
        let rows = this.alertsTable.getByRole('row').filter({
            has: this.page.getByRole('cell'),
        });
        const { status, violation, autoRemediate } = filters;
        const cells = [status, violation];
        if (autoRemediate !== undefined)
            cells.push(
                autoRemediate
                    ? ALERT_TEXT.autoRemediateOn
                    : ALERT_TEXT.autoRemediateOff
            );
        for (const name of cells) {
            if (name) {
                rows = rows.filter({
                    has: this.page.getByRole('cell', { name, exact: true }),
                });
            }
        }
        return rows;
    }

    async openAnyAlert(filters: AlertRowFilters = {}): Promise<void> {
        // eslint-disable-next-line playwright/no-nth-methods -- Any matching alert is eligible.
        await this.alertRows(filters).first().click();
    }

    async openAlert(
        displayName: string,
        filters: AlertRowFilters = {}
    ): Promise<void> {
        await this.alertRows(filters)
            .getByText(displayName, { exact: true })
            .click();
    }

    async openRemediation(): Promise<void> {
        if (
            (await this.remediationSection.getAttribute('aria-expanded')) ===
            'false'
        ) {
            await this.remediationSection.click();
        }
    }

    async changeStatus(status: AlertStatusLabel): Promise<void> {
        await this.status.click();
        await this.details
            .getByRole('option', { name: status, exact: true })
            .click();
    }

    async assignTo(assignee: AlertAssignee): Promise<void> {
        await this.assignee.click();
        await this.details
            .getByRole('option', { name: assignee, exact: true })
            .click();
    }

    async remediate(note: string): Promise<void> {
        await this.openRemediation();
        await this.noteInput.fill(note);
        await this.remediateButton.click();
    }

    async postComment(message: string): Promise<void> {
        await this.commentInput.fill(message);
        await this.postCommentButton.click();
    }

    remediationNote(note: string): Locator {
        // eslint-disable-next-line playwright/no-raw-locators -- Saved notes are plain text blocks; the editable draft is a textarea.
        const savedNotes = this.details.locator('#section-remediation div');
        return savedNotes.and(this.details.getByText(note, { exact: true }));
    }

    comment(message: string): Locator {
        // eslint-disable-next-line playwright/no-raw-locators -- The comment panel has plain text records and a separate draft textarea.
        const savedComments = this.details.locator(
            '[id^="section-comments-"] div'
        );
        return savedComments.and(
            this.details.getByText(message, { exact: true })
        );
    }
}
