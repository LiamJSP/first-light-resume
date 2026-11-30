import { readdir, readFile } from 'node:fs/promises';
import { compile, preprocess } from 'svelte/compiler';
import config from '../svelte.config.js';

const directory = new URL('../src/components/', import.meta.url);
const files = (await readdir(directory)).filter((file) => file.endsWith('.svelte'));
const warnings = [];

for (const file of files) {
  const sourceUrl = new URL(file, directory);
  const filename = `src/components/${file}`;
  const source = await readFile(sourceUrl, 'utf8');
  const processed = await preprocess(source, config.preprocess, { filename });
  const result = compile(processed.code, { filename, generate: 'client' });
  warnings.push(...result.warnings.map((warning) => `${filename}: ${warning.code}\n${warning.message}`));
}

if (warnings.length) {
  console.error(warnings.join('\n\n'));
  process.exit(1);
}

console.log(`Svelte compiler check: 0 warnings across ${files.length} components.`);
