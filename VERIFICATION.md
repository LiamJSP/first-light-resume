# Verification record

## Optional résumé comic, November 30, 2026

- Home and About select the same artwork at build time. Adding `public/resumecomic.png` selects the static comic. An absent PNG selects the lagoon with its existing motion settings.
- The desktop layout check now locates the hero figure independently of its filename. The source snapshot contains the lagoon fallback. Visual verification with the owner’s comic is pending.

## Chromium filter and keyboard repair, November 30, 2026

- GitHub Actions run 46335524842 reported five passes, one flaky project-tab focus check and one failed filter check. The Stack locator matched the Role dropdown, the Stack dropdown and a project panel on all three attempts.
- The Work and Writing indexes expose separately labeled dropdowns. Their interactive controls enable after Svelte mounts. Project arrow navigation moves focus after the selected tab updates.
- The existing Chromium checks now select the exact Stack and Sort controls and verify which projects remain and how the writing titles are ordered. Source review covered the label associations, keyboard readiness, project tags and source ZIP. The next GitHub run will supply the browser result.

## Chromium release diagnostics, November 29, 2026

- The supplied ZIP matches the previous live-site bootstrap release. The reported GitHub run reached the Chromium step and stopped before publishing.
- Setup now prints the failed step, available GitHub check annotations and the command to read the full job log. A failed Chromium run saves Playwright’s error context and any retry traces for seven days.
- Shell syntax, jq filters and the workflow’s failure-artifact condition were inspected locally. The hosted run supplies the browser results.

## Previously launched AWS site, November 28, 2026

- The input archive matched the SHA-256 of the prior 160-file one-command release. The original workstation deployment used a CloudFormation-generated S3 bucket and exposed the physical CloudFront distribution ID.
- Setup now discovers the existing site by its public hostname. It compares the initial S3 and public content, saves the physical distribution, bucket and origin path, and gives GitHub a content-publishing role. The new-install path requires `--new-site`.
- Reviewed shell syntax, workflow and CloudFormation structure, the publishing role’s resource scope and the packaged source. AWS discovery, the build and publication will run when the owner invokes setup.

## One-command openSUSE setup, November 28, 2026

- Added the root `setup.sh` for repository creation, AWS sign-in, DNS setup, GitHub Actions configuration and first-release monitoring.
- A fresh install can finish repository setup while DNS delegation is pending. Rerunning the same command resumes publication and checks that a publishing job completed.
- Reviewed Bash syntax, workflow and CloudFormation structure, and the complete source archive. Account provisioning, the Astro build and the hosted release are verified when the owner runs setup.

## AWS and GitHub Actions delivery, November 28, 2026

- Production consumes the artifact from the same run’s validation job. It applies the site stack, uploads static content, waits for CloudFront and compares the live home page, web résumé and PDF with that artifact.
- The bootstrap configures the production environment and IAM roles for the résumé repository. Workstation deployment retains SSO support.
- Release preparation used static source, shell syntax, YAML and archive checks. The first hosted workflow and AWS deployment still need to run in the owner’s accounts.

## Résumé kit refresh, November 27, 2026

- Updated the public profile, contact details and employment history from the General résumé and replaced the PDF at its existing URL.
- Added WooCommerce migration, OpenWater onboarding and dealership launch recovery case studies. Updated the Cloversight project and studio website credits using the specialist résumés.
- The home page and printable HTML résumé share the featured projects and employment records. The full Work index retains the personal and volunteer projects.
- Reviewed the source and packaged files. Build, browser and test-suite runs were outside this content update.

## Resume website update, October 7, 2026

- Added the supplied PMPlayer Ultraviolet repository URL to the project explorer, project page, and related note.
- Described Cloversight as a closed-source commercialized project designed, created, and operated by Liam in project content, notes, and both résumé formats.
- Added the “Why hire me?” section and Wikipedia Editor selected-work entry, preserving both supplied paragraphs verbatim.
- Added prominent GitHub and Stack Overflow profile badges with local SVG logos.
- Switched email and Contact navigation to Gmail, removed the standalone contact route, and removed its required-output entry from the build verifier. Updated the downloadable PDF’s visible email and mail link.
- Removed the dusk pond footer artwork while retaining the foreground grass and contact reeds.
- Added 160 ms UI transitions, animated gradient highlights and selection overlays, and a 220 ms window shade transition. Existing reduced-motion overrides remain in place.
- Source-only syntax checks passed for 27 TypeScript, Astro frontmatter, and inline script blocks. Production content preflight passed. Project metadata, local routes/assets, supplied URLs, CSS delimiter balance, badge SVG markup, and PDF content/mail links passed static checks.
- Both updated PDF pages were rendered and visually inspected; the PDF remains two pages and page two’s extracted text is unchanged.
- No project build, deployment, or browser test suite was run. The updated ZIP excludes previous generated `dist` output; regenerate it with your build before deploying.

## Content update, September 30, 2026

- Replaced sample personal details, experience, skills, projects, and essays with the supplied resume and project notes.
- Added four project Markdown files and three short factual project notes. Project dates use “Recent work” because exact dates were not supplied.
- Removed the quote banner, quote collection, rotation code, and banner styles.
- Added the supplied resume unchanged as `public/resume.pdf`, with PDF download links requesting a new tab. Kept `/resume/` as an HTML alternative.
- Replaced the oak-bough SVG unchanged and regenerated its static motion fallback.
- Build now removes old generated output before regenerating routes.
- `npm run check`: 0 Astro errors, warnings, or hints; 0 Svelte compiler warnings across 3 components.
- `REQUIRE_FINAL_CONTENT=1 npm run preflight`: passed.
- `npm run build`: passed, 14 HTML pages; 121 output files, 1.79 MiB total, 55.8 KiB JavaScript.
- Asset byte checks, XML parsing, PDF link attributes, quote removal, and search index checks passed.
- Browser checks could not execute: the standard Chromium download was truncated, and an alternative Chromium binary exited before launch with SIGTRAP. Desktop/mobile visual review and the cross-browser Playwright matrix remain unverified in this environment. Existing test fixtures were updated for the new project names and copy.

