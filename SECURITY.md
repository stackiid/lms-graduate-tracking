# Security

## Intended use

LMS is a browser-local workspace for fictional training records. The sign-in form and role selections demonstrate access rules. A person who controls the browser can inspect or change its storage. Keep real student identities, national identification numbers, payroll data and private credentials out of this installation.

Use a separate browser profile for shared presentations. A GitHub Pages project path does not isolate one application from another on the same domain.

## Controls and limits

- **Role checks** restrict menus, record edits, imports and administrative actions. Viewer mode masks student identities. Client-side checks provide no trusted identity boundary.
- **Record validation** checks dates, required fields, duplicates, batch capacity and score ranges. CNIC checks cover format and local uniqueness only.
- **Concurrent edits** compare the editor's revision with the current database before a write. Reopen a stale record and reconcile the changes before saving.
- **Submission limits** allow five sign-in attempts and twenty record submissions in separate 30-second windows per tab. A successful sign-in clears its limit. Hidden form fields catch some automated submissions. A user can bypass these controls by changing browser storage.
- **File handling** limits spreadsheet size, rejects formulas in the imported worksheet and checks backup structure before a restore. Treat exported files as sensitive whenever they contain personal fields.

## Host configuration

Use HTTPS and enable enforcement at the hosting provider. The application also upgrades HTTP navigation outside the local loopback hosts. The files in [public/_headers](public/_headers) and [vercel.json](vercel.json) apply only on hosts that interpret them. Check the actual site response headers when changing hosts.

Browser bundles and public metadata can be read by anyone who visits the site. Keep access tokens, private keys and service credentials out of the repository and frontend configuration.

## Reporting a concern

Use a private channel to reach the repository maintainer. If private vulnerability reporting is enabled, use the repository's **Security** tab. Provide the affected page, role, browser, expected behavior and steps to reproduce with synthetic data. Omit session contents, student records, backups and credentials.
