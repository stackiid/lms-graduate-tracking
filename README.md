# LMS Graduate Tracking & Placement System

**Phase 4 | Final assignment | Version 1.0.0**

This React application follows a student from enrollment to employment. It includes all four phases, the TypeScript source, four Excel templates, tests and a ready-to-serve build in `dist`. All accounts and training records are fictional demonstration data.

![Graduate outcomes for the 2026 demonstration cohort, with 892 graduates and 610 placements](public/social-preview.webp)

## Start on Windows, macOS or Linux

Use Node.js 24 with npm. Extract the ZIP, open a terminal in the folder containing `package.json`, and run the two commands below.

```sh
npm ci
npm run dev
```

Open the URL Vite prints. Choose **Admin** for full access. The login form is prefilled with public demo credentials. No backend, API keys, environment file or external database is required.

For a production preview, run the following commands.

```sh
npm run build
npm run preview
```

Use the server URL to load JavaScript modules. To serve the prebuilt site on a static host, copy the contents of `dist`. The app uses hash routes. No site was published with this release.

### Continuing from Phase 1, 2 or 3

1. If you have Phase 3 records to keep, sign in as an unmasked Admin and download a JSON backup from **Settings > Storage & backup**. Stop the earlier development server and close its tabs.
2. Start this project on the same host and port and use the same browser profile. If you used a specific port previously, you can start Vite with `npm run dev -- --port 5173 --strictPort`, substituting that port.
3. Sign in. IndexedDB upgrades the existing demonstration database automatically, retaining the original student identifiers and saved follow-up notes. New catalog entries link each enrollment to its training records.

Browser storage is scoped to the protocol, host and port. A different port, a different site or a private window starts a separate dataset. Phase 4 keeps the Phase 3 database and JSON format. Older databases upgrade on first use. If you want to keep using the old version independently, use another browser profile for the new app. Clearing site data removes local records.

Existing records keep their original salaries, job dates, verification flags and notes. Old reminders are converted to local dates once. A fresh demonstration includes a more detailed salary distribution and sample retention outcomes so its figures can differ from upgraded records. Use a separate browser profile to see the untouched reference sample.

## Sign-in accounts

Use `Placement26!` for any of the public demonstration accounts or select a role directly.

| Role | Work email | Capabilities |
| --- | --- | --- |
| Admin | salman.tariq@lms.edu.pk | All modules including accounts, activity history, backup, restore and reset |
| Coordinator | coordinator@lms.edu.pk | Academic and graduate management, reports, imports and reversal of their own supported actions |
| Instructor | instructor@lms.edu.pk | Assigned batches, student profiles and updates to current attendance and scores |
| Viewer | viewer@lms.edu.pk | Read-only, masked student identities and contact data |

The selected role and local account ID are saved on login. The database records sign-in time and staff actions. Remember me uses localStorage. Other sign-ins use the current tab's sessionStorage. Sign out clears the saved role and the tab's dashboard filters. The instructor account is linked by record ID, so renaming the instructor preserves assignment scope.

**Use fictional information only.** The app simulates authentication and role restrictions in the interface. Anyone with browser storage access can inspect local records. The privacy mask hides identifying fields in the interface and student CSV downloads. CNIC validation checks the field format and local duplicates only. There is no government identity lookup. No emails, WhatsApp messages or calls are sent.

## Demonstration walkthrough

