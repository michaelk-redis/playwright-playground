# Playwright cheatsheet

Stack: Playwright Test + TypeScript (strict), ESLint, Prettier, dotenv.
Specs import `test` and `expect` from `@fixtures/index`, never from `@playwright/test` (lint enforces it).
URLs come from `env/.env.<ENVIRONMENT>` via `@config/env`. Routes and endpoints come from `@constants/...`.

## 1. Plan for any task

1. **Understand**: what must be true at the end? UI, API, or both? Ask when unclear.
2. **Explore** just enough: `playwright-cli` for the UI, Swagger/OpenAPI or the Network tab for the API.
3. **Pick the smallest slice** that proves the point; write it inline first.
4. **Run it**, then run it again (`--repeat-each`), then extract page objects, clients and constants.
5. **Add** negative and edge cases, then tags and reporting.
6. **Check** `typecheck`, `lint`, report. Say what is covered and what is not.

Flexible rules: green and small beats big and red; extract on the second use, not before; fix the cause of a
flaky test, never raise timeouts or retries to hide it.

## 2. Commands

```bash
npx playwright test                          # all projects (ui + api)
npx playwright test --project=ui
npx playwright test tests/ui/smoke.spec.ts   # one file
npx playwright test -g "login"               # by title; --grep @smoke by tag
npx playwright test --headed
npx playwright test --debug                  # inspector
npx playwright test --ui                     # watch mode with timeline
npx playwright test --repeat-each=5          # same tests 5 times (flakiness check)
npx playwright test --repeat-each=3 --workers=1   # serial: finds order dependence
npx playwright test --last-failed
npx playwright test --fail-on-flaky-tests
npx playwright show-report
npx playwright show-trace test-results/<dir>/trace.zip
npx playwright codegen $APP_URL              # record, then clean up the locators
ENVIRONMENT=staging npx playwright test     # reads env/.env.staging
```

### Explore with playwright-cli (skill in `.claude/skills/playwright-cli`)

```bash
playwright-cli open https://app.example.test   # opens a browser, prints a snapshot
playwright-cli snapshot                        # accessibility tree with refs e1, e2...
playwright-cli click e15
playwright-cli fill e5 "user@example.com" --submit
playwright-cli goto /checkout
playwright-cli close
```

A snapshot line `button "Add to cart" [ref=e15]` becomes `page.getByRole('button', { name: 'Add to cart' })`.
Refs (`e15`) are for the CLI only; never put them in a test.

## 3. Structure

| Folder                        | Holds                                           | File name                               |
| ----------------------------- | ----------------------------------------------- | --------------------------------------- |
| `tests/ui`, `tests/api`       | specs, one Playwright project each              | `<feature>.spec.ts`                     |
| `pages/`, `pages/components/` | page objects, reusable UI parts                 | `<name>.page.ts`, `<name>.component.ts` |
| `api/`                        | API client classes                              | `<resource>.client.ts`                  |
| `fixtures/`                   | `index.ts` entry + fixture files                | `<kind>.fixture.ts`                     |
| `helpers/`                    | plain functions (logger, masking, retry)        | `<topic>.ts`                            |
| `test-data/`                  | factories, curated sets                         | `<thing>.factory.ts`                    |
| `constants/`                  | routes, endpoints, messages, expected texts     | `<area>.ts`                             |
| `config/env.ts`               | the only `process.env` reader                   |                                         |
| `env/`                        | `.env.example` committed, `.env.<name>` ignored |                                         |

Aliases: `@pages/...`, `@api/...`, `@fixtures/...`, `@config/...`, `@constants/...`, `@test-data/...`, `@helpers/...`.

Dependency direction: specs -> fixtures -> pages / api -> helpers / constants / config.
Specs own `expect`; page objects expose locators and user-intent actions; clients return typed data.

Other layouts to know: by-feature (`tests/<feature>/x.ui.spec.ts`, projects split by suffix), by-area-type
(`tests/<area>/<type>/`, several apps in one repo), support folders under `src/` (update `paths` and lint globs).

### Constants (routes and endpoints never inline)

