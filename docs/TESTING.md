# Testing

Run the checks from the directory containing [package.json](../package.json). Use Node.js 24 and leave port 4174 free.

```sh
npm ci
npx playwright install chromium
npm run verify
```

The verification command stops at the first failing step. [Project checks](../.github/workflows/checks.yml) runs the same sequence on GitHub.

## Isolate a failure

| Command | Coverage |
| --- | --- |
| `npm run lint` | Oxlint checks source, tests and build scripts. Warnings fail the check. |
| `npm test` | Vitest checks record validation, calculations, backup handling and hosting rules. |
| `npm run build` | TypeScript checks the project before Vite writes the static files to `dist/`. |
| `npm run check:build` | Checks built links, metadata, image dimensions, bundle sizes and common credential patterns. |
| `npm run test:e2e` | Playwright opens the compiled application in Chromium and exercises user workflows. |

Rebuild after changing the source before rerunning the last two commands. [Playwright](../playwright.config.ts) starts its own preview server at `http://127.0.0.1:4174` and uses isolated browser contexts. Set `CHROMIUM_PATH` to use a compatible Chromium executable already on the machine.

To run only the academic workflow tests after a build, use `npx playwright test tests/academics.spec.ts`. To investigate a calculation, start with [dashboard data](../tests/data.test.ts) or [employment outcomes](../tests/outcomes.test.ts).

## Check the user experience

Use a fresh browser profile and fictional data for manual checks.

1. Choose **Admin**, select **2026** and compare the unfiltered dashboard with [reporting metrics](REPORTING_METRICS.md).
2. Open a graduate's profile. Record a placement and refresh the page. Confirm that the job and next check persist.
3. Sign in as **Viewer**. Check the same directory for masked details and unavailable editing actions.
4. Navigate with the keyboard, open search and press Escape. Confirm that focus returns to the initiating control. Repeat with reduced motion and a narrow viewport.

The browser suite includes responsive layouts and automated accessibility checks in Chromium. Check other supported browsers and assistive technologies directly before relying on those results.

## Check the host

[Hosting tests](../tests/hosting.test.ts) cover Vercel production and preview builds, GitHub Pages paths, Netlify and local builds. Follow the [deployment checklist](../DEPLOYMENT.md#check-the-published-files) to inspect the actual URLs and hosting behavior after publishing.