1. Start as Admin in 2026. The initial dashboard shows 1,248 enrolled students across 42 batches, 892 graduates, 114 dropouts and 610 placements. The placement rate is 68.4% and follow-up coverage is 84.2%. The 2025 comparison data is separate.
2. Open **Organizations**, **Courses** and **Instructors**. Add a partner, a course and an instructor. Use **View** to inspect relationships and performance, or **Edit** to change their details.
3. In **Batches**, create a cohort linked to those three records. Set its capacity, campus, dates, training mode and status. Scheduled and running batches accept students if the linked records are active.
4. In **Students**, register a fictional student and optionally select the new batch. Use a fictional 13-digit CNIC and a mobile number such as `0300 1234567`. Duplicate CNICs are blocked even when the original student is archived.
5. Leave the batch blank to test the unassigned workflow. The student appears as Registered. In **Enrollments**, select **Enroll Student** to assign them. For bulk enrollment, select multiple registered or dropped students in the directory and choose **Enroll**.
6. Select **Update Progress** to enter attendance and final score. Use **Transfer** to move a current enrollment. The previous record remains in the student's history. **Record Dropout** requires a reason. **Graduate** requires a final score and generates a certificate ID.
7. On a graduate's profile, record a placement and a follow-up. Marking the student unavailable pauses outstanding reminders. Print a profile using **Print**. The print layout excludes the application controls.
8. In **Students**, try the six filters, column sorting, page size, bulk selection and CSV export. Select **Viewer Privacy Mask** before demonstrating protected fields. To restore a record, open **Archived**.
9. Return to the dashboard to see updated data. Try a partner chart, change the academic year, or export the filtered dashboard CSV. Press Ctrl + K or Command + K to find a student or batch.

## How the academic records work

- Students have a permanent ID. The latest enrollment determines their current batch, course, academic year and status. Registration alone does not add to the enrolled count.
- The app tracks one current enrollment per student. Use a transfer to change batches. A dropout can enroll in a different batch. Graduation completes the current training record. A batch cannot occur twice in one student's enrollment history.
- A batch's start year sets its academic year. Once an enrollment references a batch, that year stays fixed. Attendance and scores must be whole numbers between 0 and 100.
- Current students and graduates occupy their original cohort's seats. Transfers and dropouts release seats. Archiving removes a student from live totals while keeping history. Restoring checks capacity again.
- Inactive organizations, instructors or courses block new intake into the associated batches. Existing history remains readable. Editing a name or code updates linked views through stable IDs.
- Dashboard totals count individual students. Graduates with multiple placement entries are counted once using their latest active placement by date. Coverage counts graduates with completed follow-up checks. The sign-in panel retains the illustrative figures in the reference design.
- IndexedDB writes check the data revision, including for bulk changes. If another tab has saved a change, reopen the form to load the latest version before resubmitting.

## Source and tooling

| Location | Responsibility |
| --- | --- |
| src/main.tsx | Application entry, hash routing, loading and recovery |
| src/features | Sign-in, navigation, monitoring dashboard, charts and quick views |
| src/academics/Students.tsx | Student directory and bulk actions |
| src/academics/Profile.tsx | Contact information, enrollment history, placements, check-ins and printing |
| src/academics/Catalog.tsx | Organizations, courses, instructors, batches and linked performance |
| src/academics/Enrollments.tsx | Academic actions and enrollment listings |
| src/academics/Editor.tsx and forms.ts | Reusable forms, custom calendar, record pickers and discard confirmation |
| src/academics/model.ts and commands.ts | Academic relationships, validation and state changes |
| src/lib/db.ts | IndexedDB schema, upgrade and atomic writes |
| src/components/ui | Local shadcn/ui components built with Radix |
| src/outcomes | Placement and follow-up pages, scheduling, reporting, spreadsheet and PDF tools |
| src/system | Account management, backup validation, settings, activity, command palette and tour |
| examples | Four small Excel templates with a sample row in each |
| tests | Unit tests, browser workflows and accessibility checks |

The application uses React, Vite, strict TypeScript, Oxlint, Tailwind CSS, Font Awesome, Lucide React, Motion for React, Anime.js, React Router, Zustand, React Hook Form, Zod, Dexie, date-fns and Recharts. Inter is served locally through Fontsource. The supplied academic references use icons and initials, so no stock photos were added. Library notices are included under `public/licenses`.

## Graduate outcomes and administration

### Employment and retention

