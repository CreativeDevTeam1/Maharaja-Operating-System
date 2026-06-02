# Factory E2E Tests

## One-time setup

Install the Playwright browser binary:

```bash
npx playwright install chromium
```

If the download is slow or interrupted, rerun the same command.

## Run tests

Start the factory app first:

```bash
npm run dev --workspace apps/factory
```

Then run:

```bash
npm run test:e2e --workspace apps/factory
```

## Authenticated tests

Set these env vars before running tests that need login:

```bash
FACTORY_E2E_USERNAME=admin
FACTORY_E2E_PASSWORD='your-password'
```

Branch dispatch also needs a seeded approved request:

```bash
FACTORY_E2E_BRANCH_REQUEST_ID=bbbbbbbb-0000-0000-0000-000000000901
```

Full example:

```bash
FACTORY_E2E_USERNAME=admin \
FACTORY_E2E_PASSWORD='your-password' \
FACTORY_E2E_BRANCH_REQUEST_ID=bbbbbbbb-0000-0000-0000-000000000901 \
npm run test:e2e --workspace apps/factory
```

## Optional auto-start

By default, tests expect the dev server to already be running at `http://localhost:3000`.
To let Playwright start it:

```bash
FACTORY_E2E_START_SERVER=true npm run test:e2e --workspace apps/factory
```
