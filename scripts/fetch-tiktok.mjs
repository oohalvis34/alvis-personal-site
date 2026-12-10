// Downloads each TikTok video's cover image and caption so the site can show them
// without asking TikTok from the visitor's browser (which TikTok blocks).
import { readFile, writeFile } from 'node:fs/promises';

const ids = (await readFile('tiktok/ids.txt', 'utf8')).split(/\s+/).filter(Boolean);
const data = {};
try { Object.assign(data, JSON.parse(await readFile('tiktok/data.json', 'utf8'))); } catch {}

for (const id of ids) {
  const url = `https://www.tiktok.com/@oohalvis__/video/${id}`;
  try {
    const r = await fetch(`https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`, { headers: { 'user-agent': 'Mozilla/5.0' } });
    if (!r.ok) throw new Error(`oembed ${r.status}`);
    const j = await r.json();
    if (j.thumbnail_url) {
      const img = await fetch(j.thumbnail_url, { headers: { 'user-agent': 'Mozilla/5.0' } });
      if (!img.ok) throw new Error(`thumb ${img.status}`);
      await writeFile(`tiktok/${id}.jpg`, Buffer.from(await img.arrayBuffer()));
    }
    data[id] = { title: (j.title || '').replace(/#\S+/g, '').replace(/\s+/g, ' ').trim() };
    console.log('ok', id);
  } catch (e) {
    console.log('skip', id, e.message);
  }
}
await writeFile('tiktok/data.json', JSON.stringify(data, null, 2) + '\n');