1. Open **Placements**. The four cards summarize the selected academic year. The tabs and filters narrow the table and CSV export. A graduate with multiple active roles appears once, with their most recent active role.
2. Choose **Add Placement**, search by name, ID or batch, and complete the form. Dates must follow graduation or fall on the same day. Monthly amounts are whole PKR. Evidence verification is a local checkbox. Select several rows and choose **Verify selected** after checking the evidence.
3. Open the row menu to edit an existing role, change jobs, end a role or view history. A job change closes the selected role on the new start date. Adding a separate placement leaves other roles intact. Ending the last active role moves the graduate to Seeking. A student's profile retains every role.
4. Use **Follow-ups** to review the 30, 90 and 180-day milestones. Select a summary card to focus the list. Open **Filters** to search by graduate, partner, channel or milestone. The due queue is ordered by date. Select multiple available graduates to schedule the same reminder.
5. Choose **Log** to record an outcome. A successful check updates coverage, the student timeline and the next milestone. **No response** and **Unreachable** schedule another attempt three days later. Use **Mark Unavailable** on a profile to pause reminders. The bell shows overdue checks in the dashboard selection.

Each available graduate has one next reminder. Graduation or a new latest placement starts a 30-day reminder. Later milestones use the active job start date or graduation date. When a late contact would put the next milestone in the past, the app uses the remaining interval from today. Dates use the local device calendar. Due soon covers the next seven days. The app checks dates on startup, focus and while open. There are no background notifications or external communications.

The Completed view includes graduates who have completed at least one check, even if another milestone is now due. Retention uses an explicit Retained or Left job response tied to that placement. A Left job response records the contact result. Use **End placement** to enter the actual end date and reason.

### Partner reports

- Open **Reports** and choose the academic year and training filters. The four tabs cover partner and course performance, employers and employment types, dropout reasons, and metric definitions.
- **Partner Export** supports all reports or the current tab. Choose Excel, PDF, CSV or Print. Student identifiers, individual contact details and free-form follow-up notes are omitted. The privacy mask also suppresses employer names and salaries.
- The summary cards show the denominators. Rankings include courses with 15 or more graduates. The dropout report groups reasons by keywords. The built-in PDF font is intended for Latin text. Use Print or Excel for other scripts.

### Excel and CSV import

1. Sign in as Admin or Coordinator with privacy masking off. Under **Excel Import**, select Students, Enrollments, Placements or Follow-ups. Choose **Download template** or use the matching workbook from `examples`.
2. Replace the example with fictional records. Use one header row, one row per student and the first worksheet. Use text cells for phone numbers and CNICs to preserve leading zeros. Enter dates as YYYY-MM-DD or ordinary Excel dates. Keep each file within 500 data rows, 50 columns and 3 MB.
3. Select a macro-free XLSX or UTF-8 CSV. The app suggests column mappings. Review or change them and choose **Validate rows**. Extra columns can be left unused. Formulas, encrypted spreadsheets and legacy XLS files are unsupported.
4. Review the preview. Duplicated CNICs, repeated students, missing IDs, invalid values and capacity conflicts are flagged. Download rejected rows with their reasons before saving. The confirmation button states exactly how many valid rows will be committed in one transaction.
5. **Import history** shows the staff member, timestamp, file and row count. Roll back a batch to remove its new students or restore its previous records. Undo is blocked if it would overwrite later edits to affected students. Revalidate a stale preview after a change in another tab.

| Sheet | Input rules |
| --- | --- |
| Students | Full name, 13-digit CNIC, Pakistani mobile, city and registration date. Optional batch code assigns an open seat. |
| Enrollments | Existing registered or dropped student ID, a new batch code, and a valid enrollment date. |
| Placements | Graduate ID, Formal job / Freelance / Self-employed, employer, title, salary, city, work mode, date, source and relevance. Verification accepts Yes or No. |
| Follow-ups | Available graduate ID, 30 / 90 / 180, Call / WhatsApp / Email / Visit, outcome and notes. |

Use the exact labels from the corresponding forms for dropdown values. Work modes are On-site, Remote and Hybrid. Relevance values are In field, Related and Outside field. Sources include Company referral, Own effort, Job fair, Training partner and Other. Contact outcomes include Completed, Retained, Left job, Seeking, Higher study, No response and Unreachable.