```ts
// constants/routes.ts
export const ROUTES = {
  home: '/',
  login: '/auth/login',
  cart: '/checkout',
  product: (id: string) => `/product/${id}`,
} as const;

// constants/endpoints.ts
export const ENDPOINTS = {
  login: '/users/login',
  orders: '/orders',
  order: (id: string) => `/orders/${id}`,
} as const;

// constants/messages.ts
export const MESSAGES = {
  invalidLogin: 'Invalid email or password',
} as const;
```

```ts
import { ROUTES } from '@constants/routes';
import { ENDPOINTS } from '@constants/endpoints';

await page.goto(ROUTES.login);
await expect(page).toHaveURL(new RegExp(`${ROUTES.cart}$`));
const res = await request.get(ENDPOINTS.order(order.id));
```

## 4. Locators

Priority (first that works wins):

1. `getByRole('button', { name: 'Save' })`: what users and screen readers see
2. `getByLabel('Email')`: form fields
3. `getByPlaceholder('Search')`: only when there is no label
4. `getByText('Order confirmed')`: static text; `{ exact: true }` avoids partial hits
5. `getByAltText`, `getByTitle`: images, icons
6. `getByTestId('cart-total')`: stable fallback; set `testIdAttribute` in config if the app uses another attribute
7. `locator('css')` / XPath: last resort; lint warns (`no-raw-locators`)

```ts
// Good
await page.getByRole('link', { name: 'Checkout' }).click();
await page.getByLabel('Email').fill(user.email);

// Bad: brittle (layout, index, generated class)
await page.locator('div.btn-primary:nth-child(3)').click();
await page.locator('//div[2]/span/a').click();
```

Scoping and filtering:

```ts
const row = page.getByRole('row').filter({ hasText: 'Order #1042' });
await row.getByRole('button', { name: 'Cancel' }).click();

const card = page
  .getByRole('listitem')
  .filter({ has: page.getByRole('heading', { name: 'Hammer' }) });
await card.getByRole('button', { name: 'Add to cart' }).click();
```

- **Strict mode**: a locator matching 2+ elements throws on actions. Narrow it (scope, `filter`, `exact`); use
  `.first()` only when any match is fine. Avoid `nth()`: order changes break tests.
- **Lists**: `await expect(items).toHaveCount(3)`; read all with `allTextContents()`.
- **iframes**: `page.frameLocator('#payment').getByLabel('Card number')`.
- **Shadow DOM**: role and text locators pierce open shadow roots.
- **Dialogs, new tabs**: `page.once('dialog', (d) => d.accept())`; `const popup = page.waitForEvent('popup')`.
- Locators are lazy and retry. Do not `count()` then act; assert with web-first matchers.

## 5. Assertions and waiting

```ts
await expect(page.getByRole('heading')).toHaveText('Dashboard'); // retries up to 5 s
await expect(page).toHaveURL(/\/dashboard$/);
await expect(locator).toBeVisible(); // also toBeEnabled, toHaveValue, toContainText, toHaveCount
await expect.poll(() => client.orderStatus(id)).toBe('shipped'); // poll any async value
await expect(async () => {
  const res = await request.get(ENDPOINTS.order(id));
  expect(res.status()).toBe(200);
}).toPass({ timeout: 15_000 }); // retry a block
```

- Web-first matchers (`await expect(locator)...`) wait; `expect(await locator.textContent())` does not.
- No `page.waitForTimeout()` (lint error). Wait for a condition: element state, URL, or a response.
- `expect.soft` collects all failures from one test.
- Wait for the API call a click triggers; create the promise before the click:

```ts
const responsePromise = page.waitForResponse(
  (r) => r.url().includes(ENDPOINTS.orders) && r.request().method() === 'POST',
);
await page.getByRole('button', { name: 'Place order' }).click();
expect((await responsePromise).status()).toBe(201);
```

## 6. Page objects and fixtures

