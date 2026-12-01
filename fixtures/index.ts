import { mergeTests } from '@playwright/test';
import { test as api } from './api.fixture';
import { test as ui } from './isolated-page.fixture';

/**
 * The one module specs import `test` and `expect` from.
 * Add other fixture modules to this merge as they are needed.
 */
export const test = mergeTests(api, ui);
export { expect } from '@playwright/test';
