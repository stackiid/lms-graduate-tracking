# Phase 1 verification

The production build was checked with Node.js 24, npm 11 and Chromium on Linux. The test suite uses fresh browser contexts so it does not change the user's saved data.

| Check | Result |
| --- | --- |
| TypeScript strict type checking | Passed |
| Oxlint with warnings denied | Passed |
| Vite production bundle | Passed |
| Vitest | 6 of 6 passed |
| Playwright | 8 of 8 passed |
| Automated axe smoke checks | Passed for sign-in and dashboard under the selected WCAG 2.0 and 2.1 A and AA rules |

## Tested workflows

- Valid and invalid credentials, visibility toggle, previewing an error, remembering a session, refresh and sign-out.
- All four demo roles, masked viewer records, instructor scope and restricted-route handling.
- Initial figures, seat counts, course breakdowns, unique identifiers and consistent placement records.
- All five dashboard filters, opening an organization breakdown, resetting, changing year and preserving selections through refresh.
- Keyboard search, detail dialogs, sidebar collapse, mobile drawer, reduced animation preference and Escape dismissal.
- Notification counts and saving a follow-up with validation. The notes and updated coverage were verified after a reload.
- Filtered CSV content and an actual browser download, including checks that the report omits student identifiers.
- Chart selection, invalid-route recovery, simulated slow network and limited device hints.

The browser suite checks dashboard document width at 320, 375, 390, 425, 720, 768, 850, 1024, 1050, 1280, 1440, 1920 and 2560 CSS pixels. The desktop and mobile layouts were also inspected visually.

## Limits

The browser checks used Chromium emulation. Safari, Firefox, physical handsets, printers and public hosting were outside this pass. Automated accessibility checks cover only the tested states and rules. Full release testing and Lighthouse targets are planned for Phase 4.

Vite may show two third-party comment annotation warnings from Zod. Rollup strips the comments and completes the build. Only assets inside dist are needed for static hosting.
