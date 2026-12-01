import type { Locator, Page } from '@playwright/test';
import { POLICIES_HEADING } from '@constants/policies';
import { ROUTES } from '@constants/routes';

export class PoliciesPage {
    readonly heading: Locator;

    constructor(private readonly page: Page) {
        this.heading = page.getByRole('heading', {
            name: POLICIES_HEADING,
            exact: true,
        });
    }

    async goto(): Promise<void> {
        await this.page.goto(ROUTES.policies);
    }
}
