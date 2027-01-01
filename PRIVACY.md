# Browser data and demo safeguards

This project is a frontend assignment. Use fictional data throughout. Anyone with access to the same browser profile may be able to inspect the records, exports or session values.

## Where the app stores information

| Storage | Contents | Lifetime |
| --- | --- | --- |
| IndexedDB, `lms-tracking-demo` | Students, catalog, enrollment history, jobs, follow-ups, users, activity log, recovery data and revision | Until changed, replaced, cleared or evicted by the browser |
| localStorage | Remembered sign-in when selected, consent choice, preferences, saved views and optional page counts | Across visits on this site |
| sessionStorage | Temporary sign-in, current filters, privacy mask, recent views, drafts and submission timestamps | Current tab session |
| Downloads | Requested reports, templates, rejected rows and JSON backups | Managed as ordinary files on the user's device |

The app serves fonts and icons locally. It sets no advertising or tracking cookies and sends no analytics events to third parties. A static host will receive requests for the page and its assets. Its access logging is separate from application analytics.

## Consent and page counts

1. Choose **Essential only** or **Allow analytics** in the banner. **Customize** opens the preferences dialog. Leaving the choice unanswered keeps optional counting off.
2. If enabled, an aggregate counter increments when opening an app view. Its key comes from a fixed list of page categories. Student identifiers, URLs, search terms, passwords, field values and timestamps are excluded. The site stores no analytics identifier.
3. Use **Settings > Preferences > Cookies & storage** to inspect page counts. Clear the totals while keeping the choice, or turn off local analytics to remove the totals. Open tabs receive the change. The same controls are available at sign-in.
4. The activity log records operational changes such as sign-ins and edits separately from optional navigation counts. A data reset clears records and history and reseeds the demonstration. It leaves browser-wide preferences intact. Clear the site's storage to remove all local app data. Saved downloads remain on disk.

## Validation and limits

- The demo password and four roles are public teaching examples. No identity provider, API token or backend is used. Role checks and masking apply within this interface.
- Sign-in and data entry forms include an off-screen field to detect automated submissions. Sign-in allows five credential attempts in 30 seconds per tab. A successful sign-in clears that limit. Record submissions use a separate 20-attempt window over 30 seconds. A new session or manual storage changes can bypass local controls.
- Input validation covers required fields, duplicate records, cohort capacity, dates, scores and contact formats. Database revisions prevent an old editor or stale import preview from overwriting a newer edit. Spreadsheet imports have size and row limits. CSV cells that could be interpreted as formulas are escaped.
- The privacy mask limits visible identities and selected export fields. A full JSON backup contains readable contact and account data. Keep demo downloads private, especially during screen sharing.
- Device time drives reminders. They appear inside the workspace. The app cannot send messages or run scheduled jobs when closed.

