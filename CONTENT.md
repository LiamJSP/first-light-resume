# Site content

The public profile combines the General résumé’s employment history with selected examples from the specialized résumés. Update the contact details, availability, experience and skills in `src/data/site.ts`. The home and HTML résumé pages use the same role records.

## Résumé download

`public/resume.pdf` is the General résumé supplied in the audited kit. Download links continue to use `/resume.pdf`. The printable HTML résumé at `/resume/` adds links to case studies. When updating the résumé, replace the PDF and reconcile the shared role records with the new work history.

## Projects and writing

Project entries live in `src/content/projects/`. Mark a project as `featured` to include it on the home page and HTML résumé. The Work index includes every project, sorted by `order`. Use the `links` field for product, repository and public case-study URLs. Individual project dates use “Recent work” when dates are unavailable. The OpenWater systems onboarding entry spans the employment period.

Project notes live in `src/content/writing/`. Keep the original publication date when revising a note and set `updatedDate` for the revision.

Set an optional `roleFocus` on a case study when the responsibilities need context beyond the formal job title. It appears under the project name in Selected Work.

## Contact and profiles

Contact actions use the Outlook address in `src/data/site.ts`. Developer profiles are rendered by `src/components/ProfileBadges.astro`.

## Home and About artwork

The Gator Days window uses `public/resumecomic.png`. On Home and About, clicking the image opens the address in `site.resumeComicUrl` in `src/data/site.ts`. Change that one value to switch destinations, or set it to `''` to turn off the image link. The separate “You need this comic in your life” link opens the PNG.

Push the change to `main` to publish it through the existing release workflow. Removing the PNG restores the lagoon at the next build. The comic’s alt text lives in `src/components/ProfileArtwork.astro`.

The PNG counts toward the existing 8 MiB limit for the built site.

## SVG

`public/assets/foreground/oak-bough-moss.svg` is the supplied corrected file. `npm run build` regenerates its static reduced-motion variant.

## Validation

Run `npm run check`, `REQUIRE_FINAL_CONTENT=1 npm run preflight`, `npm run build`, and `npm run test:e2e` before deploying.
