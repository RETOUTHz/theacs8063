/**
 * Google Apps Script สำหรับ theacs8063 (โหมด Private Drive — ไม่ต้องเปิดแชร์โฟลเดอร์เป็นสาธารณะ)
 * รองรับครบในตัวเดียว: ดูรายการโฟลเดอร์/รูป/คลิป, โหลดภาพพรีวิว, ขยายภาพคมชัด, ดูคลิป, ดาวน์โหลด และอัปโหลด
 *
 * วิธีติดตั้ง (ทำครั้งเดียว ~1 นาที):
 * 1. เปิด https://script.google.com ด้วยบัญชี Google ที่เป็นเจ้าของโฟลเดอร์ 1Sqju_mvP3MnsCvWsIYtbzzAJ6qLgs4KH
 * 2. กด "+ โครงการใหม่" (New project) -> ลบโค้ดเดิมทั้งหมด แล้ววางโค้ดในไฟล์นี้ลงไป
 * 3. ด้านซ้ายกดเครื่องหมาย "+" ข้างคำว่า "บริการ" (Services) -> เลือก "Drive API" (v2 หรือ v3 ก็ได้) -> กด "เพิ่ม" (Add)
 *    (ช่วยให้ดึงรูป Thumbnail ของวิดีโอและรูปขนาดใหญ่ได้เร็วขึ้น หากไม่เปิดก็ยังใช้งานได้ปกติ)
 * 4. กด Ctrl+S บันทึก -> มุมขวาบนกด "ทำให้ใช้งานได้" (Deploy) -> "การทำให้ใช้งานได้รายการใหม่" (New deployment)
 * 5. เลือกประเภทเป็น "เว็บแอป" (Web app)
 *    - ดำเนินการในฐานะ (Execute as): "ฉัน" (Me)
 *    - ผู้ที่มีสิทธิ์เข้าถึง (Who has access): "ทุกคน" (Anyone)
 * 6. กด "ทำให้ใช้งานได้" -> อนุญาตสิทธิ์ (Authorize access -> Advanced -> Go to ... -> Allow)
 * 7. คัดลอก URL ที่ลงท้ายด้วย /exec ไปวางในตัวแปร DRIVE_SCRIPT_URL ในไฟล์ script.js
 */

const ROOT_FOLDER_ID = '1Sqju_mvP3MnsCvWsIYtbzzAJ6qLgs4KH';

function isInsideRoot(targetId, isFile) {
  if (!targetId) return false;
  if (!isFile && targetId === ROOT_FOLDER_ID) return true;
  const cache = CacheService.getScriptCache();
  const cacheKey = (isFile ? 'rf_' : 'rd_') + targetId;
  try {
    const cached = cache.get(cacheKey);
    if (cached === '1') return true;
  } catch (_) {}
  try {
    let parents = isFile
      ? DriveApp.getFileById(targetId).getParents()
      : DriveApp.getFolderById(targetId).getParents();
    const visited = {};
    const queue = [];
    while (parents.hasNext()) queue.push(parents.next());

    let steps = 0;
    while (queue.length > 0 && steps++ < 40) {
      const folder = queue.shift();
      const fid = folder.getId();
      if (fid === ROOT_FOLDER_ID) {
        try { cache.put(cacheKey, '1', 21600); } catch (_) {}
        return true;
      }
      if (visited[fid]) continue;
      visited[fid] = true;
      const up = folder.getParents();
      while (up.hasNext()) queue.push(up.next());
    }
  } catch (_) {
    return false;
  }
  return false;
}

/**
 * GET actions:
 *   ?action=list&folderId=<id>              -> รายการโฟลเดอร์ย่อย + รูป + คลิป (พร้อม thumbnail base64 ขนาดเล็กสำหรับแสดงการ์ด)
 *   ?action=media&id=<fileId>&mode=full     -> ข้อมูลไฟล์ base64 สำหรับขยายรูปความละเอียดเต็ม / เล่นคลิป / ดาวน์โหลด
 */
