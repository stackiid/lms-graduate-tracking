# Presenting the LMS

## Opening explanation

A training institution needs to know what happens after a student graduates. This application connects the student's enrollment, progress, employment and follow-up history. A coordinator can update one student, and the dashboard and partner reports use that same record to calculate outcomes. All of the data lives in the browser for this assignment.

## A five-minute live demonstration

| Time | What to show | What to explain |
| --- | --- | --- |
| 0:00 - 0:35 | Open sign-in and choose Essential only, then Admin. | This is a local demo. The four roles have different workflows. Optional analytics starts off. |
| 0:35 - 1:15 | Use the 2026 dashboard. Select the NAVTTC bar, inspect the counts and reset filters. | Placement rate uses graduates as the denominator. Partner filtering changes the underlying records. |
| 1:15 - 2:00 | Press Ctrl + K or Cmd + K. Search for Maryam Tahir, open her full profile and review the enrollment and placement history. | A stable student identifier links the timeline. The interface retains an earlier job when a graduate changes employers. |
| 2:00 - 2:50 | Open Follow-ups and log a completed check for an available graduate with no previous check. Refresh the page. | A successful check updates the timeline and can start the next milestone. Failed calls schedule a retry. Browser storage survives a reload. |
| 2:50 - 3:35 | Open Reports, review Metric Definitions, then export a partner PDF. | Aggregate reports omit student contact details. Retention uses graduates for whom a retention outcome was recorded. |
| 3:35 - 4:15 | In Excel Import, load the Students template. Inspect the suggested mapping and validation preview. | Incorrect rows can be downloaded separately. A saved import can be reversed if later changes do not conflict. |
| 4:15 - 5:00 | Show Settings, reduce animations, enable the privacy mask and shrink the window. Finish by signing in as Viewer. | Responsive layouts, keyboard access, masked identities and device-local preferences support classroom demonstrations. |

Use a fresh browser profile for the initial sample figures. If you want to keep work from your earlier practice session, download a backup first. The demo password for each role is `Placement26!`.

## Explain three calculations

The values below refer to the unfiltered 2026 sample before editing.

| Measurement | Calculation | Meaning |
| --- | --- | --- |
| Placement rate | 610 / 892 = 68.4% | Graduates with at least one current placement divided by graduates. |
| Follow-up coverage | 751 / 892 = 84.2% | Graduates with a completed check divided by graduates. |
| 90-day retention | 310 / 350 = 88.6% | Retained outcomes divided by recorded retained and left-job outcomes for that milestone. |

A student with two current jobs contributes one placement to the dashboard. The latest active role supplies the job details. The dashboard graduation share uses everyone enrolled. The report's graduation rate uses graduates plus dropouts. This accounts for the different percentages shown on those pages.

## How the code works

1. Vite starts the React app. A hash route chooses sign-in, the dashboard, a directory or a dialog. Route labels also drive page metadata.
2. Zustand stores the active demo session and UI preferences. Dexie reads the persistent IndexedDB tables. The workspace applies the user's allowed rows before deriving the view.
3. A form collects input. React Hook Form and Zod validate sign-in. Academic commands check the relationships, dates, duplicate identifiers and seat limits. Spreadsheet validation calls the same commands.
4. A transaction compares the form's revision with the current database revision before writing. A conflicting edit prompts the user to reopen the record. The activity log and supported recovery information are saved with the update.
5. A live query refreshes the lists, dashboard totals, charts and reports. Exports build downloadable files locally. React renders the result and Motion animates the change if the current device supports it.

## Likely viva questions

**Why use IndexedDB?** It can store many structured student records, read related tables and group multiple writes into a transaction. Simple key-value preferences live in Web Storage.

**What happens when a user clears site data?** The browser removes the local records. A fresh visit creates sample data. An administrator can restore an exported JSON backup.

**How does the app handle motion?** Motion for React uses Framer Motion for page and panel transitions. Anime.js updates numeric counters. Recharts draws the charts. CSS handles control feedback, skeletons and dialog animation. The app reduces work on slow connections and constrained devices.

**How do you protect identities in a demonstration?** Enable the privacy mask before projecting the workspace or sign in as Viewer. Use only fictional records. Browser storage remains accessible to someone using the same device.

**What would a real institution need?** A service that authenticates each user, checks permissions on every request, keeps shared records and backups, and sends real notifications. The assignment intentionally keeps all actions local.

**How would you demonstrate the final testing?** Open TESTING.md, show the measured sign-in scores and run the test scripts. Explain that automated checks cover specific workflows, and a physical device can behave differently from an emulated viewport.

