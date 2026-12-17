// check-links.mjs — checks every link of the LINKS tab and the icon menus, and writes embed/links-status.json
//
//   node tools/check-links.mjs                 check everything, write embed/links-status.json
//   node tools/check-links.mjs --list f.txt    check only the addresses in f.txt (one per line), print the result
//
// A link is "down" when the site answers 404 or 410, answers with a server error twice, or cannot be reached at all
// (wrong address, no such site, no answer in 20 seconds). Sites that answer 401, 403, 429 or 999 are ALIVE: they only
// refuse robots, so they are not marked. The weekly workflow (.github/workflows/check-links.yml) runs this and opens a
// pull request when the list changes. embed/rvLinks.js greys out and disables the links listed as down.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const listArg = process.argv.indexOf('--list');

// ['Name', 'domain.tld'] or ['Name', 'domain.tld', 'https://full/address'] in rvLinks.js and rvDesk.js
function collect() {
  const urls = new Set();
  const re = /\[\s*'((?:[^'\\]|\\.)+)'\s*,\s*'([a-z0-9][a-z0-9.-]*\.[a-z]{2,})'\s*(?:,\s*'(https?:\/\/[^']+)')?\s*\]/gi;
  for (const f of ['embed/rvLinks.js', 'embed/rvDesk.js']) {
    const src = readFileSync(join(root, f), 'utf8');
    let m;
    while ((m = re.exec(src))) urls.add(m[3] || `https://${m[2]}/`);
  }
  return [...urls].sort();
}

const UA = 'Mozilla/5.0 (compatible; RudVenturLinkCheck/1.0; +https://rudventur.com/links.html)';
async function once(url, method) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 20000);
  try {
    const r = await fetch(url, { method, redirect: 'follow', signal: ctl.signal, headers: { 'user-agent': UA, accept: 'text/html,*/*' } });
    return { code: r.status };
  } catch (e) {
    return { code: 0, err: String((e.cause && e.cause.code) || e.name || e.message).slice(0, 40) };
  } finally { clearTimeout(t); }
}
async function check(url) {
  let r = await once(url, 'HEAD');
  if (r.code === 405 || r.code === 501 || r.code === 0 || r.code >= 400) r = await once(url, 'GET'); // some sites refuse HEAD
  if (r.code === 0 || r.code >= 500) { await new Promise(s => setTimeout(s, 4000)); r = await once(url, 'GET'); } // one more try
  const alive = (r.code >= 200 && r.code < 400) || [401, 403, 429, 999].includes(r.code);
  return { url, alive, code: r.code, err: r.err };
}

const urls = listArg > -1 ? readFileSync(process.argv[listArg + 1], 'utf8').split('\n').map(s => s.trim()).filter(Boolean) : collect();
const results = [];
let next = 0;
await Promise.all(Array.from({ length: 8 }, async () => {
  while (next < urls.length) { const u = urls[next++]; results.push(await check(u)); }
}));

const down = {};
results.filter(r => !r.alive).sort((a, b) => a.url.localeCompare(b.url)).forEach(r => { down[r.url] = r.code ? r.code : (r.err || 'no answer'); });
const out = { checked: new Date().toISOString().slice(0, 10), total: urls.length, down };
if (listArg > -1) { console.log(JSON.stringify(out, null, 1)); }
else {
  writeFileSync(join(root, 'embed/links-status.json'), JSON.stringify(out, null, 1) + '\n');
  console.log(`${urls.length} links checked, ${Object.keys(down).length} down`);
}