```ts
// pages/login.page.ts
import type { Locator, Page } from '@playwright/test';
import { ROUTES } from '@constants/routes';

export class LoginPage {
  readonly email: Locator;
  readonly password: Locator;
  readonly submit: Locator;

  constructor(private readonly page: Page) {
    this.email = page.getByLabel('Email');
    this.password = page.getByLabel('Password');
    this.submit = page.getByRole('button', { name: 'Sign in' });
  }

  async goto(): Promise<void> {
    await this.page.goto(ROUTES.login);
  }

  async signIn(email: string, password: string): Promise<void> {
    await this.email.fill(email);
    await this.password.fill(password);
    await this.submit.click();
  }
}
```

```ts
// fixtures/pages.fixture.ts
import { test as base } from '@playwright/test';
import { LoginPage } from '@pages/login.page';

export const test = base.extend<{ loginPage: LoginPage }>({
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
});
```

```ts
// fixtures/index.ts: add each fixture file to the merge; no spec import changes
import { mergeTests, test as base } from '@playwright/test';
import { test as pages } from './pages.fixture';
export const test = mergeTests(base, pages);
export { expect } from '@playwright/test';
```

No `expect` inside page objects (exposing locators is fine); one class per page; methods are user intents
(`signIn`), not clicks (`clickButton`).

## 7. API testing

```ts
// api/orders.client.ts
import type { APIRequestContext, APIResponse } from '@playwright/test';
import { ENDPOINTS } from '@constants/endpoints';

export interface Order {
  id: string;
  sku: string;
  qty: number;
}

export class OrdersClient {
  constructor(private readonly request: APIRequestContext) {}

  create(data: Pick<Order, 'sku' | 'qty'>): Promise<APIResponse> {
    return this.request.post(ENDPOINTS.orders, { data });
  }
  get(id: string): Promise<APIResponse> {
    return this.request.get(ENDPOINTS.order(id));
  }
  delete(id: string): Promise<APIResponse> {
    return this.request.delete(ENDPOINTS.order(id));
  }
}
```

```ts
// tests/api/orders.spec.ts
import { test, expect } from '@fixtures/index';
import { OrdersClient, type Order } from '@api/orders.client';

test('create, read, delete', async ({ request }) => {
  const orders = new OrdersClient(request);

  const created = await orders.create({ sku: 'A1', qty: 2 });
  expect(created.status()).toBe(201);
  const order = (await created.json()) as Order;
  expect(order).toMatchObject({ sku: 'A1', qty: 2 });

  expect((await orders.get(order.id)).ok()).toBeTruthy();
  expect((await orders.delete(order.id)).status()).toBe(204);
  expect((await orders.get(order.id)).status()).toBe(404);
});
```

- The `request` fixture uses the `api` project `baseURL` (`API_URL`); pass relative paths from `ENDPOINTS`.
- Assert status, then body shape, then values; check headers when they matter.
- Per resource cover: create, read, update, delete, list (filter, sort, paging), validation errors (400/422),
  unauthenticated (401), forbidden (403), not found (404).
- Read the OpenAPI/Swagger doc first (`/docs`, `/swagger`, `openapi.json`) for endpoints, fields, status codes.
- Where the live API disagrees with the doc, keep the test red and add an annotation
  (`test.info().annotations.push({ type: 'contract-mismatch', description: '...' })`); do not skip silently.
- **API setup + UI verify**: create data by API (fast, isolated), assert it in the UI, clean up by API.

Token auth, wrapped once in a fixture:

```ts
const login = await request.post(ENDPOINTS.login, { data: { email, password } });
const { access_token } = (await login.json()) as { access_token: string };
const headers = { Authorization: `Bearer ${access_token}` };
```

## 8. Auth, data, tags

Reuse a UI session: add a `setup` project (`testMatch: /.*\.setup\.ts/`), list it in the `ui` project
`dependencies`, save `page.context().storageState({ path: 'playwright/.auth/customer.json' })` there, and set
`use: { storageState: 'playwright/.auth/customer.json' }` on `ui`. `playwright/.auth/` is gitignored.

