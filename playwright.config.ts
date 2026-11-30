import { defineConfig, devices } from '@playwright/test';
import { env } from './config/env';

export default defineConfig({
    testDir: './tests',
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 2 : 0,
    workers: process.env.CI ? 1 : undefined,
    reporter: process.env.CI
        ? [['github'], ['html', { open: 'never' }]]
        : [['list'], ['html', { open: 'on-failure' }]],
    use: {
        baseURL: env.appUrl,
        actionTimeout: 10_000,
        navigationTimeout: 15_000,
        trace: 'on',
        screenshot: 'on',
        video: 'on',
    },
    projects: [
        {
            name: 'ui',
            testDir: './tests/ui',
            use: { ...devices['Desktop Chrome'] },
        },
        {
            name: 'api',
            testDir: './tests/api',
            use: { baseURL: env.apiUrl },
        },
    ],
});
