# LMS Graduate Tracking & Placement System

Phase 1 of a frontend assignment for vocational training institutions in Pakistan. The two main screens follow the instructor's sign-in and dashboard references. The app runs in a browser, with all student data and demonstration activity stored locally.

## Run the app

Use Node.js 24 with npm. Extract the ZIP, then open a terminal inside the directory containing package.json. These commands work in Windows Command Prompt, macOS and Linux.

```sh
npm ci
npm run dev
```

Open the local URL that Vite prints. Use **Sign In to Dashboard** to enter the prefilled Admin account. Alternatively, choose one of the four buttons below the form. No environment file, API key, database installation or backend is needed.

The included dist folder is a compiled build for a static web host. After installing dependencies, run the following commands to regenerate and preview it locally.

```sh
npm run build
npm run preview
```

Use the server URL. Opening index.html directly from the filesystem can prevent ES modules from loading. Browser data is separate for each origin, including different preview ports.

## Demo accounts

The shared public demonstration password is `Placement26!`. The app never stores the entered password. Use the role buttons to bypass the credential form during a presentation.

| Role | Work email | Dashboard scope |
| --- | --- | --- |
| Admin | salman.tariq@lms.edu.pk | All records, quick follow-up logging and demo account overview |
| Coordinator | coordinator@lms.edu.pk | All training records and quick follow-up logging |
| Instructor | instructor@lms.edu.pk | Three assigned batches in the initial 2026 selection, read-only |
| Viewer | viewer@lms.edu.pk | Read-only, with masked identities, employers and salaries |

**Use fictional data only.** Credentials, permissions and privacy masking demonstrate interface behavior. A person with access to the browser can inspect locally stored records. No employer is contacted and no tracking information is sent to an external service.

## A short demonstration

1. Select **Preview error state** on the sign-in form. Dismiss the message and sign in as Admin.
2. Compare the six initial metrics with the reference. Select **NAVTTC** in the organization filter. The result should be 480 enrolled, 350 graduated and 252 placed, giving a placement rate of 72.0%.
3. Narrow the selection by course, instructor and batch. Changing an upstream filter resets its dependent selections. Choose **Export Report** and download the CSV to see the current totals. The report excludes personal details.
4. Reset the filters. Select an organization bar to focus on it, select a donut legend to highlight a segment, or toggle a series in the trend legend. The trend chart shows cumulative counts.
5. Press Ctrl + K or Command + K. Search for `LMS-2026-0417` and open Maryam Tahir's overview. Global search spans the selected academic year within the user's role. The directory previews respect the current filters.
6. Open the bell and select **Log** for Zainab Fatima. Enter a fictional outcome and complete the check. The overdue count changes from 14 to 13 and follow-up coverage becomes 84.3%. Reload to verify that the update remains.
7. Collapse the sidebar or use the mobile menu. Open Settings to reduce animation. Sign out using the profile menu and compare Instructor and Viewer access.

## Phase 1 figures

| 2026 metric | Initial result | Calculation |
| --- | ---: | --- |
| Enrolled | 1,248 | All students across 42 batches |
| Graduated | 892 | Students marked Graduated |
| Dropped | 114 | Students marked Dropped |
| Placed | 610 | 480 verified and 130 pending verification |
| Placement rate | 68.4% | 610 placements divided by 892 graduates |
| Follow-up coverage | 84.2% | 751 graduates checked divided by 892 graduates |

The sign-in panel reproduces the instructor's illustrative headline figures. The dashboard calculates its values from the selected cohort. The 2025 comparison cohort is separate. The data generator creates synthetic CNIC-style identifiers beginning with 00000. Dates and due categories represent a fixed teaching scenario so the assignment remains reproducible.

## Storage and recovery

- IndexedDB holds the demonstration database named `lms-tracking-demo`. Records are seeded once and update via Dexie live queries.
- Remember me saves the role in localStorage. With this option off, the role lasts for the browser tab's session. Signing out clears the saved role and filter selections. The sidebar preference and reduced-motion choice are kept locally.
- Filters persist through a refresh in the current tab. Reset Filters restores the default 2026 selection. Recorded follow-ups remain saved.
- To demonstrate the untouched dataset without affecting existing entries, use a fresh browser profile or separate private window. Clearing this site's storage deletes its saved demo activity.
- The app requires IndexedDB. If the browser blocks storage, allow site data for the demo origin and retry.

## Code layout

| Path | Purpose |
| --- | --- |
| src/main.tsx | Hash-based routes, lazy sign-in and dashboard, transitions, error recovery |
| src/features/SignIn.tsx | React Hook Form, Zod, demo sessions |
| src/features/Workspace.tsx | Role scope, persisted filters, live data and dialog routing |
| src/features/Navigation.tsx | Responsive navigation, user menu and search shortcut |
| src/features/Dashboard.tsx | Filters, animated metrics, recent lists and due checks |
| src/features/Charts.tsx | Interactive Recharts visualizations |
| src/features/Panel.tsx | Record previews, search, notifications, settings, export and quick logging |
| src/lib | Dataset generation, Dexie storage, Zustand session, calculations and CSV creation |
| src/components/ui | Locally included shadcn/ui components based on Radix primitives |
| src/style.css | Tailwind CSS, theme, responsive layout, micro-interactions and print style |
| tests | Vitest data tests and Playwright browser scenarios |

The stack also includes Oxlint, Font Awesome Free, Lucide React, Inter from Google Fonts served locally, Motion for React (Framer Motion), and Anime.js. The composition uses the two original screens' icon-led layouts. Neither screen calls for stock photography. Included font and icon notices are under public/licenses.

The initial loader tracks module readiness. Skeletons cover local database and chart loading. Network and device hints, where supported, reduce motion and adjust the loading message. Browser reduced-motion preferences are respected. There is no fixed loading delay.

## Verification commands

```sh
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Playwright starts the production preview automatically. If Chromium is already installed, the optional CHROMIUM_PATH environment variable can point to its executable. See TESTING.md for the delivery checks.

## Scope of this release

Sidebar items provide dashboard breakdowns, search and record previews. Excel Import is labeled for Phase 3. Full academic record editing, placement management, scheduled retention workflows, advanced reports and importing belong to later releases. The current export includes CSV and a browser print view. Sign-in and dashboard routes use hash routing, so refreshing them works with a static host. No public deployment, paid service or remote analytics is configured.
