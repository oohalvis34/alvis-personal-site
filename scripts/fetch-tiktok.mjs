// Saves each TikTok video's cover image into tiktok/<id>.jpg so the site can show it
// without asking TikTok from the visitor's browser (which TikTok blocks).
// Cover links in tiktok/cover-urls.json are copied from the TikTok profile page; they expire
// after a day or two, so paste fresh ones when adding videos.
import { readFile, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
const urls = JSON.parse(await readFile('tiktok/cover-urls.json', 'utf8'));

for (const [id, url] of Object.entries(urls)) {
  try {
    const r = await fetch(url, { headers: { 'user-agent': UA, referer: 'https://www.tiktok.com/' } });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const buf = Buffer.from(await r.arrayBuffer());
    await sharp(buf).resize(360, 640, { fit: 'cover' }).jpeg({ quality: 72, mozjpeg: true }).toFile(`tiktok/${id}.jpg`);
    console.log('ok', id);
  } catch (e) {
    console.log('skip', id, e.message);
  }
}

// Site photos (e.g. from LinkedIn), saved as photos/<name>.jpg at their own shape.
let photos = {};
try { photos = JSON.parse(await readFile('photos/sources.json', 'utf8')); } catch {}
for (const [name, url] of Object.entries(photos)) {
  try {
    const r = await fetch(url, { headers: { 'user-agent': UA } });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    await sharp(Buffer.from(await r.arrayBuffer())).resize({ width: 900, withoutEnlargement: true }).jpeg({ quality: 78, mozjpeg: true }).toFile(`photos/${name}.jpg`);
    console.log('ok', name);
  } catch (e) {
    console.log('skip', name, e.message);
  }
}
