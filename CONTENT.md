# Editing the portfolio

| Change | Source |
| --- | --- |
| Employment, contact, skills, availability or profile links | [Shared profile data](./src/data/site.ts) |
| Downloadable résumé | Replace [public/resume.pdf](./public/resume.pdf) with a tagged PDF. Use the name as H1, sections as H2, and employers and projects as H3. Preserve the lists and links when exporting. The HTML résumé reads the profile data separately. |
| Case study | Add or edit a Markdown file in [projects](./src/content/projects). |
| Blog post | Add or edit a Markdown file in [writing](./src/content/writing). |

## Publish a blog post

Create a file such as `src/content/writing/checking-a-catalog.md`. Its filename becomes `/writing/checking-a-catalog/`. Keep the filename when revising a published post so existing links keep working.

Start with the fields below, using the article’s own title, description, date, topic and estimated reading time. Write the article below the closing delimiter. Second-level headings appear in its table of contents.

```yaml
---
title: Checking a migrated catalog
description: How I compared the original product pages with their WooCommerce replacements.
publishDate: 2026-12-01
topic: Web development
readTime: 3 min
featured: false
draftContent: true
---
```

Run `npm run dev` to preview the post. Set `draftContent: false` when it is ready. Production checks block a release that includes a draft. Set `featured: true` to make the post eligible for the four newest featured spots on Home. To mark a revision, add `updatedDate` and keep the original `publishDate`.

Commit the file and merge or push to `main` on the configured repository. The build generates the article, writing index, RSS, sitemap and search entry from the same file. [Published example](./src/content/writing/cloversight.md) · [Release guide](./DEPLOYMENT.md)

## Edit a case study

Every project appears in the work browser on Home, sorted by `order`. Give a new entry a distinct order and set `featured: true` to include it on the HTML résumé. Use `roleFocus` when the responsibilities need more context than the formal job title. Quote a single year, such as `years: '2024'`, or omit the field when the date is unknown. [OpenWater example](./src/content/projects/openwater-integrations.md) · [Field definitions](./src/content.config.ts)

## Artwork

*Gator Days* is credited to @FieldExplores. The Home and About windows share [the artwork component](./src/components/ProfileArtwork.astro). The footer credit links to the artist’s Instagram using `site.resumeComicUrl`. An empty value leaves the credit as plain text. Select the image to open the original [PNG](./public/resumecomic.png), or use the description button in the upper corner to read the four panels as text. When replacing the artwork, update its credit, short alternative, panel description and dimensions. Removing the PNG selects the illustrated lagoon at the next build.

The [Location window](./src/components/Location.astro) shows the South Shore introduction. When the original Bluenose II photograph is present at `src/assets/bluenose.webp`, Astro also generates responsive display sizes and links to the full-size image.
