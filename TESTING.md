# Phase 3 verification

The suite contains 22 unit tests and 28 Chromium browser tests. The build also runs strict TypeScript checking. Oxlint treats warnings as errors.

## Run the checks

Use Node.js 24 with npm from the extracted project root.

```sh
npm ci
npm run lint
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

The browser suite starts a Vite preview at 127.0.0.1 on port 4174. Leave that port available. To use an existing local Chromium installation, set the optional CHROMIUM_PATH variable to its executable. Browser tests use isolated temporary contexts.

## Phase 3 checks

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

The tests use headless Chromium on Linux with desktop and emulated mobile viewports. Safari, Firefox, physical devices and public hosting were outside this pass. Automated accessibility tests are limited to the rules and states above. The final release audit remains planned for Phase 4.

Rollup reports two comment annotation warnings inside the Zod dependency. It removes those comments and produces the production assets. The app has no external authentication, identity verification or messaging service.
