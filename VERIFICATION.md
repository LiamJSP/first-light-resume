# Checking a change

A pull request runs the same build and Chromium suite used for production. On a release, the content check also requires every project and post to be marked ready. The GitHub Actions run for a commit is the record of what passed. [Workflow](./.github/workflows/validate.yml)

| From a checkout after `npm ci` | What it checks |
| --- | --- |
| `npm run preflight -- --release` | Required source assets and explicit publication flags, including entries in subdirectories |
| `npm run check` | Astro diagnostics and Svelte compiler warnings |
| `npm run build` | Generates `dist/`, then checks local destinations, canonical URLs, sitemap coverage, structured data and image dimensions. The limits are 8 MiB of output and 300 KiB of JavaScript. |

## Browser checks

Build the site first. Playwright starts its own preview server. On a supported Linux distribution use `npx playwright install --with-deps chromium` for Chromium and its system libraries. On macOS or Windows use `npx playwright install chromium`. Then run the same browser project as CI.

```sh
npm run test:e2e -- --project=chromium
```

The suite covers the command palette, keyboard navigation, index filters, responsive layouts and reduced motion. The optional full suite also runs Firefox, WebKit and an emulated mobile Safari profile. Install all browsers with `npm run test:e2e:install`, then run `npm run test:e2e`. On supported Linux hosts, `npx playwright install --with-deps` installs all browser libraries as well. On openSUSE or Arch with Docker, `npm run test:e2e:docker` runs the full suite in the matching Playwright image. [Browser tests](./tests/site.spec.ts) · [Playwright system requirements](https://playwright.dev/docs/intro#system-requirements)

If a release fails in Chromium, look for the failing assertion in the run log and the `chromium-failure` artifact in the run summary. CI also checks shell syntax and lints the CloudFormation templates before installing the site dependencies.
