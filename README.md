# LMS Graduate Tracking & Placement System

**Phase 2 | Academic management | Version 0.2.0**

A browser-based React assignment for training institutions in Pakistan. This archive includes the working Phase 1 application, the new academic modules, TypeScript source, tests and a compiled static build in `dist`.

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

### Continuing from Phase 1

1. Stop the Phase 1 development server and close its browser tabs.
2. Start this project on the same host and port and use the same browser profile. If you used a specific port previously, you can start Vite with `npm run dev -- --port 5173 --strictPort`, substituting that port.
3. Sign in. IndexedDB upgrades the existing demonstration database automatically, retaining the original student identifiers and saved follow-up notes. New catalog entries link each enrollment to its training records.

Browser storage is scoped to the protocol, host and port. A different port, a different site or a private window starts a separate dataset. An upgraded database is intended for Phase 2 and later versions. If you want to keep using Phase 1 independently, use another browser profile for the new app. Clearing site data removes local records.

## Sign-in accounts

Use `Placement26!` for any of the public demonstration accounts or select a role directly.

| Role | Work email | Capabilities |
| --- | --- | --- |
| Admin | salman.tariq@lms.edu.pk | Academic management, profiles, dashboard, account overview and local outcome entries |
| Coordinator | coordinator@lms.edu.pk | Academic management, profile actions and follow-up logging |
| Instructor | instructor@lms.edu.pk | Assigned batches, student profiles and updates to current attendance and scores |
| Viewer | viewer@lms.edu.pk | Read-only, masked student identities and contact data |

Only the demo role is saved on login. Remember me uses localStorage. Other sign-ins use the current tab's sessionStorage. Sign out clears the saved role and the tab's dashboard filters. The instructor account is linked by record ID, so renaming the instructor preserves assignment scope.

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
- Dashboard totals count individual students. Graduates with multiple placement entries are counted once using their latest placement by date. Coverage counts graduates with completed follow-up checks. The sign-in panel retains the illustrative figures in the reference design.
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
| tests | Unit tests, browser workflows and accessibility checks |

The application uses React, Vite, strict TypeScript, Oxlint, Tailwind CSS, Font Awesome, Lucide React, Motion for React, Anime.js, React Router, Zustand, React Hook Form, Zod, Dexie, date-fns and Recharts. Inter is served locally through Fontsource. The supplied academic references use icons and initials, so no stock photos were added. Library notices are included under `public/licenses`.

## Scope

This release implements the approved Phase 2 academic workflows. Placements and follow-ups can be recorded from student profiles. The separate placement management module, scheduled work queue, advanced reports, spreadsheet importing, and wider account administration remain in Phase 3. The Excel Import link is labeled accordingly. Release and hosting work remains in Phase 4.

See TESTING.md for validation, commands and limitations.
