import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

// Only publish permanent public pages; never emit the router's catch-all.
const html = readFileSync('dist/index.html', 'utf8');
const home = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
const origin = new URL(home).origin;
const routes = [...readFileSync('src/App.tsx', 'utf8').matchAll(/<Route\s+path="(\/[a-z0-9/-]*)"/g)].map(m => m[1]);
if (!routes.includes('/') || routes.length < 2) throw new Error('Review public route list');
const posts = readFileSync('src/pages/Blog.tsx','utf8');
for (const [, id] of posts.matchAll(/^\s*id:\s*(\d+),/gm)) routes.push('/blog/' + id);
if (!routes.includes('/blog/1')) throw new Error('Review article IDs');
const links = [];
for (const path of routes) {
  const url = origin + path;
  links.push(`  <url><loc>${url}</loc></url>`);
  if (path === '/') continue;
  const output = `dist${path}.html`;
  mkdirSync(dirname(output), { recursive: true });
  const page = html.replace(/(<(?:link rel="canonical" href|meta (?:property="og:url"|name="twitter:url") content)=")[^"]+"/g, `$1${url}"`);
  if (!page.includes(`rel="canonical" href="${url}"`)) throw new Error(`Missing canonical for ${path}`);
  writeFileSync(output, page);
}
writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${links.join('\n')}\n</urlset>\n`);
const robots = readFileSync('dist/robots.txt', 'utf8').trimEnd();
writeFileSync('dist/robots.txt', `${robots}\n\nSitemap: ${origin}/sitemap.xml\n`);
