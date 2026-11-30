# Technical SEO audit

Checked against the generated static HTML and the repository's CloudFront template. This is a code audit, not a live crawl of the deployed domain.

## In place

| Area | Result |
| --- | --- |
| Crawlable content | Astro prerenders headings, body copy, project links, and essay links into HTML. The Svelte islands enhance those pages without supplying the only copy or links. |
| Titles and descriptions | Every route has a distinct title and description. The work index and résumé now describe their purpose in terms a prospective employer can recognize. |
| Canonical URLs | Every page emits an absolute canonical URL and matching `og:url`. The CloudFront viewer-request function redirects alternate hosts, extensionless clean URLs, and explicit `index.html` URLs to the primary trailing-slash URL when there is no query string. Query-bearing primary requests continue to serve the page with its canonical tag. |
| Discovery | `robots.txt` links to the generated sitemap index. The sitemap contains the 13 canonical pages and excludes the `noindex` 404 page; that error page also omits canonical and structured-data URLs. Both work and writing entries have server-rendered internal links. |
| Structured data | Pages publish linked `Person`, `WebSite`, and `WebPage` entities. The About page is a `ProfilePage`; project case studies have `Article` data, and essays have `BlogPosting` data with their actual Markdown publication and optional update dates. No placeholder profile URLs are added as `sameAs`. |
| Language and sharing | HTML uses `en-CA`. Open Graph and Twitter metadata use each page's title and description; published essays expose article dates. |
| Validation | `npm run build` checks canonical URLs, sitemap coverage, noindex on 404, JSON-LD, link targets, and image dimensions. |

## Before publishing

The site copy now reflects the supplied resume and project notes. The quote banner and sample content have been removed. See `CONTENT.md` for content and resume maintenance. Strict production preflight passes. Structured data reflects the supplied copy; it does not verify career claims.

After deploying, inspect the live response status and canonical header markup on the primary and alternate domains, then submit `https://liamshermanparris.ca/sitemap-index.xml` in Google Search Console. Local builds cannot verify CloudFront behavior, search indexing, or rich-result eligibility.

## Sources

- [Google Search Central: canonicalization](https://developers.google.com/search/docs/crawling-indexing/canonicalization)
- [Google Search Central: page descriptions](https://developers.google.com/search/docs/appearance/snippet)
- [Google Search Central: Article structured data](https://developers.google.com/search/docs/appearance/structured-data/article)
- [Google Search Central: ProfilePage structured data](https://developers.google.com/search/docs/appearance/structured-data/profile-page)
- [Astro sitemap integration](https://docs.astro.build/en/guides/integrations-guide/sitemap/)
- [AWS CloudFront Functions event structure](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/functions-event-structure.html)
