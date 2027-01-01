# LMS Graduate Tracking & Placement System

**This is a PSEB Bootcamp assignment.**

LMS helps vocational training teams follow a student from registration to employment. Coordinators can see who completed a course, which graduates found work and whose employment still needs a follow-up. Partner reports draw on the same records as the student directory.

[Open LMS](https://lms-graduate-tracking.vercel.app/) · [Start using LMS](docs/USER_GUIDE.md) · [Read the metric definitions](docs/REPORTING_METRICS.md) · [Deploy the site](DEPLOYMENT.md)

**Data stays in the current browser profile.** Each profile starts with fictional records and local accounts. Use fictional information when exploring or sharing the site. The role controls govern the interface, and anyone with access to browser storage can inspect the underlying records.

## Run locally

Use Node.js 24 with npm. In the directory containing [package.json](package.json), run the following commands.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. Choose **Admin** to explore the full workspace or **Viewer** to see a read-only directory with masked student details. Local use requires no API keys or database setup.

For a first look, select the **2026** academic year and open **Reports**. The starting cohort includes 892 graduates and 610 active placements. Filter by a partner to see how the placement rate changes, then open **Metric Definitions** to check the denominator.

## Student lifecycle

Registration creates a permanent student ID. Enrollment links that ID to a batch. The student profile keeps earlier enrollments and jobs, so changing a placement preserves the graduate's history.

```mermaid
flowchart TD
    A[Register student] --> B{Batch assigned?}
    B -->|No| C[Registered]
    C --> D[Enroll in an open batch]
    B -->|Yes| D
    D --> E[Record attendance and scores]
    E --> F{Training outcome}
    F -->|Transfer| D
    F -->|Dropout| G[Record reason and date]
    G -->|Re-enroll| D
    F -->|Graduate| H[Issue certificate ID]
    H --> I[Schedule graduate follow-up]
    H --> J[Record a placement]
    J --> K[Check employment retention]
    I --> L[Update partner reports]
    K --> L
```

## Workspace guide

| Task | Reference |
| --- | --- |
| Choose a role, search records and recover a backup | [User guide](docs/USER_GUIDE.md) |
| Set up training partners, courses, instructors and batches | [Academic records](docs/ACADEMIC_RECORDS.md) |
| Record a job change or schedule a retention check | [Placements and follow-ups](docs/PLACEMENTS_AND_FOLLOW_UPS.md) |
| Map a workbook, resolve rejected rows or export a report | [Imports and exports](docs/IMPORTS_AND_EXPORTS.md) |
| Reconcile dashboard totals with partner reports | [Reporting metrics](docs/REPORTING_METRICS.md) |

The four [Excel templates](examples/) include the expected headers and one example row apiece. Replace the example row before importing your own fictional cohort.

## Development

React and TypeScript provide the interface. Vite builds the static site, and React Router keeps navigation in the URL fragment. Dexie stores records in IndexedDB. Zustand coordinates the session and display preferences.

Tailwind CSS and the local shadcn/ui components define the controls. Inter is served locally. Font Awesome and Lucide supply icons. Motion for React, Anime.js and Recharts handle transitions, counters and charts. The interface adapts to reduced-motion settings and constrained devices.

| Command | Purpose |
| --- | --- |
| `npm run lint` | Check source, tests and build scripts with Oxlint. |
| `npm run typecheck` | Run the TypeScript compiler without emitting files. |
| `npm test` | Run the Vitest suite. |
| `npm run build` | Type-check and compile the site into `dist/`. |
| `npm run check:build` | Inspect the compiled links, metadata and assets. |
| `npm run preview` | Serve the compiled site locally. |
| `npm run test:e2e` | Exercise the compiled site in Chromium with Playwright. |
| `npm run verify` | Run lint, unit tests, build checks and browser tests in sequence. |

Install the browser once with `npx playwright install chromium` before running browser tests. See [testing](docs/TESTING.md) for individual suites and the preview server settings.

## Publishing

Vercel hosts the [live application](https://lms-graduate-tracking.vercel.app/). Search engines and social previews use that address across all builds. GitHub Pages and Netlify can serve additional copies of the application.

Pushing commits runs [project checks](.github/workflows/checks.yml). The [Pages workflow](.github/workflows/pages.yml) requires a manual run from the default branch. Follow the [deployment guide](DEPLOYMENT.md) to configure the host and check social links.

## Repository references

- [Architecture](docs/ARCHITECTURE.md) traces a change from the editor to IndexedDB and the dashboard.
- [Contributing](CONTRIBUTING.md) covers local development and review.
- [Privacy](PRIVACY.md) explains browser storage, downloads and optional analytics.
- [Security](SECURITY.md) describes access limits and issue reporting.

## Licence

The application source is available under the [MIT Licence](LICENCE). [Third-party notices](public/licenses/) cover the bundled libraries and fonts.
