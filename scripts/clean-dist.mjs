import { rm } from 'node:fs/promises';

// Content slugs can change; remove old generated routes before rebuilding.
await rm(new URL('../dist/', import.meta.url), { recursive: true, force: true });
