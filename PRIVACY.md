# Privacy and local data

LMS runs in the browser. The application does not send student records to an application server. The static hosting provider receives requests for pages, scripts, fonts and other assets. Its access logs are separate from the optional counts described below.

## What this browser keeps

| Location | Data | Lifetime |
| --- | --- | --- |
| IndexedDB | Student and staff records, catalogs, jobs, check-ins, activity and undo data | Until replaced, cleared or evicted by the browser |
| Local storage | Remembered sign-in, display preferences, saved views, consent and optional page counts | Across visits on the same origin |
| Session storage | Temporary sign-in, tab filters, privacy mask, drafts, recent views and submission times | Current tab session |
| Download folder | Reports, templates, rejected rows and backups you choose to save | Until someone removes the files |

An origin consists of the protocol, host and port. Different directories under the same origin can share storage. Two copies hosted under the same GitHub Pages account can therefore see the same local database. Use separate browser profiles when independent datasets matter.

## Optional analytics

With no decision or **Essential only**, page counting stays off. **Allow analytics** stores a count for each page category. The counters exclude student IDs, account names, search terms, timestamps and form entries.

Open **Cookie preferences** at sign-in or **Settings > Preferences > Cookies & storage** in the workspace. **Clear view counts** deletes totals while keeping counting enabled. Switching analytics off deletes the totals and stops counting. Other open LMS tabs receive the change.

The activity history records sign-ins and changes to local records independently of page counts. The application sets no advertising cookies.

## Sharing and removal

Use **Viewer Privacy Mask** before sharing the screen. Check each export before sending it. A backup contains readable contact and account fields, and rejected rows may contain the original input.

Signing out ends the local session. **Reset demo data** replaces records with a fresh sample and clears prior activity and undo history. To remove records and preferences together, clear the site's storage in your browser. This can affect other applications on the same origin. Delete downloaded files separately.

See [backup and recovery](docs/USER_GUIDE.md#backup-and-recovery) before clearing a browser profile.
