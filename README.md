# DSPM Portal Playwright tests

This suite tests two alert workflows in the supplied DSPM portal. A Chromium test takes an alert through manual remediation. A REST API test resolves an automatically remediated alert, runs a second scan, and checks whether the same issue returns.

**Expected result on the supplied app: 6 passed, 1 failed.** The assignment app deliberately creates a duplicate alert. Only the final duplicate check in the API rescan test should fail. The six passes include the browser login setup.

## Set up the project

Run the commands below from the root of this repository.

1. Install Node.js 22.13 or later in the 22.x series, or Node.js 24 or later, with npm. Start Docker with Docker Compose v2 or later.
2. Extract the application ZIP supplied with the assignment into this directory. Check that `platform-home-assignment/docker-compose.yml` exists. The reviewer needs this ZIP as well as the test repository.
3. Install the test dependencies. Chromium is needed for the UI tests.

   ```sh
   npm ci
   npx playwright install chromium
   ```

4. Create `env/.env.dev` and replace both placeholders with the login values from the assignment PDF. Git ignores this file. You can also set the variables in your shell, which takes priority over the file.

   ```dotenv
   APP_USERNAME=<username from the PDF>
   APP_PASSWORD=<password from the PDF>
   ```

## Start and stop the application

```sh
docker compose -f platform-home-assignment/docker-compose.yml up -d --wait
curl -fsS http://localhost:8080/api/health
```

Compose builds the web and API images on the first run and starts both services. Open the [portal](http://localhost:3000) to sign in. The health endpoint should return HTTP 200 before you start the tests. To use different host ports, set `WEB_PORT` and `API_PORT` for Compose and set the matching full URLs in `APP_URL` and `API_URL` for Playwright.

**Use a dedicated test instance.** Both remediation tests use Reset Data before and after the workflow. This clears scans, alerts, and custom policies. The suite runs one test at a time because the tests share this database. Run one suite at a time per instance.

```sh
# View service logs
docker compose -f platform-home-assignment/docker-compose.yml logs -f

# Stop the application and keep its database volume
docker compose -f platform-home-assignment/docker-compose.yml down
```

## Run the tests

| What to run                            | Command                                                                      |
| -------------------------------------- | ---------------------------------------------------------------------------- |
| Full suite                             | `npm test`                                                                   |
| UI workflow, including browser sign-in | `npm test -- --project=ui`                                                   |
| UI workflow with a visible browser     | `npm run test:headed -- --project=ui`                                        |
| All API tests, without a browser       | `npm test -- --project=api`                                                  |
| API component tests only               | `npm test -- --project=api tests/api/smoke.spec.ts tests/api/alerts.spec.ts` |
| API auto-remediation and rescan only   | `npm test -- --project=api tests/api/auto-remediation.spec.ts`               |
| Browser sign-in only                   | `npm test -- --project=login`                                                |

The UI project runs its login setup automatically and reuses the saved browser session. The API project signs in directly through REST when a test needs credentials. The component-only run should pass all four tests.

After a run, use `npm run report` to open the generated HTML report. For the expected failure, open **API auto-remediation and rescan** and expand the final duplicate check. Its failure message identifies the resolved alert and the matching alert from the second scan. Any failure at an earlier step needs investigation.

## Assignment coverage

Both workflows start a scan to create alerts. Each posts the comment required by the PDF, `Remediation verified successfully and issue is resolved`.

| PDF requirement                                                     | Where and how it is checked                                                                                                                                                                                                                                                                                                                                                 |
| ------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Manual remediation through the UI                                   | The [UI test](tests/ui/manual-remediation.spec.ts) opens an **Open** alert with **Auto Remediate OFF**, changes it to **In Progress**, and assigns **Security Analyst**. It enters a note, clicks **Remediate**, waits for **Awaiting User Verification**, resolves the alert, and posts the comment. It reloads the page and verifies the saved status, note, and comment. |
| Automatic remediation and rescan through REST                       | The [API workflow](tests/api/auto-remediation.spec.ts) selects an open or remediating alert with auto-remediation on. It waits for verification, confirms automatic remediation, resolves the alert, and verifies the saved comment. After a second scan, it checks the returned alert count and scan IDs, then looks for the same policy, asset, and violation.            |
| Reset Data cleanup                                                  | The [UI fixture](fixtures/isolated-page.fixture.ts) resets through the portal. The [API fixture](fixtures/api.fixture.ts) resets through REST, including after the expected assertion failure. Both check that scans and alerts are empty afterward.                                                                                                                        |
| API component tests                                                 | The [smoke tests](tests/api/smoke.spec.ts) check API health, rejection of an unauthenticated request, and policy configuration after sign-in. The [alert update test](tests/api/alerts.spec.ts) checks the 404 status and error reason for a missing alert.                                                                                                                 |
| Playwright, TypeScript, shared infrastructure, and independent runs | The [Playwright config](playwright.config.ts) defines separate UI and API projects. They share [fixtures](fixtures/index.ts), environment settings, constants, and a logger. The workflows use named test steps and wait for scan and alert status changes.                                                                                                                 |
| Logging, error handling, and reporting                              | The [request logger](api/logged-request.ts) records calls, responses, and errors and redacts credential fields. [API response handling](api/response.ts) reports the endpoint, status, and server reason when available. Playwright records assertion failures, runs fixture cleanup, and produces the HTML report.                                                         |

## Project structure

| Path                                      | Purpose                                              |
| ----------------------------------------- | ---------------------------------------------------- |
| `tests/setup/`, `tests/ui/`, `tests/api/` | Browser sign-in, UI workflow, and REST tests         |
| `pages/`, `pages/components/`             | Portal page objects and shared browser controls      |
| `api/`                                    | Clients for sign-in, scans, alerts, and Reset Data   |
| `fixtures/`, `helpers/`                   | Test setup, cleanup, and logging                     |
| `config/`, `env/`, `constants/`           | Environment settings, routes, and shared test values |
| `playwright.config.ts`                    | Projects, workers, timeouts, and reporters           |
