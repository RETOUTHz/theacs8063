import fs from 'fs';
import path from 'path';

// Vercel Serverless Function: returns all image filenames inside /pic dynamically
export default function handler(req, res) {
  try {
    const picDir = path.join(process.cwd(), 'pic');
    const files = fs.existsSync(picDir)
      ? fs.readdirSync(picDir)
          .filter(f => /\.(jpe?g|png|webp|gif|avif|bmp)$/i.test(f))
          .sort()
          .map(f => `pic/${encodeURIComponent(f)}`)
      : [];
    res.setHeader('Cache-Control', 's-maxage=30, stale-while-revalidate=120');
    return res.status(200).json({ images: files });
  } catch (err) {
    return res.status(500).json({ images: [], error: String(err.message || err) });
  }
}
