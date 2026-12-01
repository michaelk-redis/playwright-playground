import { test as base } from '@playwright/test';
import { logger } from '@helpers/logger';

export const test = base.extend<object, { logger: typeof logger }>({
    logger: [logger, { scope: 'worker' }],
});
