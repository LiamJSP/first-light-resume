import { readFile, writeFile } from 'node:fs/promises';

const files = [
  'public/assets/background/horizon-divider.svg',
  'public/assets/background/pond.svg',
  'public/assets/background/scene-sunrise.svg',
  'public/assets/background/vignette-lagoon.svg',
  'public/assets/foreground/grass-border.svg',
  'public/assets/foreground/grass-tuft-short.svg',
  'public/assets/foreground/grass-tuft-tall.svg',
  'public/assets/foreground/oak-bough-moss.svg',
  'public/assets/foreground/reeds.svg'
];

for (const file of files) {
  const source = await readFile(file, 'utf8');
  const still = source.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '');
  const target = file.replace(/\.svg$/, '-static.svg');
  await writeFile(target, still);
}

console.log(`Prepared ${files.length} static motion fallbacks.`);
