import { mergeTests, test as base } from '@playwright/test';

/**
 * The one module specs import `test` and `expect` from.
 * Each fixture file joins the merge as it is written, e.g.
 * `mergeTests(base, pages, api, data)`; no spec import changes.
 */
export const test = mergeTests(base);
export { expect } from '@playwright/test';