## Historical verification

The following records describe earlier versions; their live Lighthouse scores and browser findings are not results for this content update.

Validated on 2026-09-20:

- `npm run check`: 0 Astro errors, warnings, or hints; 0 Svelte compiler warnings across all five islands.
- `npm run build`: 16 routes; local-link, canonical, description, language, focusable skip target, heading-order, image-alt, image-dimension, size, JavaScript-budget, SVG tile-dimension, and SVG animation-wrapper checks passed.
- Built output: 1.30 MiB total and 61.7 KiB of client JavaScript.
- `cfn-lint` was not installed in the build workspace; the deploy script runs AWS `validate-template` before making changes.
- `bash -n`: all deployment scripts passed syntax checks.
- `npm audit --omit=dev`: 0 vulnerabilities.
- Strict production preflight correctly rejects the nine marked draft Markdown files.

## Live Lighthouse and WCAG review

PageSpeed Insights ran Lighthouse 13.4.1 against the deployed home page on 2026-09-20:

| Profile | Performance | Accessibility | Best practices | SEO | FCP | LCP | TBT | CLS |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Mobile, emulated Moto G Power / slow 4G | 100 | 97 | 100 | 100 | 1.1 s | 1.3 s | 0 ms | 0 |
| Desktop | 100 | 100 | 100 | 100 | 0.3 s | 0.3 s | 0 ms | 0.03 |

The sole scored mobile failure was five taskbar links losing their accessible names when their visible labels were hidden by the phone breakpoint. The links now carry explicit labels, and CI requires a 100 accessibility score. Lighthouse also reported an unscored intrinsic-image-size diagnostic; all affected icons now have explicit dimensions and the production verifier checks every built image.

The browser review covered home, work, résumé, writing, about, contact, a case study, an essay, and the 404 response. It found no broken foreground images, missing alt attributes, duplicate IDs, unnamed visible controls, or horizontal overflow. Keyboard checks passed for the project tabs, command palette and motion control. The review additionally corrected skip-link focus transfer, the home/404 heading outline, command-input focus visibility, toolbox panel reachability, and standalone 24 px target sizing.

This is a WCAG 2.2 AA-oriented engineering audit, not a legal certification; content clarity and assistive-technology testing with real users remain ongoing responsibilities.

The 28-test Playwright matrix covers desktop Chrome, Firefox, WebKit, and mobile Safari profiles, including accessible names/focus/heading/image checks plus 390 × 844 phone and 820 × 1180 portrait-tablet layout assertions. Browser execution was not available in the build workspace, so run this final cross-browser pass on the openSUSE workstation before deployment:

```bash
npm run test:e2e:install
npm run test:e2e
```

If Tumbleweed lacks a browser runtime library, use the included version-matched container runner:

```bash
npm run test:e2e:docker
```

## Follow-up build, 2026-09-23

The corrected reeds and top flora offsets now use the desktop/tablet values supplied after visual review. In response to the Lighthouse waterfall, the build inlines its page styles and renders the taskbar and command palette as Astro HTML with their behavior in the existing site script. This removes the render-blocking CSS request and removes `client:load` Svelte islands from the home page. Svelte remains for the work explorer and other controls when they become visible.

The home document grew from about 12.7 KB to 19.4 KB gzip, while the separate CSS request of about 7.5 KB gzip disappeared. This trades cross-page CSS caching for one fewer request on first load; the total transferred bytes for a cold home load are similar. The rebuilt output has 16 pages, 1.69 MiB of files, and 55.6 KiB of JavaScript across all routes. `npm run check` reports no errors or warnings, and `npm run build` passes its static, SEO, and initial-load checks. These are local build measurements; the Lighthouse savings and the CloudFront response have not been measured again on the deployed site.

The browser matrix still needs to run on a workstation or the provided Docker runner. In this workspace the Playwright Chromium download returned a truncated archive, so no new browser screenshots or runtime test results are claimed for this follow-up.

## Layout polish, 2026-09-24

The published desktop page was reviewed from the opening quote band through contact and the footer. It currently computes the contact reeds at `right: -110px`, while the project source uses the requested `right: -1.875rem`. The new build scopes that inset explicitly to the home contact window and the standalone contact page. Publishing the new build is required before the live site changes.

The footer pond now fills the viewport width and reaches the document bottom beneath the fixed taskbar. A static crop of the pond replaces the small-screen divider, retaining a centered, legible caption without motion on narrow portrait screens. The quote band is shorter, the gaps between desktop windows are tighter, and the long pinned sunrise scene takes less scrolling. The printed résumé switches back to normal document flow.

`npm run check` and `npm run build` pass with 16 generated pages. The site could not be served locally in this workspace, so the final CSS changes still need a desktop and portrait-mobile visual pass after deployment. Existing sample experience, skills, projects, and quotes require the site owner's real content before public recruiting use.

## Review scrolling and case-study artwork

In Chrome or Firefox, record a scroll from Selected Work through the sunrise and back at the same viewport size. Use the browser’s Performance panel to inspect frame times during the transition. Window measurements should appear after a resize, font load or panel resize. Ordinary scroll frames should update the progress bar and layer opacity without walking the page layout.

Open the dealership case study and scroll to “More about my work.” Its text should be visible immediately, its cloud illustration should sit along the lower edge, and the Work tab should stay selected. On Home, Pause motion should stop the moving artwork while keeping the scene text readable.
