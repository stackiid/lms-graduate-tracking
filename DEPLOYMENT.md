# Static deployment

The supplied `dist` directory runs on a static HTTP server on localhost. Use Node.js 24 and `npm ci` in the extracted folder, then `npm run preview`. Open the address Vite prints. Double-clicking the HTML file can block JavaScript modules.

## Before public hosting

Set the public build variable `SITE_URL` to the actual HTTPS address, including any directory prefix. It is used for the canonical URL, social metadata, sitemap, crawler instructions and static 404 return path. Use a public address only. Never include a password or token.

For a local build in Windows PowerShell, substitute your actual domain for the example below.

```powershell
$env:SITE_URL = "https://school.example.org/lms/"
npm ci
npm run build
npm run check:build
```

For a local build on macOS or Linux, use the following commands.

```sh
npm ci
SITE_URL=https://school.example.org/lms/ npm run build
npm run check:build
```

The default build uses the reserved example address `https://lms.example.org/`. It works locally. External shares and indexing need a build with the actual public URL. Changing the deployment address requires rebuilding. Vite uses relative asset paths so static files can live at the root or under a directory.

## Hosting options

| Host | Configuration |
| --- | --- |
| Netlify | Use the project root. The included `netlify.toml` builds with npm and publishes `dist`. Add SITE_URL in the build environment. The build copies `public/_headers` to the published folder. |
| Vercel | Use the project root and the Vite framework preset. `vercel.json` sets the build, output folder and response headers. Add SITE_URL in the deployment environment. |
| Other static server | Copy the contents of `dist` to the directory matching SITE_URL. Serve the supplied `404.html` with HTTP status 404 for unknown paths. Configure equivalent headers and an HTTP-to-HTTPS redirect on the host. |

## Deployment checks

1. Configure a domain with an active TLS certificate and force HTTPS at the host. The app includes an early HTTP upgrade outside localhost, 127.0.0.1 and IPv6 loopback. The hosting configurations specify Strict-Transport-Security for HTTPS responses. A frontend script cannot issue a certificate or secure an initial HTTP response. For LAN testing use an HTTPS development proxy.
2. Serve the site over HTTPS and confirm HTTP requests redirect. Confirm that a missing file returns the custom 404 page. Existing routes use hash navigation, so no catch-all rewrite to index.html is needed.
3. Inspect the built `index.html`, `robots.txt`, `sitemap.xml` and `social-preview.png`. The sitemap lists only the public entry page. Authenticated views use hash routes and receive a noindex directive. Keep the sitemap at the published base URL. If hosting under a prefix, merge the crawler instructions into the origin's root robots file when you control it.
4. Test a fresh profile and an existing profile. Protocol, domain and port each affect browser storage. Moving the app to a different origin starts a separate database. A backup can carry demo records to another origin.
5. Run Lighthouse on the deployed entry page once hosting is configured. Network latency, server compression, cache headers and device load can change the results.

No cloud account, paid service, API key or database server is needed to run this project locally. No public site was created as part of the ZIP handover.