function doGet(e) {
  try {
    const p = (e && e.parameter) || {};
    const action = String(p.action || 'list');

    if (action === 'list') {
      const folderId = String(p.folderId || ROOT_FOLDER_ID).trim();
      const fast = String(p.fast || '') === '1';
      if (!isInsideRoot(folderId, false)) {
        return jsonOut({ ok: false, error: 'ไม่อนุญาตให้เข้าถึงโฟลเดอร์นี้' });
      }
      return jsonOut({ ok: true, folderId: folderId, items: listFolderContents(folderId, fast) });
    }

    if (action === 'media') {
      const fileId = String(p.id || '').trim();
      const mode = String(p.mode || 'full'); // 'thumb' | 'full'
      if (!isInsideRoot(fileId, true)) {
        return jsonOut({ ok: false, error: 'ไม่อนุญาตให้เข้าถึงไฟล์นี้' });
      }
      return jsonOut(getFilePayload(fileId, mode));
    }

    return jsonOut({ ok: false, error: 'Unknown action' });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

function listFolderContents(folderId, fast) {
  const folder = DriveApp.getFolderById(folderId);
  const items = [];

  // 1. Subfolders
  const subIt = folder.getFolders();
  while (subIt.hasNext()) {
    const sub = subIt.next();
    items.push({
      id: sub.getId(),
      name: sub.getName(),
      kind: 'folder',
    });
  }

  // 2. Files (images & videos)
  const fileIt = folder.getFiles();
  while (fileIt.hasNext()) {
    const f = fileIt.next();
    const mime = String(f.getMimeType() || '');
    const name = f.getName();
    let kind = 'file';
    if (/^video\/|\.(mp4|mov|webm|mkv|avi|m4v)$/i.test(mime + ' ' + name)) kind = 'video';
    else if (/^image\/|\.(jpe?g|png|gif|webp|heic|heif|bmp|avif)$/i.test(mime + ' ' + name)) kind = 'image';
    else continue; // skip non-media files

    let thumbDataUrl = '';
    if (!fast) {
      try {
        const thumbBlob = f.getThumbnail();
        if (thumbBlob) {
          thumbDataUrl = 'data:' + thumbBlob.getContentType() + ';base64,' + Utilities.base64Encode(thumbBlob.getBytes());
        }
      } catch (_) {}

      // Fallback via Advanced Drive service thumbnailLink if enabled
      if (!thumbDataUrl && typeof Drive !== 'undefined') {
        try {
          const meta = Drive.Files.get(f.getId(), { fields: 'thumbnailLink' });
          if (meta && meta.thumbnailLink) {
            const resp = UrlFetchApp.fetch(meta.thumbnailLink, {
              headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
              muteHttpExceptions: true,
            });
            if (resp.getResponseCode() === 200) {
              const b = resp.getBlob();
              thumbDataUrl = 'data:' + b.getContentType() + ';base64,' + Utilities.base64Encode(b.getBytes());
            }
          }
        } catch (_) {}
      }
    }

    items.push({
      id: f.getId(),
      name: name,
      mimeType: mime,
      size: f.getSize(),
      kind: kind,
      thumb: thumbDataUrl,
    });
  }

  return items;
}

function getFilePayload(fileId, mode) {
  if (mode === 'thumb') {
    const cache = CacheService.getScriptCache();
    const thumbKey = 'th_' + fileId;
    try {
      const hit = cache.get(thumbKey);
      if (hit) return JSON.parse(hit);
    } catch (_) {}

    const file = DriveApp.getFileById(fileId);
    let payload = null;
    try {
      const t = file.getThumbnail();
      if (t) {
        payload = {
          ok: true,
          id: fileId,
          name: file.getName(),
          mimeType: t.getContentType(),
          data: Utilities.base64Encode(t.getBytes()),
        };
      }
    } catch (_) {}

    if (!payload && typeof Drive !== 'undefined') {
      try {
        const meta = Drive.Files.get(fileId, { fields: 'thumbnailLink' });
        if (meta && meta.thumbnailLink) {
          const resp = UrlFetchApp.fetch(meta.thumbnailLink, {
            headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
            muteHttpExceptions: true,
          });
          if (resp.getResponseCode() === 200) {
            const b = resp.getBlob();
            payload = {
              ok: true,
              id: fileId,
              name: file.getName(),
              mimeType: b.getContentType(),
              data: Utilities.base64Encode(b.getBytes()),
            };
          }
        }
      } catch (_) {}
    }

    if (payload) {
      try {
        const raw = JSON.stringify(payload);
        if (raw.length < 95000) cache.put(thumbKey, raw, 21600);
      } catch (_) {}
      return payload;
    }
    return { ok: false, error: 'ไม่มีภาพพรีวิว' };
  }

  const file = DriveApp.getFileById(fileId);
  const fileName = file.getName();
  const mime = file.getMimeType() || 'application/octet-stream';
  const size = file.getSize();
  const isHeic = /heic|heif/i.test(mime) || /\.(heic|heif)$/i.test(fileName);

  // Browsers like Chrome/Edge/Firefox cannot decode raw HEIC/HEIF in <img>.
  // For viewing, serve Google Drive's high-res JPEG preview; keep mode='full' as original file for download.
  if (mode === 'view' && isHeic) {
    if (typeof Drive !== 'undefined') {
      try {
        const meta = Drive.Files.get(fileId, { fields: 'thumbnailLink' });
        if (meta && meta.thumbnailLink) {
          const hiUrl = meta.thumbnailLink.replace(/=s\d+.*$/, '=s2400');
          const resp = UrlFetchApp.fetch(hiUrl, {
            headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
            muteHttpExceptions: true,
          });
          if (resp.getResponseCode() === 200) {
            const b = resp.getBlob();
            return {
              ok: true,
              id: fileId,
              name: fileName,
              mimeType: b.getContentType() || 'image/jpeg',
              data: Utilities.base64Encode(b.getBytes()),
            };
          }
        }
      } catch (_) {}
    }
    // Fallback to DriveApp thumbnail (always browser-readable JPEG/PNG)
    try {
      const t = file.getThumbnail();
      if (t) {
        return {
          ok: true,
          id: fileId,
          name: fileName,
          mimeType: t.getContentType() || 'image/jpeg',
          data: Utilities.base64Encode(t.getBytes()),
        };
      }
    } catch (_) {}
  }

  // Apps Script response size cap safety (~38 MB raw file -> ~50 MB base64 JSON)
  const MAX_BYTES = 38 * 1024 * 1024;
  if (size > MAX_BYTES) {
    // If Drive API service is enabled and image is huge, try high-res thumbnail for viewing
    if (mode === 'view' && (/^image\//i.test(mime) || isHeic) && typeof Drive !== 'undefined') {
      try {
        const meta = Drive.Files.get(fileId, { fields: 'thumbnailLink' });
        if (meta && meta.thumbnailLink) {
          const hiUrl = meta.thumbnailLink.replace(/=s\d+.*$/, '=s2400');
          const resp = UrlFetchApp.fetch(hiUrl, {
            headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() },
          });
          const b = resp.getBlob();
          return {
            ok: true,
            id: fileId,
            name: fileName,
            mimeType: b.getContentType(),
            data: Utilities.base64Encode(b.getBytes()),
          };
        }
      } catch (_) {}
    }
    return {
      ok: false,
      error: 'ไฟล์มีขนาดใหญ่เกิน 38 MB (' + (size / 1048576).toFixed(1) + ' MB) เกินขีดจำกัดการส่งผ่าน Apps Script',
    };
  }

  const blob = file.getBlob();
  return {
    ok: true,
    id: fileId,
    name: fileName,
    mimeType: mime,
    size: size,
    data: Utilities.base64Encode(blob.getBytes()),
  };
}

/**
 * POST: อัปโหลดรูปหรือคลิปเข้าโฟลเดอร์ย่อยที่เลือก
 */
function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    const folderId = String(body.folderId || ROOT_FOLDER_ID).trim();
    const fileName = String(body.fileName || 'upload').trim();
    const mimeType = String(body.mimeType || 'application/octet-stream').trim();
    const base64 = String(body.data || '');

    if (!isInsideRoot(folderId, false)) {
      return jsonOut({ ok: false, error: 'ไม่อนุญาตให้อัปโหลดไปยังโฟลเดอร์นี้' });
    }
    if (!/^(image|video)\//i.test(mimeType)) {
      return jsonOut({ ok: false, error: 'รองรับเฉพาะไฟล์รูปภาพและวิดีโอเท่านั้น' });
    }

    const folder = DriveApp.getFolderById(folderId);
    const bytes = Utilities.base64Decode(base64);
    const blob = Utilities.newBlob(bytes, mimeType, fileName);
    const file = folder.createFile(blob);

    return jsonOut({
      ok: true,
      id: file.getId(),
      name: file.getName(),
      mimeType: file.getMimeType(),
    });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

function jsonOut(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
