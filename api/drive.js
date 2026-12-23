// Vercel Serverless Function: fetches public Google Drive folder items as JSON
// so the frontend can render a custom dark gallery + image zoom + video player + download.
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  const folderId = String(req.query.folderId || '').trim();
  if (!/^[a-zA-Z0-9_-]{10,80}$/.test(folderId)) {
    return res.status(400).json({ error: 'Invalid folderId' });
  }

  try {
    const r = await fetch(`https://drive.google.com/embeddedfolderview?id=${encodeURIComponent(folderId)}`, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; theacs8063/1.0)' }
    });
    if (r.status === 401 || r.status === 403) {
      return res.status(403).json({ error: 'PRIVATE_FOLDER' });
    }
    if (!r.ok) return res.status(r.status).json({ error: 'Upstream error' });
    const html = await r.text();
    const items = parseDriveEmbedHtml(html);
    res.setHeader('Cache-Control', 's-maxage=30, stale-while-revalidate=120');
    return res.status(200).json({ folderId, items });
  } catch (err) {
    return res.status(500).json({ error: String(err.message || err) });
  }
}

function decodeHtml(s) {
  return s
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function parseDriveEmbedHtml(html) {
  const items = [];
  const parts = html.split('<div class="flip-entry"');
  for (let i = 1; i < parts.length; i++) {
    const chunk = parts[i];
    const idMatch = chunk.match(/id="entry-([^"]+)"/);
    if (!idMatch) continue;
    const id = idMatch[1];

    const hrefMatch = chunk.match(/<a href="([^"]+)"/);
    const href = hrefMatch ? decodeHtml(hrefMatch[1]) : '';
    const isFolder = href.includes('/drive/folders/');

    const titleMatch = chunk.match(/<div class="flip-entry-title">([\s\S]*?)<\/div>/);
    const name = titleMatch ? decodeHtml(titleMatch[1].trim()) : id;

    const iconMatch = chunk.match(/flip-entry-list-icon"><img src="([^"]+)"/);
    const iconUrl = iconMatch ? decodeHtml(iconMatch[1]) : '';

    let kind = 'file';
    if (isFolder) kind = 'folder';
    else if (/\/type\/video\/|\.(mp4|mov|webm|mkv|avi|m4v)$/i.test(iconUrl + ' ' + name)) kind = 'video';
    else if (/\/type\/image\/|\.(jpe?g|png|gif|webp|heic|bmp|avif)$/i.test(iconUrl + ' ' + name)) kind = 'image';

    items.push({ id, name, kind });
  }
  return items;
}
