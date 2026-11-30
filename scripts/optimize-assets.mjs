import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { optimize } from 'svgo';
import config from '../svgo.config.mjs';

async function svgFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(entries.map((entry) => {
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) return svgFiles(target);
    if (entry.isFile() && entry.name.endsWith('.svg') && entry.name !== 'icons-24-sprite.svg') return [target];
    return [];
  }));
  return nested.flat();
}

const files = await svgFiles('public/assets');
for (const file of files) {
  const source = await readFile(file, 'utf8');
  const result = optimize(source, { ...config, path: file });
  await writeFile(file, result.data);
}

console.log(`Optimized ${files.length} SVG files. The external symbol sprite was preserved unchanged.`);
