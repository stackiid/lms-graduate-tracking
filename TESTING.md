# Phase 2 verification

All 14 unit tests and 17 Chromium browser tests passed. Oxlint, strict TypeScript and the production build also passed.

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

## What was checked

- **Core tooling** - Strict TypeScript, Oxlint with warnings denied, unit tests, the production build, a development-mode sign-in and a local student registration.
- **Regression coverage** - Four demo roles, sign-in errors, persistent and temporary login, sidebar controls, dashboard filters and charts, CSV download, keyboard search, notifications, reduced motion, slow network simulation and invalid routes.
- **Existing records** - The browser suite constructs a Phase 1 IndexedDB database, stores a previous follow-up, opens the new version and verifies that the note and coverage figure are preserved.
- **Directory controls and concurrent edits** - Browser tests cover sorting, filters, the custom calendar, bulk enrollment and attempts to overwrite a newer edit from a second tab.
- **Academic workflows** - Organization, course, instructor and batch creation. Editing a linked course updates the dashboard. Validation covers date order, capacity, duplicate batch enrollment, CNIC duplicates, phone formatting, invalid grades, missing reasons and restricted roles.
- **Student lifecycle** - Registration with and without a batch, directory filtering, editing, archiving, restoring, masking, downloading selected records, attendance, scores, transfer, graduation, certificate ID, dropout, profile placements and follow-up notes.
- **Visual inspection** - The desktop directory, student profile, academic tables, mobile card layout and registration dialog were reviewed in Chromium. A print-to-PDF preview of Maryam Tahir's profile fit on one page. Longer histories may span several pages.
- **Responsive coverage** - Directory, enrollment, organization, course, instructor and batch views were checked for horizontal overflow at 320, 390, 768, 1024, 1050, 1280 and 1440 CSS pixels. The dashboard suite also checks sizes up to 2560 pixels.
- **Accessibility** - Automated axe smoke checks on the sign-in page, dashboard, student directory, registration form and student profile using selected WCAG 2.0 and 2.1 A and AA rules.

## Limits

The tests use headless Chromium on Linux with desktop and emulated mobile viewports. Safari, Firefox, physical devices and public hosting were outside this pass. Automated accessibility tests are limited to the rules and states above. The final release audit remains planned for Phase 4.

Rollup reports two comment annotation warnings inside the Zod dependency. It removes those comments and produces the production assets. The app has no external authentication, identity verification or messaging service.
