# First Light

An Astro 7 personal portfolio and writing site for `liamshermanparris.ca`, using small Svelte islands and modern CSS without a CSS framework.

## Connect the live site from openSUSE

With GitHub CLI signed in to your intended account, run this command in the extracted project folder.

```bash
bash setup.sh
```

Setup verifies the CloudFront distribution serving `liamshermanparris.ca` and its S3 bucket and origin path before configuring GitHub. It connects a private `first-light-resume` repository by default, pushes `main`, and follows the first release through its live checks. The publishing role uploads the site files and refreshes the existing distribution. To see the AWS target first, run `bash setup.sh --inspect`.

For a genuinely new AWS installation, use `bash setup.sh --new-site`. Repository options, profile selection and recovery are in [DEPLOYMENT.md](./DEPLOYMENT.md).

## What is included

- Home, work index, project pages, PDF and HTML résumé, writing index, project notes, about, email contact links, RSS, JSON search index, sitemap, and 404 pages.
- A twinkling night sky and foreground grass and reeds with reduced-motion and narrow-screen fallbacks.
- Featured case studies on WooCommerce, Cloversight, OpenWater and a dealership launch recovery, plus GitHub, Stack Overflow and LinkedIn profile links.
- Brief UI transitions that respect reduced-motion preferences.
- Keyboard-accessible project explorer, toolbox tabs, window shade controls, command palette, motion pause, local date/time, copy-email fallback, and print résumé.
- Responsive layouts for portrait phones, tablets, and desktop.
- Reduced-motion behavior plus a frame-time fallback that removes composited scroll work on slow or software-rendered devices.
- Self-hosted fonts and supplied SVG art; no third-party requests and no analytics.
- Private S3 origin, CloudFront OAC, ACM certificate, Route 53 records for both domains, canonical `.ca` redirects, security headers, and cache policy in CloudFormation.
- GitHub Actions checks pull requests and publishes validated builds from `main` to AWS through OIDC. The release checks the live HTML and résumé PDF against the build.

## Local development

```bash
npm ci
npm run test:e2e:install
npm run dev
```

Run `npm run check`, `npm run build`, and `npm run test:e2e` before shipping. `npm ci` installs the Playwright test package but intentionally does not download its browser binaries; `npm run test:e2e:install` performs that separate one-time download.

Playwright does not list openSUSE among its officially supported Linux hosts. If a downloaded browser reports missing shared libraries on Tumbleweed, run the same suite in the version-matched official container instead:

```bash
npm run test:e2e:docker
```

See [CONTENT.md](./CONTENT.md) for content locations and resume updates. The copy reflects the supplied resume and project notes. Production preflight can check for remaining draft flags with `REQUIRE_FINAL_CONTENT=1`.

The crawlability checks, metadata, structured data, URL behavior, and live checks are recorded in the [technical SEO audit](./SEO-AUDIT.md).
