import { spawnSync } from 'node:child_process';
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { parse } from 'yaml';

const required = [
  'astro.config.mjs',
  'src/components/Location.astro',
  'src/data/site.ts',
  'src/content.config.ts',
  'infra/cloudformation/site.yaml',
  'public/assets/background/scene-sunrise.svg',
  'public/assets/background/vignette-lagoon.svg',
  'public/assets/foreground/grass-border.svg',
  'public/favicon.svg'
];

// Git is optional. Consult the local commit only when a required file is missing.
function describeCheckout(files) {
  const git = (...args) => spawnSync('git', args, { encoding: 'utf8' });
  const head = git('rev-parse', '--verify', 'HEAD');
  if (head.status !== 0) return;
  const commit = head.stdout.trim();
  console.error(`Checked out Git commit ${commit}`);
  const tree = git('ls-tree', '-rtz', '--name-only', commit);
  if (tree.status !== 0) return;
  const paths = tree.stdout.split('\0').filter(Boolean);
  for (const file of files) {
    if (paths.includes(file)) {
      console.error(`  Git contains ${file}. Check its type and any symlink target in the working tree.`);
      continue;
    }
    console.error(`  No entry for ${file} in this commit.`);
    const basename = path.posix.basename(file).toLowerCase();
    for (const candidate of paths) {
      if (path.posix.basename(candidate).toLowerCase() === basename) {
        console.error(`    Found ${JSON.stringify(candidate)} in the commit.`);
      }
    }
  }
}

const missing = [];
for (const file of required) {
  try {
    if (!(await stat(file)).isFile()) missing.push(file);
  } catch (error) {
    if (error.code !== 'ENOENT' && error.code !== 'ENOTDIR') throw error;
    missing.push(file);
  }
}
if (missing.length) {
  console.error(['Missing required project files', ...missing.map((file) => `  ${file}`)].join('\n'));
  describeCheckout(missing);
  process.exit(1);
}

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
