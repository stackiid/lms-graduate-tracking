# Contributing to LMS

## Prepare a workspace

Use a separate browser profile for development. That keeps test imports and resets away from records you want to retain. From the project root, install dependencies and start Vite.

```sh
npm ci
npm run dev
```

The [architecture guide](docs/ARCHITECTURE.md) lists the modules that own the interface, data rules and storage. Use the local UI components when adding a control so it inherits the keyboard behavior and focus styles of the surrounding page.

## Follow the change through the application

A change to one record can affect several screens. For example, ending a placement can move a graduate back to **Seeking** and change employment totals in a partner report. Check the underlying calculation as well as the row that initiated the edit.

| Change | Check before review |
| --- | --- |
| New academic rule | Exercise individual entry and spreadsheet import. Cover both accepted and rejected values. |
| Report calculation | Check the denominator, filtered rows and export. Include a cohort with no matching records. |
| Stored field | Test an existing browser database and the JSON backup reader. |
| Interface interaction | Exercise keyboard input, focus after closing a dialog, narrow layouts and reduced motion. |
| Hosting or sharing | Check the generated URLs for a project subdirectory and an account site. |

## Submit a change

Install Chromium with `npx playwright install chromium`, then run `npm run verify`. The [testing guide](docs/TESTING.md) explains how to isolate failures.

Describe the problem, the user-visible result and the checks you ran. Include any steps needed to reproduce a data issue with fictional records. Leave local dependencies, compiled output, private exports and authentication material out of the change. Use the [security reporting guidance](SECURITY.md) for sensitive findings.
