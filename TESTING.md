# Phase 4 release verification

The suite contains 27 unit tests and 35 Chromium browser tests. The build also runs strict TypeScript checking. Oxlint treats warnings as errors.

## Run the checks

Use Node.js 24 with npm from the extracted project root.

```sh
npm ci
npm run lint
npm test
npm run build
npm run check:build
npx playwright install chromium
npm run test:e2e
```

The browser suite starts a Vite preview at 127.0.0.1 on port 4174. Leave that port available. To use an existing local Chromium installation, set the optional CHROMIUM_PATH variable to its executable. Browser tests use isolated temporary contexts.

After installing Chromium, `npm run verify` runs the five project checks in order. Playwright defaults to one worker. The release run used three workers on Linux. The built application does not ship Playwright or require a browser automation runtime.

## Release checks

| Area | What was exercised |
| --- | --- |
| Application navigation | Every desktop sidebar destination, correct titles and descriptions, hash recovery, the static 404 page and working return links. |
| Privacy | Essential-only use, saved choice, optional counting, opening and clearing the summary, disabling across two tabs and verifying that profile IDs never enter the counts. |
| Accessibility | Keyboard navigation, focus restoration, small-screen consent settings, selected axe rules for the sign-in, dashboard, directories, forms, reports, graduate modules, account management and recovery. |
| Motion | Page changes, a modal and a filter panel in full-motion mode, system preference changes, saved reduced motion, lightweight mode on a constrained CPU and delayed JavaScript over a simulated slow connection. |
| Layout | All thirteen sidebar destinations at 320, 850, 900, 1024, 1536, 1920 and 2560 CSS pixels, plus the sizes in the original workflow suites. Rapid desktop-to-320-pixel resizes were tested separately. |
| Validation | Invalid credentials, filled honeypot fields, a persisted sign-in cooldown, independent local edit limits and existing duplicate and data consistency checks. |
| Static release | Asset references, font, CSS, route metadata, sitemap, crawler rules, 1200 x 630 social image, common secret patterns, chunk size checks and a simulated HTTP upgrade that preserves the query and hash. |

A separate 360 x 780 Chromium pass used axe's WCAG 2.0 A/AA, 2.1 A/AA and 2.2 AA tags across the sign-in page, dashboard, mobile drawer, student profile, directory and module views, and seven record editors. No violations were reported in those 23 states.

### Reference comparison

The desktop review used the 11 supplied Figma screenshots. This was a visual and functional comparison. Additional controls support working records, validation and exports.

| Instructor screen | Views checked |
| --- | --- |
| 1 | Split navy sign-in, role buttons, facts and primary action. Storage choices appear below the form. |
| 2 A and 2 B | Sidebar, dashboard filters, metric cards, partner bars, course and placement charts, trend and recent activity. |
| 3 and 4 | Directory, privacy mask, record actions and student profile timeline. |
| 5 and 6 | Employment and retention totals, placement tabs and the follow-up work queue. |
| 7 A and 7 B | Organization, placement, student and batch editors with required fields and custom pickers. |
| 8 and 9 | Report tabs and metrics, instructor and course editors. |

### Lighthouse measurements

The final production sign-in page was measured locally on a fresh profile with Lighthouse 13.9.1 and headless Chromium 158. The tests used the default simulated mobile settings and the desktop preset against the Vite preview server. Each column shows one final lab run, rounded for display.

| Metric | Mobile | Desktop | Project target |
| --- | --- | --- | --- |
| Performance | 96 | 100 | At least 90 |
| Accessibility | 100 | 100 | At least 95 |
| Best practices | 100 | 100 | At least 95 |
| SEO | 100 | 100 | At least 95 |
| First Contentful Paint | 0.9 s | 0.2 s | Measured |
| Largest Contentful Paint | 2.8 s | 0.6 s | Measured |
| Total Blocking Time | 20 ms | 0 ms | Measured |
| Cumulative Layout Shift | 0 | 0 | Measured |
| Speed Index | 1.3 s | 0.3 s | Measured |

The entry page transferred about 297 KiB in each audit. The earlier baseline measured 89 mobile performance, 240 ms blocking time and 316 KiB. Loading the sign-in view with the entry module, preloading Inter and deferring the validation code removed initial requests and reduced blocking time. The authenticated workspace and large export tools are loaded on demand. These scores cover the public entry page only.

To reproduce these four categories, run `npm run preview -- --host 127.0.0.1 --port 4184`. In another terminal with Chrome available, use the following commands.

```sh
npx lighthouse@13.9.1 http://127.0.0.1:4184/ --only-categories=performance,accessibility,best-practices,seo --output-path=mobile.html
npx lighthouse@13.9.1 http://127.0.0.1:4184/ --preset=desktop --only-categories=performance,accessibility,best-practices,seo --output-path=desktop.html
```

### Verification results

