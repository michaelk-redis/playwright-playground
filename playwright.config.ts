import { defineConfig, devices } from '@playwright/test';
import { authStatePath } from './config/auth-state';
import { env } from './config/env';

export default defineConfig({
    testDir: './tests',
    timeout: 120_000,
    expect: { timeout: 10_000 },
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 2 : 0,
    // Both remediation tests reset the same database.
    workers: 1,
    reporter: process.env.CI
        ? [['github'], ['html', { open: 'never' }]]
        : [['list'], ['html', { open: 'never' }]],
    use: {
        baseURL: env.appUrl,
        actionTimeout: 10_000,
        navigationTimeout: 15_000,
        trace: 'retain-on-failure',
        screenshot: 'only-on-failure',
        video: 'retain-on-failure',
    },
    projects: [
        {
            name: 'login',
            testDir: './tests/setup',
            testMatch: '**/*.setup.ts',
            use: {
                ...devices['Desktop Chrome'],
                trace: 'off',
                screenshot: 'off',
                video: 'off',
            },
        },
        {
            name: 'ui',
            testDir: './tests/ui',
            dependencies: ['login'],
            use: { ...devices['Desktop Chrome'], storageState: authStatePath },
        },
        {
            name: 'api',
            testDir: './tests/api',
            use: { baseURL: env.apiUrl, trace: 'off' },
        },
    ],
});