- Each test creates its own data with unique values (`` `user-${Date.now()}@test.dev` ``); never depend on order.
- Clean up what you create (API delete in a fixture teardown or `afterEach`).
- Shared read-only data goes in `test-data/` or `constants/`.
- Tags, one per test: `test('checkout works', { tag: '@smoke' }, async ({ page }) => {})`; run with
  `--grep @smoke`. Suggested set: `@smoke @regression @e2e @api`.

## 9. Logging

Everything is logged, no levels. Log what the test did and saw, attached to the test so it lands in the report.

```ts
// helpers/logger.ts
import { test } from '@playwright/test';

/** Print and attach one line to the current test. */
export const log = (message: string): void => {
  const line = `${new Date().toISOString()} ${message}`;
  console.log(line);
  test.info().annotations.push({ type: 'log', description: line });
};

/** Attach a JSON body (request or response) to the report. */
export const logJson = async (name: string, body: unknown): Promise<void> => {
  await test.info().attach(name, {
    body: JSON.stringify(body, null, 2),
    contentType: 'application/json',
  });
};
```

```ts
const res = await orders.create(payload);
log(`POST ${ENDPOINTS.orders} -> ${res.status()}`);
await logJson('create order request', payload);
await logJson('create order response', await res.json());
```

- Wrap each logical action in `test.step('...')`: steps show as a tree in every reporter and in the trace.
- Log a failed API call's status and body before the `expect`, so the report shows why.
- Page console and errors: log from `page.on('console', ...)` and `page.on('pageerror', ...)`; put the
  listeners in a fixture so every test gets them.
- Mask secrets (`Authorization`, passwords, tokens) before logging. Traces still record `fill()` values and
  headers, so use demo accounts only.
- Config keeps `trace`, `screenshot` and `video` at `'on'` for now. Before a real or CI run use
  `retain-on-failure` / `only-on-failure`.

## 10. Reports

Built in: `list` in the terminal, `html` (`npx playwright show-report`), plus `json` and `junit`:

```ts
reporter: [
  ['list'],
  ['html', { open: 'never' }],
  ['json', { outputFile: 'test-results/results.json' }],
  ['junit', { outputFile: 'test-results/junit.xml' }],
],
```

### Allure (static HTML, runs locally, nothing to host)

```bash
npm i -D allure-playwright allure-commandline
```

```ts
reporter: [['list'], ['allure-playwright', { resultsDir: 'allure-results' }]],
```

```bash
npx playwright test
npx allure generate allure-results -o allure-report --clean
npx allure open allure-report
```

Add `allure-results/` and `allure-report/` to `.gitignore`. Steps, attachments (logs, traces, screenshots, video)
and tags show up; group tests with `allure.epic/feature/story` or `test.info().annotations`. Needs Java for
`allure-commandline`.

### ReportPortal (server, history and dashboards across runs)

```bash
npm i -D @reportportal/agent-js-playwright
```

```ts
reporter: [
  ['list'],
  [
    '@reportportal/agent-js-playwright',
    {
      endpoint: process.env.RP_ENDPOINT, // read via config/env.ts when you wire it in
      apiKey: process.env.RP_API_KEY,
      project: 'my-project',
      launch: 'playwright-run',
      attributes: [{ key: 'env', value: 'dev' }],
      includeTestSteps: true,
    },
  ],
],
```

Needs a running ReportPortal server and an API key (secret: env or CI variable, never committed). Pick Allure
when you need a readable report fast and offline; ReportPortal when the team wants trends and flaky history.
Confirm option names against the package README before use.

## 11. Debugging

HTML report -> trace (action list, DOM snapshots, network, console) -> screenshot and video. Reproduce with
`npx playwright test <file> --debug`. Flaky? Run `--repeat-each=5` with `--workers=1` and again with several
workers: the difference points to shared data or order dependence.

Pitfalls checklist:

- [ ] Missing `await` (lint catches floating promises)
- [ ] `test.only` left in
- [ ] Locator matches many elements (strict mode error)
- [ ] Value read once instead of a web-first matcher
- [ ] Tests depend on each other or on leftover data
- [ ] URL, route, endpoint or password hardcoded: use `@config/env` and `@constants/...`
- [ ] `npm run typecheck && npm run lint && npm run format:check` green
