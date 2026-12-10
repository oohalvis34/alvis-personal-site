// Downloads each TikTok video's cover image and caption so the site can show them
// without asking TikTok from the visitor's browser (which TikTok blocks).
import { readFile, writeFile } from 'node:fs/promises';

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
const ids = (await readFile('tiktok/ids.txt', 'utf8')).split(/\s+/).filter(Boolean);
const data = {};
try { Object.assign(data, JSON.parse(await readFile('tiktok/data.json', 'utf8'))); } catch {}

const unescape = (s) => s.replace(/\\u002F/g, '/').replace(/\\\//g, '/').replace(/&amp;/g, '&');

async function fromOembed(url) {
  const r = await fetch(`https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`, { headers: { 'user-agent': UA } });
  const text = await r.text();
  let j = {};
  try { j = JSON.parse(text); } catch {}
  if (!j.thumbnail_url) console.log('  oembed said:', r.status, text.slice(0, 200));
  return { thumb: j.thumbnail_url, title: j.title };
}

async function fromEmbedPage(id) {
  const r = await fetch(`https://www.tiktok.com/embed/v2/${id}`, { headers: { 'user-agent': UA } });
  const html = await r.text();
  const m = html.match(/"(?:originCover|cover|dynamicCover)"\s*:\s*"(https:[^"]+)"/) || html.match(/<meta[^>]+property="og:image"[^>]+content="([^"]+)"/);
  const t = html.match(/"desc"\s*:\s*"([^"]*)"/);
  if (!m) console.log('  embed page:', r.status, html.length, 'bytes, no cover found');
  return { thumb: m && unescape(m[1]), title: t && JSON.parse('"' + t[1] + '"') };
}

for (const id of ids) {
  const url = `https://www.tiktok.com/@oohalvis__/video/${id}`;
  try {
    let info = await fromOembed(url);
    if (!info.thumb) info = { ...(await fromEmbedPage(id)), title: info.title || undefined };
    if (info.thumb) {
      const img = await fetch(info.thumb, { headers: { 'user-agent': UA, referer: 'https://www.tiktok.com/' } });
      if (!img.ok) throw new Error(`thumb ${img.status}`);
      await writeFile(`tiktok/${id}.jpg`, Buffer.from(await img.arrayBuffer()));
    }
    const title = (info.title || '').replace(/#\S+/g, '').replace(/\s+/g, ' ').trim();
    if (title || !data[id]) data[id] = { title };
    console.log(info.thumb ? 'ok' : 'no-cover', id);
  } catch (e) {
    console.log('skip', id, e.message);
  }
}
await writeFile('tiktok/data.json', JSON.stringify(data, null, 2) + '\n');
