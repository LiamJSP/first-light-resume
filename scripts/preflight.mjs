import { access, readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { parse } from 'yaml';

const required = [
  '.gitattributes',
  'astro.config.mjs',
  'scripts/install-browsers.mjs',
  'src/components/Location.astro',
  'src/data/site.ts',
  'src/content.config.ts',
  'infra/cloudformation/site.yaml',
  'infra/scripts/aws-cli.sh',
  'public/assets/background/scene-sunrise.svg',
  'public/assets/background/vignette-lagoon.svg',
  'public/assets/foreground/grass-border.svg',
  'public/favicon.svg'
];

await Promise.all(required.map((path) => access(path)));
const site = await readFile('src/data/site.ts', 'utf8');
const template = await readFile('infra/cloudformation/site.yaml', 'utf8');
const contentDirectories = ['src/content/projects', 'src/content/writing'];
const draftFiles = [];
for (const directory of contentDirectories) {
  const entries = await readdir(directory, { recursive: true, withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith('.md')) continue;
    const file = path.join(entry.parentPath, entry.name);
    const source = await readFile(file, 'utf8');
    const header = source.match(/^\uFEFF?---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/);
    if (!header) throw new Error(`Missing Markdown front matter in ${file}.`);
    let metadata;
    try {
      metadata = parse(header[1]);
    } catch (error) {
      throw new Error(`Invalid front matter in ${file}: ${error.message}`, { cause: error });
    }
    if (metadata?.draftContent !== false) draftFiles.push(file);
  }
}

for (const value of ['liamshermanparris.ca', 'liamshermanparris.com']) {
  if (!template.includes(value)) throw new Error(`AWS template is missing ${value}`);
}

if (site.includes('contentIsSample: true') || draftFiles.length) {
  const message = ['Content still marked as a draft:', ...(site.includes('contentIsSample: true') ? ['src/data/site.ts'] : []), ...draftFiles].join('\n  ');
  if (process.env.REQUIRE_FINAL_CONTENT === '1' || process.argv.includes('--release')) {
    throw new Error(`${message}\nMark finished entries with draftContent: false before publishing. See CONTENT.md.`);
  }
  console.warn(message);
}

console.log('Preflight passed.');