- Strict TypeScript, Oxlint with warnings denied, the production build and static checks passed. The build check verified 28 distinct references and checked assets for common key patterns. This limited scan cannot prove that arbitrary secrets are absent.
- All 27 unit tests and 35 Chromium tests passed. The browser suite checks uncaught page exceptions and console errors. The separate development server exercise signed in, downloaded the four templates and loaded placements with no console errors.
- A direct upgrade exercise started the Phase 3 build, recorded a new follow-up and loaded Phase 4 from the same browser origin. The session, custom note and revised notification count persisted.
- The four workbooks bundled with this release were opened with an independent spreadsheet reader. Their header and example rows matched the downloads from the running Phase 4 app.
- Resizing the loaded dashboard directly from 1440, 1920 and 2560 pixels to 320 pixels preserved a document width of 320 pixels. The chart containers now constrain the old SVG while the graph updates, and the desktop sidebar offset resets immediately at the drawer breakpoint.

## Graduate workflows

| Workflow | What the test checks |
| --- | --- |
| Migration | Creates a prior IndexedDB version with a custom employer and private note and checks both on the upgraded profile. |
| Reference data | Derives monthly salary mean and median, retention sample and rate, relevance, verification, time to placement, and queue counts from individual records. |
| Placement management | Adds a record from the graduate picker, verifies selections, edits a salary, changes jobs, records an end date and reverses the action. |
| Follow-up queue | Reschedules a single contact and a selection. Checks failed attempts, successful contact, milestone progression, overdue counts, reload and timeline persistence. |
| Reports | Changes tabs and filters, confirms the NAVTTC placement rate, opens the XLSX archive, inspects CSV output and checks the PDF signature. |
| Imports | Validates all four sample layouts, reads the exported Excel template, remaps a CSV column, detects duplicates, downloads failed rows, imports valid records, reverses an import and blocks rollback over later edits. |
| Accounts | Creates a viewer, signs in with the new email, tests route restrictions and masked downloads, deactivates another account and verifies denial. |
| Recovery | Rejects malformed backups, restores a JSON snapshot after a demo reset and checks that a custom user reappears. |
| Workspace | Exercises the command palette, saved filters, column visibility, draft recovery, guided tour and storage preferences. |
| Layout and accessibility | Checks the six new modules at 320, 390, 768, 901, 1024, 1050, 1280 and 1440 CSS pixels and runs selected axe checks. |

An independent spreadsheet reader opened all four sample templates and the eight-sheet partner workbook. The downloaded partner PDF and Chromium print layout each produced four A4 pages for the fresh 2026 cohort. The production and development builds were exercised locally.

## Earlier workflows covered by regression tests

- **Core tooling** - Strict TypeScript, Oxlint with warnings denied, unit tests, the production build, a development-mode sign-in and four Excel template downloads.
- **Regression coverage** - Four demo roles, sign-in errors, persistent and temporary login, sidebar controls, dashboard filters and charts, CSV download, keyboard search, notifications, reduced motion, slow network simulation and invalid routes.
- **Existing records** - The browser suite constructs a Phase 1 IndexedDB database, stores a previous follow-up, opens the new version and verifies that the note and coverage figure are preserved.
- **Directory controls and concurrent edits** - Browser tests cover sorting, filters, the custom calendar, bulk enrollment and attempts to overwrite a newer edit from a second tab.
- **Academic workflows** - Organization, course, instructor and batch creation. Editing a linked course updates the dashboard. Validation covers date order, capacity, duplicate batch enrollment, CNIC duplicates, phone formatting, invalid grades, missing reasons and restricted roles.
- **Student lifecycle** - Registration with and without a batch, directory filtering, editing, archiving, restoring, masking, downloading selected records, attendance, scores, transfer, graduation, certificate ID, dropout, profile placements and follow-up notes.
- **Visual inspection** - Desktop and mobile views were reviewed in Chromium. The placement cards, follow-up queue and report totals were checked against the supplied reference screens.
- **Responsive coverage** - Directory, enrollment, organization, course, instructor and batch views were checked for horizontal overflow at 320, 390, 768, 1024, 1050, 1280 and 1440 CSS pixels. The dashboard suite also checks sizes up to 2560 pixels.
- **Accessibility** - Automated axe smoke checks on the sign-in page, dashboard, student directory, registration form and student profile using selected WCAG 2.0 and 2.1 A and AA rules.

## Limits

The tests use headless Chromium on Linux with desktop and emulated mobile viewports. Safari, Firefox, physical devices and public hosting were outside this pass. Automated accessibility tests are limited to the rules and states above. Automated checks cannot certify overall WCAG compliance. The redirect test uses an intercepted test host. DNS, certificate and production response headers must be verified on the chosen public host.

Rollup reports two comment annotation warnings inside the Zod dependency. It removes those comments and produces the production assets. The app has no external authentication, identity verification or messaging service.
