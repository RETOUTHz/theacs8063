#!/usr/bin/env python3
"""Local dev server for theacs8063 with /api/drive endpoint (same contract as api/drive.js on Vercel).
Run: python3 server.py   -> open http://localhost:8000/photo.html
"""
import html as html_lib
import http.server
import json
import os
import re
import time
import urllib.parse
import urllib.request

PORT = int(os.environ.get('PORT', '8000'))
ROOT = os.path.dirname(os.path.abspath(__file__))
CACHE = {}  # folderId -> (timestamp, items)
CACHE_TTL = 20  # seconds


def parse_drive_embed_html(raw: str):
    items = []
    parts = raw.split('<div class="flip-entry"')
    for chunk in parts[1:]:
        m_id = re.search(r'id="entry-([^"]+)"', chunk)
        if not m_id:
            continue
        fid = m_id.group(1)
        m_href = re.search(r'<a href="([^"]+)"', chunk)
        href = html_lib.unescape(m_href.group(1)) if m_href else ''
        is_folder = '/drive/folders/' in href

        m_title = re.search(r'<div class="flip-entry-title">([\s\S]*?)</div>', chunk)
        name = html_lib.unescape(m_title.group(1).strip()) if m_title else fid

        m_icon = re.search(r'flip-entry-list-icon"><img src="([^"]+)"', chunk)
        icon_url = html_lib.unescape(m_icon.group(1)) if m_icon else ''

        probe = f'{icon_url} {name}'
        if is_folder:
            kind = 'folder'
        elif re.search(r'/type/video/|\.(mp4|mov|webm|mkv|avi|m4v)$', probe, re.I):
            kind = 'video'
        elif re.search(r'/type/image/|\.(jpe?g|png|gif|webp|heic|bmp|avif)$', probe, re.I):
            kind = 'image'
        else:
            kind = 'file'
        items.append({'id': fid, 'name': name, 'kind': kind})
    return items


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == '/api/pics':
            pic_dir = os.path.join(ROOT, 'pic')
            imgs = []
            if os.path.isdir(pic_dir):
                for fname in sorted(os.listdir(pic_dir)):
                    if re.search(r'\.(jpe?g|png|webp|gif|avif|bmp)$', fname, re.I):
                        imgs.append('pic/' + urllib.parse.quote(fname))
            self._json(200, {'images': imgs})
            return
        if parsed.path == '/api/drive':
            qs = urllib.parse.parse_qs(parsed.query)
            folder_id = (qs.get('folderId') or [''])[0].strip()
            force = (qs.get('refresh') or [''])[0] == '1'
            if not re.match(r'^[a-zA-Z0-9_-]{10,80}$', folder_id):
                self._json(400, {'error': 'Invalid folderId'})
                return
            cached = CACHE.get(folder_id)
            if not force and cached and (time.time() - cached[0]) < CACHE_TTL:
                self._json(200, {'folderId': folder_id, 'items': cached[1]})
                return
            try:
                url = f'https://drive.google.com/embeddedfolderview?id={urllib.parse.quote(folder_id)}'
                req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (theacs8063)'})
                with urllib.request.urlopen(req, timeout=15) as resp:
                    body = resp.read().decode('utf-8', errors='replace')
                items = parse_drive_embed_html(body)
                CACHE[folder_id] = (time.time(), items)
                self._json(200, {'folderId': folder_id, 'items': items})
            except urllib.error.HTTPError as exc:
                if exc.code in (401, 403):
                    self._json(403, {'error': 'PRIVATE_FOLDER'})
                else:
                    self._json(exc.code, {'error': str(exc)})
            except Exception as exc:
                self._json(500, {'error': str(exc)})
            return
        super().do_GET()

    def _json(self, code, payload):
        data = json.dumps(payload, ensure_ascii=False).encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)


if __name__ == '__main__':
    print(f'Serving theacs8063 at http://localhost:{PORT}')
    with http.server.ThreadingHTTPServer(('0.0.0.0', PORT), Handler) as httpd:
        httpd.serve_forever()
