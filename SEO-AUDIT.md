# Search and sharing

| Output | Source |
| --- | --- |
| Page titles, descriptions, canonical links and social previews | [Base layout](./src/layouts/BaseLayout.astro). Project pages use case-study metadata. Blog posts add publication and revision dates. |
| Sitemap and crawler instructions | [Astro configuration](./astro.config.mjs) generates the sitemap. [robots.txt](./public/robots.txt) points crawlers to its index. |
| RSS and the site search index | [RSS feed](./src/pages/rss.xml.ts) reads posts in publication order. [Search data](./src/pages/search.json.ts) includes projects and writing. |
| Missing pages | [404 page](./src/pages/404.astro) requests `noindex`. The build checks that it has no canonical URL and is absent from the sitemap. |
| Previous Work index | [The old index](./src/pages/work/index.astro) redirects to `/#work` and is excluded from the sitemap. Each case study retains its own indexable URL. |

The canonical origin is `https://liamshermanparris.ca`. When adapting the portfolio for another domain, update the site URL in [Astro](./astro.config.mjs), the [profile data](./src/data/site.ts), [robots.txt](./public/robots.txt) and the [build checker](./scripts/verify-build.mjs). Set the new host to serve directory indexes and return HTTP 404 for unknown pages. The supplied AWS setup targets Liam’s domains.

[Public sitemap](https://liamshermanparris.ca/sitemap-index.xml) · [Public RSS feed](https://liamshermanparris.ca/rss.xml)
