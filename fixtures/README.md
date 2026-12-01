# Fixtures

Import `test` and `expect` from `@fixtures/index`. Add new fixture modules to its `mergeTests` call.

Public API tests can use Playwright's `request` fixture. Tests that need a bearer token use `authenticatedRequest` or a resource client such as `alerts`. The API fixtures obtain the token through REST. The `isolatedApi` fixture resets the test database before and after a workflow.

UI tests use the browser state saved by the `login` project. `pages.fixture.ts` provides page objects and shared portal controls. The `isolatedPage` fixture opens Scan Activity with a clean database and checks cleanup after the test.
