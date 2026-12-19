// Built-output regression tests. Run AFTER npm run build.
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const root = 'dist/public';
const expected = [
  '/', '/services/', '/work/', '/showcase/', '/about/', '/contact/',
  '/website-design-dubai/', '/website-design-ajman/',
  '/website-design-abu-dhabi/', '/restaurant-website-design-dubai/',
];
const origin = 'https://4pillarsweb.online';
const sitemap = await readFile(join(root, 'sitemap.xml'), 'utf8');
const urls = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]);
const expectedUrls = expected.map((route) => origin + route);
const assert = (ok, message) => { if (!ok) throw new Error(message); };
assert(new Set(urls).size === urls.length, 'Duplicate sitemap URLs');
assert(JSON.stringify(urls) === JSON.stringify(expectedUrls), 'Sitemap and public routes differ');
for (const route of expected) {
  const html = await readFile(join(root, route, 'index.html'), 'utf8');
  const canonical = origin + route;
  assert(html.includes(`rel="canonical" href="${canonical}"`), `Missing canonical: ${route}`);
  assert(html.includes('name="description"'), `Missing description: ${route}`);
  assert(html.includes('name="robots" content="index, follow'), `Non-indexable route: ${route}`);
  assert(/<h1[\\s>]/i.test(html), `No crawlable H1: ${route}`);
  assert(/<div id="root">[\\s\\S]+<\\/div>/.test(html), `No pre-rendered content: ${route}`);
  const match = html.match(/<script id="seo-schema" type="application\\/ld\\+json">([\\s\\S]*?)<\\/script>/);
  assert(match, `Missing JSON-LD: ${route}`);
  const schema = JSON.parse(match[1]);
  assert(schema['@context'] === 'https://schema.org', `Invalid schema context: ${route}`);
  assert(html.includes('property="og:url" content="' + canonical + '"'), `Open Graph URL mismatch: ${route}`);
}
const robots = await readFile(join(root, 'robots.txt'), 'utf8');
assert(robots.includes('Allow: /') && robots.includes(origin + '/sitemap.xml'), 'robots.txt configuration invalid');
const llms = await readFile(join(root, 'llms.txt'), 'utf8');
assert(llms.includes('https://4pillarsweb.online/'), 'Missing llms.txt primary URL');
console.log(`SEO checks passed for ${expected.length} prerendered pages, sitemap, robots and llms.txt.`);
