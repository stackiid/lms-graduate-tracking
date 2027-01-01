# Architecture

LMS runs as a static React application. The hosting service delivers the application files. Record reads, writes, searches and report calculations run in the browser.

## Navigation and scope

[The application entry point](../src/main.tsx) uses React Router's `HashRouter`. Opening `#/dashboard/students` requests the same HTML document as `#/login`. The fragment selects the view after the document loads. The workspace loads on demand after sign-in.

[Workspace](../src/features/Workspace.tsx) subscribes to `readSchool` through a Dexie live query. [The academic model](../src/academics/model.ts) applies role and instructor scope before the workspace displays records. Zustand holds session and interface state. [Page metadata](../src/lib/pages.ts) uses fixed labels and descriptions to keep personal details out of titles and social tags.

## How a record changes

1. [The editor](../src/academics/Editor.tsx) opens a snapshot of the current data. It uses [form definitions](../src/academics/forms.ts) to construct the fields and keeps unsaved values in the tab.
2. [The command handler](../src/academics/commands.ts) validates the submitted values against the snapshot and returns the affected records. [Spreadsheet imports](../src/outcomes/imports.ts) apply the same rules to each row before committing the accepted set.
3. [The database layer](../src/lib/db.ts) checks the revision, active account and permissions. A single transaction writes the records, activity entry and any recovery data. A stale revision stops the transaction.
4. The live query refreshes. [Dashboard calculations](../src/lib/records.ts) and [employment metrics](../src/outcomes/tracking.ts) read the updated records.

## IndexedDB layout

The `lms-tracking-demo` database starts with fictional cohorts and local accounts.

| Table | Contents |
| --- | --- |
| `students` | Student profiles, enrollment history, jobs, checks and reminders |
| `catalog` | Organizations, courses, instructors and batches |
| `users` | Local account details, role and linked instructor |
| `state` | Revision counter for concurrent writes |
| `activity` | Sign-ins, edits, imports and recovery events |
| `recovery` | Before and after records for changes that support undo |

Undo compares the saved result with the current records to protect subsequent edits. Restoring a backup takes a different path. [The backup reader](../src/system/backup.ts) validates the incoming dataset before the database replaces existing records.

See [privacy and local data](../PRIVACY.md) for storage lifetimes and [deployment](../DEPLOYMENT.md) for public URLs and static files.

