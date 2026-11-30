import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';

export const GET: APIRoute = async () => {
  const [projects, writing] = await Promise.all([getCollection('projects'), getCollection('writing')]);
  const entries = [
    ...projects.map((entry) => ({ title: entry.data.title, summary: entry.data.summary, kind: 'Project', url: `/work/${entry.id}/` })),
    ...writing.map((entry) => ({ title: entry.data.title, summary: entry.data.description, kind: 'Note', url: `/writing/${entry.id}/` }))
  ];
  return new Response(JSON.stringify(entries), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=3600'
    }
  });
};
