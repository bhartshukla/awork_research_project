/* global process, console */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const distDir = resolve(process.cwd(), 'dist');
const routes = [
  '/',
  '/about',
  '/discover',
  '/how-it-works',
  '/contact',
  '/research',
  '/research-limitations',
  '/privacy',
  '/terms',
];

function readSiteUrlFromEnvFiles() {
  const files = ['.env.production.local', '.env.production', '.env.local', '.env'];
  for (const file of files) {
    const fullPath = resolve(process.cwd(), file);
    if (!existsSync(fullPath)) continue;
    for (const line of readFileSync(fullPath, 'utf8').split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      if (key !== 'VITE_SITE_URL') continue;
      const value = trimmed
        .slice(eq + 1)
        .trim()
        .replace(/^['"]|['"]$/g, '');
      if (value) return value;
    }
  }
  return '';
}

function setTag(html, pattern, replacement) {
  if (pattern.test(html)) return html.replace(pattern, replacement);
  return html.replace('</head>', `    ${replacement}\n  </head>`);
}

const rawSiteUrl = (process.env.VITE_SITE_URL || readSiteUrlFromEnvFiles()).trim();
const siteUrl = rawSiteUrl.replace(/\/+$/, '');

if (!siteUrl || !/^https?:\/\//i.test(siteUrl)) {
  console.log(
    'Sitemap skipped: set VITE_SITE_URL to the public origin (https://...) to emit dist/sitemap.xml.'
  );
  process.exit(0);
}

const today = new Date().toISOString().slice(0, 10);
const urls = routes
  .map((route) => `  <url>\n    <loc>${siteUrl}${route}</loc>\n    <lastmod>${today}</lastmod>\n  </url>`)
  .join('\n');

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
writeFileSync(resolve(distDir, 'sitemap.xml'), sitemap, 'utf8');

const robotsPath = resolve(distDir, 'robots.txt');
const robotsBase = existsSync(robotsPath)
  ? readFileSync(robotsPath, 'utf8').replace(/\r\n/g, '\n').trimEnd()
  : 'User-agent: *\nAllow: /\nDisallow: /api/';
writeFileSync(robotsPath, `${robotsBase}\n\nSitemap: ${siteUrl}/sitemap.xml\n`, 'utf8');

const indexPath = resolve(distDir, 'index.html');
if (existsSync(indexPath)) {
  let html = readFileSync(indexPath, 'utf8');
  html = setTag(html, /<link rel="canonical" href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${siteUrl}/" />`);
  html = setTag(html, /<meta property="og:url" content="[^"]*"\s*\/?>/, `<meta property="og:url" content="${siteUrl}/" />`);
  html = setTag(html, /<meta property="og:image" content="[^"]*"\s*\/?>/, `<meta property="og:image" content="${siteUrl}/logo.png" />`);
  html = setTag(html, /<meta name="twitter:image" content="[^"]*"\s*\/?>/, `<meta name="twitter:image" content="${siteUrl}/logo.png" />`);
  writeFileSync(indexPath, html, 'utf8');
}

console.log(`Sitemap written for ${siteUrl} (${routes.length} routes).`);
