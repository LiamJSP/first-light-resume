import { access, readdir, readFile } from 'node:fs/promises';

const required = [
  'astro.config.mjs',
  'src/data/site.ts',
  'src/content.config.ts',
  'infra/cloudformation/site.yaml',
  'public/assets/background/scene-sunrise.svg',
  'public/assets/background/vignette-lagoon.svg',
  'public/assets/foreground/grass-border.svg',
  'public/favicon.svg'
];

await Promise.all(required.map((path) => access(path)));
const site = await readFile('src/data/site.ts', 'utf8');
const template = await readFile('infra/cloudformation/site.yaml', 'utf8');
const contentDirectories = ['src/content/projects', 'src/content/writing'];
const contentFiles = (await Promise.all(contentDirectories.map(async (directory) =>
  (await readdir(directory)).filter((file) => file.endsWith('.md')).map((file) => `${directory}/${file}`)
))).flat();
const draftFiles = (await Promise.all(contentFiles.map(async (file) => ({
  file,
  source: await readFile(file, 'utf8')
})))).filter((entry) => /draftContent:\s*true/.test(entry.source)).map((entry) => entry.file);

for (const value of ['liamshermanparris.ca', 'liamshermanparris.com', 'Z00547713V1Q08560PP6M', 'Z02417622JRJF2EWPP15F']) {
  if (!template.includes(value)) throw new Error(`AWS template is missing ${value}`);
}

if (site.includes('contentIsSample: true') || draftFiles.length) {
  const message = `Content warning: career history, project metrics, essays, or contact details still contain sample/draft material (${draftFiles.length} Markdown files marked draft). See CONTENT.md.`;
  if (process.env.REQUIRE_FINAL_CONTENT === '1') {
    console.error(`Production deployment blocked. ${message}`);
    console.error('Finalize the content and clear its draft flags, or deliberately preview it with REQUIRE_FINAL_CONTENT=0.');
    process.exit(2);
  }
  console.warn(message);
}

console.log('Preflight passed.');
