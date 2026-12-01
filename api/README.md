# API clients

One class per resource in `<resource>.client.ts`. Clients use Playwright's
`APIRequestContext` and return typed responses. Specs own assertions about the
workflow. Import clients as `@api/...`.
