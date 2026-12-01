import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';

const required = [
  'dist/index.html',
  'dist/work/index.html',
  'dist/resume/index.html',
  'dist/writing/index.html',
  'dist/about/index.html',
  'dist/404.html',
  'dist/rss.xml',
  'dist/search.json'
];

await Promise.all(required.map((file) => stat(file)));

async function filesUnder(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(entries.map((entry) => {
    // These names also become URL paths. Node accepts forward slashes on Windows.
    const target = path.posix.join(directory, entry.name);
    return entry.isDirectory() ? filesUnder(target) : [target];
  }));
  return nested.flat();
}

const files = (await filesUnder('dist')).filter((file) => !file.startsWith('dist/.prerender/'));
const details = await Promise.all(files.map(async (file) => ({ file, size: (await stat(file)).size })));
const total = details.reduce((sum, item) => sum + item.size, 0);
const scripts = details.filter((item) => item.file.endsWith('.js')).reduce((sum, item) => sum + item.size, 0);

if (total > 8 * 1024 * 1024) throw new Error(`Built site is ${(total / 1024 / 1024).toFixed(2)} MiB; the 8 MiB budget was exceeded.`);
if (scripts > 300 * 1024) throw new Error(`Client JavaScript is ${(scripts / 1024).toFixed(1)} KiB; the 300 KiB budget was exceeded.`);

