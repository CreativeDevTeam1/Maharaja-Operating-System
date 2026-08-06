# Factory OS Slow-Motion UAT Runner

This runner has two complementary layers:

1. **Automated slow-motion suite** — executes the existing Playwright coverage in one visible Chromium window, with every Playwright action delayed. It records a screenshot, video and trace for every test and produces HTML, JSON and JUnit results.
2. **Guided handbook runner** — opens every one of the 183 cases from the Complete Manual Test & UAT Handbook. Cases assigned to multiple personas are repeated in the applicable persona sessions. A floating panel shows the prerequisite, exact input, steps and both expected results. The tester performs the business action and records **PASS**, **FAIL** or **BLOCKED**, plus notes. A screenshot is captured before and after every case, and each persona session is recorded on video and in a Playwright trace.

The guided layer is intentional. Browser automation cannot truthfully certify physical receiving, fingerprint devices, real Finance behavior, backups, Safari, human evidence quality or production performance merely by clicking a page. Those cases still run in the browser but require a tester’s observation and decision.

## Prerequisites

- Factory frontend at `http://localhost:3000`, or set `FACTORY_E2E_BASE_URL`.
- Factory API and database available for live business flows.
- Playwright Chromium installed: `npx playwright install chromium`.
- Safe staging data. Do not run destructive, security or fault-injection cases against real production records.
- Persona accounts. Defaults are `inventory`, `kitchen`, `gm`; override them with the variables below.

## Quick start

From the repository root:

```bash
FACTORY_UAT_PASSWORD='your-test-password' \
npm run test:uat:complete --workspace @maharaja/factory
```

This runs the automated suite first, then starts the interactive 183-case runner.

To let Playwright start the frontend:

```bash
FACTORY_E2E_START_SERVER=true \
FACTORY_UAT_PASSWORD='your-test-password' \
npm run test:uat:complete --workspace @maharaja/factory
```

## Run only the automated slow-motion suite

```bash
FACTORY_E2E_PASSWORD='your-test-password' \
FACTORY_UAT_SLOW_MO_MS=650 \
npm run test:uat:slow --workspace @maharaja/factory
```

Results are written under:

```text
apps/factory/manual-uat-results/automated/
├── html-report/
├── artifacts/        screenshots, videos and traces
├── results.json
└── results.xml
```

Open the report after the run:

```bash
npx playwright show-report apps/factory/manual-uat-results/automated/html-report
```

## Run the complete interactive handbook

```bash
FACTORY_UAT_PASSWORD='your-test-password' \
npm run test:uat:guided --workspace @maharaja/factory
```

The browser panel lets you:

- minimize/expand the guide;
- highlight Previous/Next test steps;
- read the exact expected screen and data result;
- enter evidence or defect notes;
- choose PASS, FAIL or BLOCKED.

The runner saves progress after every case. Press `Ctrl+C` to stop safely; completed results remain in the generated report.

## Useful filtered runs

Validate the 183-case catalog without opening a browser:

```bash
npm run test:uat:catalog --workspace @maharaja/factory
```

Start at a case:

```bash
npm run test:uat:guided --workspace @maharaja/factory -- --from=GR-001
```

Run one case:

```bash
npm run test:uat:guided --workspace @maharaja/factory -- --case=PROD-005
```

Run one selected actor (`inventory`, `kitchen`, `gm`, or `admin`):

```bash
npm run test:uat:guided --workspace @maharaja/factory -- --persona=kitchen
```

By default, a case whose Persona field names multiple roles is executed once for each named role. For a shorter orientation run that uses only the first responsible role per case:

```bash
npm run test:uat:guided --workspace @maharaja/factory -- --single-owner
```

Change the delay:

```bash
npm run test:uat:guided --workspace @maharaja/factory -- --slow-mo=1000
```

Use headless mode only for diagnostic/dry runs; it defeats the purpose of visual guided UAT:

```bash
npm run test:uat:guided --workspace @maharaja/factory -- --headless --case=SMK-001
```

## Account variables

```text
FACTORY_UAT_PASSWORD
FACTORY_UAT_INVENTORY_USERNAME   default: inventory
FACTORY_UAT_KITCHEN_USERNAME     default: kitchen
FACTORY_UAT_GM_USERNAME          default: gm
FACTORY_UAT_ADMIN_USERNAME       default: gm
```

The automated E2E specs use `FACTORY_E2E_PASSWORD` and other existing `FACTORY_E2E_*` fixtures. `FACTORY_UAT_PASSWORD` is also accepted by the guided runner.

## Other variables

```text
FACTORY_E2E_BASE_URL             default: http://localhost:3000
FACTORY_E2E_START_SERVER         true to start Next.js automatically
FACTORY_UAT_SLOW_MO_MS           default: 650
FACTORY_UAT_HEADLESS             true for headless execution
FACTORY_UAT_OUTPUT_DIR           custom output directory
```

## Result interpretation

- **Automated PASS** means the coded browser assertion passed for the tested fixture.
- **Guided PASS** means the tester confirmed every expected screen and business/data result.
- **BLOCKED** is not a pass. Record the missing data, account, dependency or environment condition.
- A visual success message is insufficient for stock-changing cases. Verify the stock, batch, movement/voucher, notification and audit outputs required by the handbook.
