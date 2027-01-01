# User guide

## Choose a workspace

Open the sign-in page and choose a role under **Quick Demo Role Sign-In**. The prefilled form also opens the administrator account. **Remember me** keeps the selected account across visits. Clear the checkbox to keep the session in the current tab.

| Role | Typical work |
| --- | --- |
| Admin | Manage training and graduate records, accounts, activity history, backups and resets. |
| Coordinator | Maintain the catalog, enroll students, record placements and contacts, import data and prepare reports. |
| Instructor | Review assigned batches and student profiles, update attendance and enter scores. |
| Viewer | Review results with student identities and contact details masked. |

An administrator can create or deactivate local accounts under **Users**. An Instructor account must be linked to an instructor in the training catalog. Changing an instructor's display name preserves that link.

## Find a record

Select the academic year and apply dashboard filters. Choosing an organization narrows the available courses and batches. **Reset Filters** returns to the default selection. The directory has separate controls for sorting, archived records, saved filters and visible columns.

Press **Ctrl + K** or **Cmd + K** to search across years. Type a student ID, course, batch or page name. With the privacy mask off, names, phone numbers, employers and CNICs are also searchable. Use the arrow keys and Enter to open a result. Choose **View full profile** for the complete timeline.

| Shortcut | Action |
| --- | --- |
| `/` | Open search outside a text field |
| `?` | Show contextual help |
| `Alt + S` or `Alt + P` | Open Students or Placements |
| `Alt + F` or `Alt + R` | Open Follow-ups or Reports |
| `Esc` | Close the current panel or review unsaved changes |

On a narrow screen, use **Open navigation** to reach the same sections. The user menu includes a guided tour. **Settings > Preferences** controls the starting year, date format, export format, motion, table density and reminder badges.

## Recover an edit

Reopen the same form in the same tab after an interruption. Choose **Resume draft** if the underlying records have not changed. If another tab saved an edit, reopen the current record and compare the values before submitting again.

**Settings > Activity history** supports undo for eligible archives, ended jobs and imports. Coordinators can reverse their own supported changes. Later edits to affected students can block a reversal.

## Backup and recovery

1. Sign in as **Admin** and turn off **Viewer Privacy Mask**.
2. Open **Settings > Storage & backup** and choose **Download backup**. Keep the JSON private.
3. In the destination browser, use the same menu and select **Restore backup**. Choose the JSON file and check the displayed record count.
4. Download a copy of any existing destination records before confirming. A restore replaces the local dataset. It does not merge two datasets.

The backup contains students, training records, jobs, follow-ups, accounts and reminders. It excludes preferences, drafts, undo data and prior activity. Restore accepts JSON files up to 20 MB. **Reset demo data** replaces the current dataset with the starting records.

If the workspace looks empty after restarting Vite, check the browser profile, protocol, hostname and port before restoring. See [Privacy](../PRIVACY.md) for storage boundaries.
