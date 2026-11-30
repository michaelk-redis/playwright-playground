import { test, expect } from '@fixtures/index';

test.describe('Home page', () => {
    test('home page has a title', async ({ page }) => {
        await page.goto('/');
        await expect(page).toHaveTitle(/Playwright/);
    });
});
