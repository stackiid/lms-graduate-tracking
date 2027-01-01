# Deployment

GitHub Pages is the canonical site. Netlify can serve a second copy of the same build with links back to the Pages address in its public metadata. Both hosts serve static files. Each browser origin has its own records.

## Publish on GitHub Pages

1. Put the project contents at the root of the GitHub repository. Include `.github/workflows`, `package.json` and `package-lock.json`. The compiled `dist` directory and `node_modules` are unnecessary in Git.
2. In **Settings > Pages**, choose **GitHub Actions** as the publishing source. Enable Actions for the repository if it is disabled.
3. Check **Actions > Project checks** on the default branch. Review any failures before publishing.
4. When ready, open **Actions > Publish to GitHub Pages > Run workflow** and select the default branch.
5. Open the deployment URL from the **publish** job. Check the site in a fresh browser profile and confirm HTTPS enforcement in the Pages settings.

[Project checks](.github/workflows/checks.yml) runs on pushes, pull requests and manual requests. It installs the locked dependencies and Chromium, then runs `npm run verify`. Ordinary checks have read access to repository contents.

[Publish to GitHub Pages](.github/workflows/pages.yml) runs only on a manual request from the default branch. It calls the checks again, packages the tested `dist` directory and passes the artifact to the deployment job. The publish job uses the `github-pages` environment with Pages and identity-token write permissions. A push alone does not start this workflow.

## Configure Netlify

Connect the same GitHub repository to Netlify and set the project root as the base directory. [netlify.toml](netlify.toml) selects Node.js 24, runs `npm run build && npm run check:build` and publishes `dist`. Netlify applies [the response headers](public/_headers) from that folder. Netlify's own publishing controls are independent of the manual GitHub workflow. Leave the site disconnected until you want Netlify to build it.

Netlify serves the app at its own root. The local 404 action returns there. The canonical link, social image references and sitemap still use the GitHub Pages site. Netlify branch builds and deploy previews request `noindex,nofollow`.

## How the build resolves the address

The [repository resolver](build/repository.ts) reads the following inputs in order.

| Input | Purpose |
| --- | --- |
| `GITHUB_REPOSITORY` | Owner and repository name supplied by GitHub Actions. |
| `REPOSITORY_URL` | Linked GitHub repository supplied by Netlify. |
| `SITE_URL` | Optional absolute HTTPS address when repository metadata is unavailable. |
| Git remote `origin` | Local fallback for a checkout linked to GitHub. |

The owner becomes the lowercase GitHub Pages host. Project sites keep the repository name and its capitalization in the path. If the repository name matches the account's GitHub Pages host, the site uses the domain root.

A detached archive has no public owner. Its local build uses relative images, omits the canonical URL and leaves the sitemap empty. A hosted build that cannot determine a public address fails with a configuration message. An unlinked static upload bypasses the build and cannot infer the destination.

## Check the published files

- Compare the canonical link and `og:url` in the built `index.html` with the Pages address. Both should end in a slash.
- Open `social-preview.png` at that address. The PNG and WebP share cards are 2400 × 1260 pixels. The Open Graph and X card tags use the PNG.
- Inspect `sitemap.xml` for the public entry point. Workspace routes use URL fragments and stay out of the sitemap. A project-level `robots.txt` is packaged with the site. Crawler rules for the whole host belong at the domain root.
- Open the site, visit **Reports**, refresh and return to the dashboard. Check the 404 return link with an unknown path.
- If a host or port changes, use a JSON backup to move the dataset. See [backup and recovery](docs/USER_GUIDE.md#backup-and-recovery).

To regenerate the share card, install Chromium as described in [testing](docs/TESTING.md), run `npm run generate:preview`, then rebuild. The renderer uses the original artwork and the local Inter font. No live account or student record appears in the image.