### Accounts, backups and recovery

- **Users** allows administrators to create, edit, assign and deactivate demo accounts. Select an instructor record for Instructor access. All accounts use the same public demonstration password. Built-in roles are fixed, and the main administrator always stays active.
- **Settings** controls starting year, display dates, export format, animation, table density, session privacy and reminder badges. Preferences are browser-local. The initial year applies on the next sign-in.
- **Storage & backup** shows browser storage estimates. An unmasked Admin can download a compatible `LMS-3` JSON snapshot of students, catalog, academic history, jobs, follow-ups, reminders and accounts. JSON contains readable personal fields. Protect it and use only fictional data.
- A restore validates the snapshot and asks for confirmation before replacing local records. The reset button restores initial sample records. Both clear activity and undo history. Interface preferences and drafts are outside the backup.
- **Activity history** supports undo for student archives, ended jobs and imports. Admins see all activity, other eligible users see their own. For older student archives, open Students and choose Archived, then Restore.

### Workspace tools

Press Ctrl + K or Cmd + K to search across academic years, open a recently viewed student, or navigate by page name. Search accepts partial names, IDs, CNICs, contact numbers, employer names and multiple keywords. Available results follow the active role and privacy mask. Use arrow keys and Enter to select a result.

Press / for search, ? for contextual help, or Alt + S, P, F or R for Students, Placements, Follow-ups or Reports. Open the user menu to see connectivity, help and a six-step interactive tour. In Students, save combinations of the six filters by name. The search text is excluded. Use **Columns** in table footers to personalize visible fields. Edited forms save a tab-local draft. After an interrupted edit, reopen the same form before the database changes and choose **Resume draft**.

## Phase 4 release

- **Motion** covers page changes, chart and counter updates, dropdowns, hover and focus states, sidebar and drawer navigation, filter panels, table rows, notifications, validation and dialogs. The app honors the browser's reduced-motion setting and **Settings > Reduce animations**. A constrained device, slow connection or data saving preference switches to lightweight rendering. Initial feedback starts in HTML before React loads. The loader has no fixed minimum wait.
- **Privacy** offers essential storage, optional on-device page counts and a preferences dialog. Open **Settings > Preferences > Cookies & storage** or the sign-in screen to change the choice. See [Privacy and demo limits](PRIVACY.md).
- **Performance** improvements include a preloaded local Inter font, deferred sign-in validation, separate modules for reports and file tools, compressed preview assets and a first-paint loader. The WebP share card is used here. Social tags point to a 1200 x 630 PNG for crawler compatibility. The share card uses the demo's actual chart data.
- **Navigation** updates the document title, description and search visibility. Invalid app routes have a recovery link. Hosts can serve the separate `404.html` for unknown file paths.
- **Packaging** includes Netlify and Vercel settings, public metadata, static asset checks and presentation notes. No external service or deployment is needed for the assignment.

## Handover guide

| File | When to use it |
| --- | --- |
| [VIVA.md](VIVA.md) | Rehearse the live demonstration, explain the data model and answer design questions. |
| [TESTING.md](TESTING.md) | Reproduce the automated checks, review measured results and understand the test scope. |
| [DEPLOYMENT.md](DEPLOYMENT.md) | Update the example domain, check HTTPS and publish a static build if desired. |
| [PRIVACY.md](PRIVACY.md) | Review demo data, storage, analytics choices and local safeguards. |
| [examples](examples/) | Start an Excel import using one of four small editable workbooks. |

Run `npm run check:build` after building to check public files. Run `npm run generate:preview` after installing the Playwright Chromium browser to regenerate the share card and touch icon using an isolated demonstration session. Rebuild to copy regenerated images into `dist`.

The included build uses `https://lms.example.org/` as a reserved example address for absolute public metadata. Nothing has been deployed. Set `SITE_URL` before creating a build for public hosting.
