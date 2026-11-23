# Fixtures

`index.ts` is the only place specs import `test` and `expect` from.
Add a fixture file (`pages.fixture.ts`, `api.fixture.ts`) when first needed and
merge it in `index.ts` with `mergeTests`.
