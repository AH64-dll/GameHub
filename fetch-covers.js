const fs = require('fs');
const games = require('./games-data.js');

const WIKI_BASE = 'https://en.wikipedia.org/api/rest_v1/page/summary';
const WIKI_API = 'https://en.wikipedia.org/w/api.php';

function wikiTitle(title) {
  return title
    .replace(/[’']/g, "'")
    .replace(/[–—]/g, '-')
    .replace(/[/]/g, '-')
    .replace(/[&]/g, 'and')
    .replace(/[?!]/g, '')
    .trim()
    .replace(/\s+/g, '_');
}

function slugify(s) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

async function fetchJSON(url) {
  const res = await fetch(url, {
    signal: AbortSignal.timeout(10000),
    headers: { 'User-Agent': 'GameHub/1.0 (cover scraper)' }
  });
  if (!res.ok) throw new Error(String(res.status));
  return res.json();
}

async function wikipediaCover(title) {
  const wt = wikiTitle(title);
  const encoded = encodeURIComponent(wt);

  // Try direct page first
  let data;
  try {
    data = await fetchJSON(`${WIKI_BASE}/${encoded}`);
    if (data.thumbnail && data.thumbnail.source) {
      return { url: data.thumbnail.source, source: 'wikipedia' };
    }
  } catch {
    // 404 or error — try search
  }

  // Search for "title video game"
  try {
    const searchData = await fetchJSON(`${WIKI_API}?action=query&list=search&srsearch=${encodeURIComponent(title.replace(/[’']/g, "'") + ' video game')}&format=json&srlimit=3`);
    const pages = searchData.query.search;
    if (pages && pages.length > 0) {
      for (const page of pages) {
        const pt = page.title.replace(/\s/g, '_');
        data = await fetchJSON(`${WIKI_BASE}/${encodeURIComponent(pt)}`);
        if (data.thumbnail && data.thumbnail.source) {
          return { url: data.thumbnail.source, source: 'wikipedia' };
        }
      }
    }
  } catch {
    // search failed
  }

  return null;
}

function backloggdSearchQuery(title) {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, ' ')
    .trim()
    .replace(/\s+/g, '+');
}

async function backloggdCover(title) {
  const q = backloggdSearchQuery(title);
  const url = `https://backloggd.com/search/results.turbo_stream?page=1&type=games&query=${q}`;
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(10000),
      headers: { 'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36' }
    });
    if (!res.ok) return null;
    const html = await res.text();
    const match = html.match(/<img[^>]*src="(https:\/\/images\.igdb\.com\/igdb\/image\/upload\/t_cover_big\/[^"]+\.jpg)"/);
    if (match) return match[1];
  } catch {
    // skip
  }
  return null;
}

async function main() {
  const existing = fs.existsSync('./covers.json') ? JSON.parse(fs.readFileSync('./covers.json', 'utf8')) : {};
  let found = Object.keys(existing).length;
  let total = games.length;
  let done = found;

  for (let i = 0; i < games.length; i++) {
    const g = games[i];
    if (existing[g.id]) {
      process.stdout.write(`\r${done}/${total} (${(done/total*100).toFixed(0)}%) — SKIP ${g.title.slice(0, 40)}`);
      continue;
    }

    let cover = null;
    let source = '';

    // Try Wikipedia first
    const wiki = await wikipediaCover(g.title);
    if (wiki) {
      cover = wiki.url;
      source = 'wiki';
    }

    // Fall back to Backloggd
    if (!cover) {
      cover = await backloggdCover(g.title);
      source = cover ? 'bgd' : '';
    }

    if (cover) {
      existing[g.id] = cover;
      found++;
      process.stdout.write(`\r${++done}/${total} (${(done/total*100).toFixed(0)}%) — ${source === 'wiki' ? 'WIKI' : 'BGD'} ${g.title.slice(0, 40)}`);
    } else {
      process.stdout.write(`\r${++done}/${total} (${(done/total*100).toFixed(0)}%) — MISS ${g.title.slice(0, 40)}`);
    }

    // Be nice to Wikipedia
    await new Promise(r => setTimeout(r, 200));
  }

  console.log(`\n\nDone. Found covers for ${found} / ${total} games`);
  fs.writeFileSync('./covers.json', JSON.stringify(existing, null, 2));
  console.log('Written covers.json');
}

main().catch(console.error);
