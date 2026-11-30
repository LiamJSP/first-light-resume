import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import { site } from '../data/site';

export async function GET(context: { site?: URL }) {
  const writing = (await getCollection('writing')).sort((a, b) => b.data.publishDate.valueOf() - a.data.publishDate.valueOf());
  return rss({
    title: `${site.name} — Writing`,
    description: 'Short notes about my software projects and web design work.',
    site: context.site ?? new URL(site.canonicalUrl),
    items: writing.map((entry) => ({
      title: entry.data.title,
      description: entry.data.description,
      pubDate: entry.data.publishDate,
      link: `/writing/${entry.id}/`
    })),
    customData: '<language>en-ca</language>'
  });
}
