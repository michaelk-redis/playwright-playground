import { chmod, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { authStatePath } from '@config/auth-state';
import { getCredentials } from '@config/env';
import { ROUTES } from '@constants/routes';
import { test, expect } from '@fixtures/index';

test.describe('DSPM sign-in', () => {
    test('sign in opens Security Policies and saves the UI session', async ({
        page,
        loginPage,
        policiesPage,
        logger,
    }) => {
        try {
            await loginPage.openFromHome();
            await expect(page).toHaveURL(ROUTES.login);
            await loginPage.signIn(getCredentials());
            // A failed matcher on the login form can attach the filled inputs.
            await page.waitForURL(ROUTES.policies);
            await expect(policiesPage.heading).toBeVisible();

            await mkdir(path.dirname(authStatePath), {
                recursive: true,
                mode: 0o700,
            });
            await page.context().storageState({ path: authStatePath });
            await chmod(authStatePath, 0o600);
            logger.info('Saved the UI session for the browser tests.');
        } finally {
            // A failed sign-in can leave the credentials in the form snapshot.
            await page.close();
        }
    });
});