const htmlFiles = details.filter((item) => item.file.endsWith('.html')).map((item) => item.file);
const expectedSitemapUrls = [];
for (const file of htmlFiles) {
  const html = await readFile(file, 'utf8');
  // The old work index is a portable redirect on static hosts, including adopted S3 origins.
  if (file === 'dist/work/index.html') {
    if (!html.includes('<meta http-equiv="refresh" content="0;url=/#work"')
      || !html.includes('<meta name="robots" content="noindex"')
      || !html.includes('href="/#work"')) {
      throw new Error('The old /work/ address must lead to the work browser at /#work.');
    }
    continue;
  }
  if (/<link\b[^>]*rel=["']stylesheet["']/.test(html.split('</head>', 1)[0])) {
    throw new Error(`${file} adds a render-blocking stylesheet request.`);
  }
  if (file === 'dist/index.html' && /<astro-island\b[^>]*client=["'](?:load|idle)["']/.test(html)) {
    throw new Error('The home page loads a Svelte island before the visitor scrolls.');
  }
  if (!html.includes('<meta name="description"')) throw new Error(`${file} has no description meta tag.`);
  if (!file.endsWith('/404.html') && !html.includes('rel="canonical"')) throw new Error(`${file} has no canonical URL.`);
  if (!html.includes('Skip to content')) throw new Error(`${file} has no skip link.`);
  if (!/<html[^>]*\blang=["']en-CA["']/.test(html)) throw new Error(`${file} has no Canadian English language declaration.`);
  if (!/<main[^>]*\bid=["']main["'][^>]*\btabindex=["']-1["']/.test(html)) throw new Error(`${file} does not expose a focusable skip-link target.`);

  const is404 = file.endsWith('/404.html');
  const route = file.replace(/^dist/, '').replace(/index\.html$/, '');
  const expectedCanonical = new URL(route, 'https://liamshermanparris.ca').href;
  const canonical = html.match(/<link rel="canonical" href="([^"]+)"/);
  if (!is404 && canonical?.[1] !== expectedCanonical) throw new Error(`${file} has the wrong canonical URL: ${canonical?.[1]}.`);
  if (!is404 && !html.includes(`<meta property="og:url" content="${expectedCanonical}"`)) throw new Error(`${file} has an OG URL that differs from its canonical URL.`);
  if (is404 && !html.includes('<meta name="robots" content="noindex"')) throw new Error('The 404 page is indexable.');
  if (is404 && (canonical || html.includes('<meta property="og:url"'))) throw new Error('The 404 page advertises a canonical URL.');
  if (!is404) expectedSitemapUrls.push(expectedCanonical);

  const jsonLd = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  if (!is404) {
    if (!jsonLd) throw new Error(`${file} has no structured data.`);
    const graph = JSON.parse(jsonLd[1])['@graph'];
    if (!graph?.some((item) => item['@type'] === 'Person') || !graph.some((item) => item.url === expectedCanonical && ['WebPage', 'ProfilePage'].includes(item['@type']))) {
      throw new Error(`${file} has incomplete person or page structured data.`);
    }
    if (file.includes('/writing/') && !file.endsWith('/writing/index.html') && !graph.some((item) => item['@type'] === 'BlogPosting' && item.datePublished)) {
      throw new Error(`${file} is missing dated article structured data.`);
    }
  }

  const imageTags = [...html.matchAll(/<img\b[^>]*>/g)].map((match) => match[0]);
  for (const tag of imageTags) {
    if (!/\balt(?:\s|=|>)/.test(tag)) throw new Error(`${file} contains an image without an alt attribute: ${tag}`);
    if (!/\bwidth=["'][^"']+["']/.test(tag) || !/\bheight=["'][^"']+["']/.test(tag)) {
      throw new Error(`${file} contains an image without intrinsic dimensions: ${tag}`);
    }
  }

  const firstH1 = html.indexOf('<h1');
  const firstH2 = html.indexOf('<h2');
  if (firstH1 < 0 || (firstH2 >= 0 && firstH2 < firstH1)) throw new Error(`${file} does not begin its heading outline with an h1.`);

  const urls = [...html.matchAll(/(?:href|src|data-static-src)="(\/[^"]*)"/g)].map((match) => match[1].split(/[?#]/, 1)[0]);
  for (const url of urls) {
    if (!url || url === '/') continue;
    const relative = url.replace(/^\//, '');
    const target = url.endsWith('/')
      ? path.join('dist', relative, 'index.html')
      : path.extname(relative)
        ? path.join('dist', relative)
        : path.join('dist', relative, 'index.html');
    try {
      await stat(target);
    } catch {
      throw new Error(`${file} references missing local target ${url} (${target}).`);
    }
  }
}

const sitemap = await readFile('dist/sitemap-0.xml', 'utf8');
const sitemapUrls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
if (sitemapUrls.length !== expectedSitemapUrls.length || expectedSitemapUrls.some((url) => !sitemapUrls.includes(url))) {
  throw new Error('The sitemap is missing a canonical page or lists a non-indexable page.');
}

const tiledPatterns = [
  ['dist/assets/patterns/dither-25.svg', '4', '4'],
  ['dist/assets/patterns/dither-50.svg', '4', '4'],
  ['dist/assets/patterns/dither-light.svg', '4', '4'],
  ['dist/assets/patterns/weave.svg', '8', '8']
];
for (const [file, width, height] of tiledPatterns) {
  const svg = await readFile(file, 'utf8');
  if (!new RegExp(`<svg[^>]*\\bwidth=["']${width}["'][^>]*\\bheight=["']${height}["']`).test(svg)
    && !new RegExp(`<svg[^>]*\\bheight=["']${height}["'][^>]*\\bwidth=["']${width}["']`).test(svg)) {
    throw new Error(`${file} lost its intrinsic tile dimensions; CSS backgrounds would render as large blocks.`);
  }
}

const reeds = await readFile('dist/assets/foreground/reeds.svg', 'utf8');
if (!/transform=["']translate\(96 236\)[^"']*["'][^>]*>\s*<g class=["']sway/.test(reeds)) {
  throw new Error('The reeds SVG lost its non-animated positioning wrapper; do not run structural SVGO transforms on motion assets.');
}

console.log(`Build verified: ${files.length} files, ${(total / 1024 / 1024).toFixed(2)} MiB total, ${(scripts / 1024).toFixed(1)} KiB JavaScript.`);
