# Checking a change

A pull request runs the same build and Chromium suite used for production. On a release, the content check also requires every project and post to be marked ready. The GitHub Actions run for a commit is the record of what passed. [Workflow](./.github/workflows/validate.yml)

| From a checkout after `npm ci` | What it checks |
| --- | --- |
| `npm run preflight -- --release` | Required source assets and explicit publication flags, including entries in subdirectories |
| `npm run check` | Astro diagnostics and Svelte compiler warnings |
| `npm run build` | Generates `dist/`, then checks local destinations, canonical URLs, sitemap coverage, structured data and image dimensions. The limits are 8 MiB of output and 300 KiB of JavaScript. |

## When Actions reports a missing file

On failure, preflight prints the checked-out Git commit when available. It also reports whether the commit contains the exact path and flags a matching filename under different capitalization or in another directory.

For example, to check the homepage's Location component from anywhere in your checkout, replace `RUN_SHA` with the failing commit from the Actions log. Fetch the branch first if that commit is missing locally.

```sh
git ls-tree --full-tree RUN_SHA -- src/components/Location.astro
```

An empty result means that exact path is absent from the commit. If the file exists only on disk, stage it, commit it and push the branch used by the workflow. Open the run for the new commit. Re-running the old job uses the original revision.

## Browser checks

Build the site first. Playwright starts its own preview server. On a supported Linux distribution use `npx playwright install --with-deps chromium` for Chromium and its system libraries. On macOS or Windows use `npx playwright install chromium`. Then run the same browser project as CI.

```sh
npm run test:e2e -- --project=chromium
```

The suite covers the command palette, keyboard navigation, index filters, responsive layouts and reduced motion. The optional full suite also runs Firefox, WebKit and an emulated mobile Safari profile. Install all browsers with `npm run test:e2e:install`, then run `npm run test:e2e`. On supported Linux hosts, `npx playwright install --with-deps` installs all browser libraries as well. On openSUSE or Arch with Docker, `npm run test:e2e:docker` runs the full suite in the matching Playwright image. [Browser tests](./tests/site.spec.ts) · [Playwright system requirements](https://playwright.dev/docs/intro#system-requirements)

If a release fails in Chromium, look for the failing assertion in the run log and the `chromium-failure` artifact in the run summary. CI also checks shell syntax and lints the CloudFormation templates before installing the site dependencies.

## December 2 accessibility audit

The browser suite includes regression checks for panel collapse, focus above the taskbar, Go to result visibility, empty and accented searches, and pausing the clock. Use the audit workbook for retest results.

| Audit IDs | What to check on the updated site |
| --- | --- |
| A11Y-01, 12 | On Home, About, the HTML résumé and detail pages, Tab and Shift+Tab at 390 × 844 and 320 × 256. Check the whole focus outline. Collapse a window and use a screen reader’s heading and link lists before and after reopening it. |
| A11Y-02, 11, 13, 14 | Open Go to with the button and Ctrl/Cmd+K. Cycle the entire list in both directions. Try `about`, `zzzx`, `resume` and `résumé`. Listen for the empty message, check the selection in Windows Contrast Themes, and confirm the Enter destination and Escape return focus. Pressing slash alone should leave the dialog closed. |
| A11Y-03, 04, 05 | Scroll through the Home and About landscapes and the active orange title bars. Sample the painted backgrounds under scenic text, links, window titles and taskbar labels, including hover and focus, with motion on and paused. |
| A11Y-06, 07, 09 | Read all four comic panels through the adjacent description. Follow the artist credit, full-size image and footer About link. Pause the clock across a minute boundary, then resume and check the current time. |
| A11Y-08 | In a dedicated PDF reader with a screen reader, navigate from the name (H1) to three sections (H2) and four employers and two projects (H3). Check reading order, list items and the five link names. |
| A11Y-10, 15 | At 320 CSS px and Firefox 200% zoom, move from Web to Delivery with End. Repeat with line height 1.5, paragraph spacing 2em, letter spacing 0.12em and word spacing 0.16em. Read both long case-study titles and the résumé email without horizontal page scrolling. |
