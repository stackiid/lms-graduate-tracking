# Deployment

[Open LMS on Vercel](https://lms-graduate-tracking.vercel.app/)

## Publish on Vercel

Use the directory containing `package.json` as the project root. [vercel.json](vercel.json) selects Vite, runs `npm run build && npm run check:build` and serves the contents of `dist`. The application needs no API keys.

The [hosting configuration](build/repository.ts) sets the canonical address to `https://lms-graduate-tracking.vercel.app/`. Local builds and mirrors use the same address for the canonical link, Open Graph tags, social preview images, sitemap and sitemap reference in `robots.txt`. Preview deployments with `VERCEL_ENV=preview` request `noindex,nofollow`.

Each origin has its own browser storage. Moving from a mirror to Vercel creates a separate workspace in the same browser. To carry your records across, follow [backup and recovery](docs/USER_GUIDE.md#backup-and-recovery).

## Publish on GitHub Pages

1. Put the project contents at the root of the GitHub repository. Include `.github/workflows`, `package.json` and `package-lock.json`. The compiled `dist` directory and `node_modules` are unnecessary in Git.
2. In **Settings > Pages**, choose **GitHub Actions** as the publishing source. Enable Actions for the repository if it is disabled.
3. Check **Actions > Project checks** on the default branch. Review any failures before publishing.
4. When ready, open **Actions > Publish to GitHub Pages > Run workflow** and select the default branch.
5. Open the deployment URL from the **publish** job. Check the site in a fresh browser profile and confirm HTTPS enforcement in the Pages settings.

[Project checks](.github/workflows/checks.yml) runs on pushes, pull requests and manual requests. It installs the locked dependencies and Chromium, then runs `npm run verify`. Ordinary checks have read access to repository contents.

[Publish to GitHub Pages](.github/workflows/pages.yml) runs only on a manual request from the default branch. It calls the checks again, packages the tested `dist` directory and passes the artifact to the deployment job. The publish job uses the `github-pages` environment with Pages and identity-token write permissions. A push alone does not start this workflow.

On GitHub Actions, the recovery page uses `GITHUB_REPOSITORY` to return to the project's own path. Account sites return to the host root.

## Configure Netlify

Connect the same GitHub repository to Netlify and set the project root as the base directory. [netlify.toml](netlify.toml) selects Node.js 24, runs `npm run build && npm run check:build` and publishes `dist`. Netlify applies [the response headers](public/_headers) from that folder. Netlify's own publishing controls are independent of the manual GitHub workflow. Leave the site disconnected until you want Netlify to build it.

Netlify serves the app at the domain root. The 404 return link stays on that host. Netlify branch builds and deploy previews request `noindex,nofollow`.

## Check the published files

- Compare the canonical link and `og:url` in the built `index.html` with the Vercel address. Both should end in a slash.
- Open the [social preview](https://lms-graduate-tracking.vercel.app/social-preview.png). The PNG and WebP share cards are 2400 × 1260 pixels. The Open Graph and X card tags use the PNG.
- Inspect [sitemap.xml](https://lms-graduate-tracking.vercel.app/sitemap.xml) for the public entry point. Workspace routes use URL fragments and stay out of the sitemap. Check that [robots.txt](https://lms-graduate-tracking.vercel.app/robots.txt) points to the Vercel sitemap.
- Open the site, visit **Reports**, refresh and return to the dashboard. Check the 404 return link with an unknown path.

To regenerate the share card, install Chromium as described in [testing](docs/TESTING.md), run `npm run generate:preview`, then rebuild. The renderer uses the original artwork and the local Inter font. No live account or student record appears in the image.
