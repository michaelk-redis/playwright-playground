import type { Locator, Page } from '@playwright/test';
import { LOGIN_TEXT } from '@constants/auth';
import { ROUTES } from '@constants/routes';

export class LoginPage {
    private readonly username: Locator;
    private readonly password: Locator;
    private readonly signInButton: Locator;

    constructor(private readonly page: Page) {
        this.username = page.getByRole('textbox', {
            name: LOGIN_TEXT.email,
            exact: true,
        });
        this.password = page.getByLabel(LOGIN_TEXT.password, { exact: true });
        this.signInButton = page.getByRole('button', {
            name: LOGIN_TEXT.signIn,
            exact: true,
        });
    }

    async openFromHome(): Promise<void> {
        await this.page.goto(ROUTES.home);
    }

    async signIn(credentials: {
        username: string;
        password: string;
    }): Promise<void> {
        await this.fillCredential(this.username, credentials.username);
        await this.fillCredential(this.password, credentials.password);
        await this.signInButton.click();
    }

    private async fillCredential(field: Locator, value: string): Promise<void> {
        // fill(value) includes the value in Playwright's HTML report.
        await field.clear();
        await field.evaluate((input: HTMLInputElement, text) => {
            input.setRangeText(text, 0, input.value.length, 'end');
            input.dispatchEvent(new Event('input', { bubbles: true }));
        }, value);
    }
}
