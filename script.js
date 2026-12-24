// ===== Background gallery (images from /pic folder, GPU-friendly count) =====
const DEFAULT_PIC_IMAGES = [
  'pic/482089428_1062759989215576_6899920855467002945_n.jpg',
  'pic/485951030_1074948237996751_667633727002287224_n.jpg',
  'pic/486106289_1075144701310438_6556205592078655379_n.jpg',
  'pic/486370708_1075144457977129_1716318899712816688_n.jpg',
  'pic/486873075_1075342361290672_3508738677481351612_n.jpg',
  'pic/487100054_1080321777459397_7888222601733237087_n.jpg',
  'pic/579191498_1279656757525897_7385037740074428369_n.jpg',
  'pic/603861341_1312217874269785_6791339167355319690_n.jpg',
  'pic/615084889_1328071329351106_6794958484059319880_n.jpg',
  'pic/615419298_1328071362684436_5102218773588853676_n.jpg',
  'pic/629330461_1354392280052344_4970295657306960552_n.jpg',
  'pic/735799326_1481827940642110_7048899804684898182_n.jpg',
  'pic/755364449_1736067870937669_3689159350509736331_n.jpg',
  'pic/775973251_1522903126534591_8722386427252922103_n.jpg',
  'pic/776310614_1522903566534547_4667611524195200963_n.jpg',
  'pic/778019021_1522903546534549_1285048199038621434_n.jpg',
  'pic/783240702_2256037971900955_6222581089156088129_n.jpg',
  'pic/784980966_1041521402045325_6432371086594961013_n.jpg',
  'pic/813582638_1050670044461071_2785593795078559426_n.jpg',
  'pic/813698538_1070344962374653_2565666625134458495_n.jpg',
  'pic/814785783_1397581512586952_2549824560720150267_n.jpg',
  'pic/829226289_2152147888986242_6480014657945335275_n.jpg',
  'pic/899513026_1607493514742218_6074853317076894456_n.jpg',
  'pic/915079081_1991622738460954_5215186927081907764_n.jpg',
  'pic/925639063_1624795319678704_8247667756283694970_n.jpg',
  'pic/936961146_1650290743795828_9016806840982335156_n.jpg',
];
const isMobileBg = window.matchMedia('(max-width: 700px)').matches;
const ROWS = isMobileBg ? 6 : 5;
const PER_ROW = isMobileBg ? 4 : 7;
const tilt = document.getElementById('tilt');

function buildBackgroundGallery(pool) {
  if (!tilt || !pool.length) return;
  const frag = document.createDocumentFragment();
  for (let r = 0; r < ROWS; r++) {
    // Offset each row so adjacent rows don't align the exact same photo vertically
    const urls = Array.from({ length: PER_ROW }, (_, c) => pool[(c + r * 3) % pool.length]);
    const row = document.createElement('div');
    row.className = 'row';
    row.style.marginLeft = (-(r * 110)) + 'px';
    [...urls, ...urls].forEach(u => {
      const img = new Image();
      img.decoding = 'async';
      img.fetchPriority = 'low';
      img.src = u;
      img.alt = '';
      img.onerror = () => { img.style.visibility = 'hidden'; };
      row.appendChild(img);
    });
    frag.appendChild(row);
  }
  tilt.innerHTML = '';
  tilt.appendChild(frag);
}

buildBackgroundGallery(DEFAULT_PIC_IMAGES);

// Pause background sliding animations when tab is hidden to save CPU/GPU & battery
document.addEventListener('visibilitychange', () => {
  document.body.classList.toggle('tab-hidden', document.hidden);
});

// Auto-discover newly added photos in /pic when served over HTTP (Vercel or server.py)
if (tilt && location.protocol.startsWith('http')) {
  fetch('/api/pics')
    .then(r => (r.ok ? r.json() : Promise.reject()))
    .then(data => {
      if (data && Array.isArray(data.images) && data.images.length) {
        const same = data.images.length === DEFAULT_PIC_IMAGES.length &&
          data.images.every((v, i) => v === DEFAULT_PIC_IMAGES[i]);
        if (!same) buildBackgroundGallery(data.images);
      }
    })
    .catch(() => {});
}

// Countdown to 12 Feb 2570 (2027) 12:00, Thailand time (per-digit slide-down transition)
const TARGET = new Date('2027-02-12T12:00:00+07:00').getTime();
const pad = n => String(n).padStart(2, '0');

function setRollingNumber(el, nextStr) {
  if (!el) return;
  const prevStr = el.dataset.val || '';
  if (prevStr === nextStr) return;
  el.dataset.val = nextStr;

  // Rebuild slots if digit count changed (e.g. first render or 100 -> 99 days)
  const slots = el.querySelectorAll('.digit-slot');
  if (!prevStr || slots.length !== nextStr.length) {
    el.innerHTML = '';
    for (const ch of nextStr) {
      const slot = document.createElement('span');
      slot.className = 'digit-slot';
      slot.dataset.ch = ch;
      const cur = document.createElement('span');
      cur.className = 'digit-cur';
      cur.textContent = ch;
      slot.appendChild(cur);
      el.appendChild(slot);
    }
    return;
  }

  // Animate only the digits that actually changed
  [...nextStr].forEach((ch, i) => {
    const slot = slots[i];
    const oldCh = slot.dataset.ch;
    if (oldCh === ch) return;
    slot.dataset.ch = ch;

    slot.innerHTML = '';
    const incoming = document.createElement('span');
    incoming.className = 'digit-in';
    incoming.textContent = ch;

    const outgoing = document.createElement('span');
    outgoing.className = 'digit-out';
    outgoing.textContent = oldCh;

    slot.append(incoming, outgoing);
    incoming.addEventListener('animationend', () => {
      incoming.className = 'digit-cur';
      outgoing.remove();
    }, { once: true });
  });
}

function tick() {
  const dEl = document.getElementById('d');
  if (!dEl) return;
  let diff = Math.max(0, TARGET - Date.now());
  const d = Math.floor(diff / 864e5); diff %= 864e5;
  const h = Math.floor(diff / 36e5);  diff %= 36e5;
  const m = Math.floor(diff / 6e4);   diff %= 6e4;
  const s = Math.floor(diff / 1e3);
  setRollingNumber(dEl, pad(d));
  setRollingNumber(document.getElementById('h'), pad(h));
  setRollingNumber(document.getElementById('m'), pad(m));
  setRollingNumber(document.getElementById('s'), pad(s));
}
tick();
setInterval(tick, 1000);

// Alternate homepage label between "LAST CHAPTER!" and "#ท้าย8063"
const countdownLabelEl = document.getElementById('countdown-label');
if (countdownLabelEl) {
  const labelPhrases = [
    { text: 'LAST CHAPTER!', thai: false, duration: 5000 },
    { text: '#เทพบุตร8063', thai: true, duration: 2800 },
  ];
  let phraseIdx = 0;

  // Wrap initial phrase in a stackable layer for seamless simultaneous swap
  countdownLabelEl.innerHTML = '';
  const initialSpan = document.createElement('span');
  initialSpan.className = 'label-phrase';
  initialSpan.textContent = labelPhrases[0].text;
  countdownLabelEl.appendChild(initialSpan);

  function scheduleNextLabel() {
    setTimeout(() => {
      const outgoing = countdownLabelEl.querySelector('.label-phrase:not(.label-out)');
      phraseIdx = (phraseIdx + 1) % labelPhrases.length;
      const next = labelPhrases[phraseIdx];

      const incoming = document.createElement('span');
      incoming.className = `label-phrase label-in${next.thai ? ' is-thai' : ''}`;
      incoming.textContent = next.text;

      if (outgoing) {
        outgoing.classList.remove('label-in');
        outgoing.classList.add('label-out');
        outgoing.addEventListener('animationend', () => outgoing.remove(), { once: true });
      }
      countdownLabelEl.appendChild(incoming);
      incoming.addEventListener('animationend', () => incoming.classList.remove('label-in'), { once: true });

      scheduleNextLabel();
    }, labelPhrases[phraseIdx].duration);
  }
  scheduleNextLabel();
}

// ===== Photo page: Private Google Drive via Google Apps Script (List + View + Zoom + Video + Download + Upload) =====
// วาง URL เว็บแอป Google Apps Script (ที่ลงท้ายด้วย /exec) ตรงนี้ที่เดียว ไม่ต้องเปิดแชร์โฟลเดอร์ Drive เป็นสาธารณะ:
const DRIVE_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbwqH3c6p0-viSxTuQ48ddOb8bB8FmW4sPpigzJBePC4g6PwZj9QOFxjdH-WBu06KW9riw/exec';

const folderList = document.getElementById('folder-list');
if (folderList) {
  const authGate = document.getElementById('auth-gate');
  const authForm = document.getElementById('auth-form');
  const studentIdInput = document.getElementById('student-id-input');
  const authError = document.getElementById('auth-error');
  const photoApp = document.getElementById('photo-app');
  const studentChip = document.getElementById('student-chip');
  const logoutBtn = document.getElementById('btn-logout');

  const galleryPane = document.getElementById('gallery-pane');
  const galleryStatus = document.getElementById('gallery-status');
  const galleryGrid = document.getElementById('gallery-grid');
  const uploadBtn = document.getElementById('btn-upload');
  const refreshBtn = document.getElementById('btn-refresh');
  const backBtn = document.getElementById('btn-back-folder');
  const badge = document.getElementById('current-folder-name');

  // Lightbox elements
  const modal = document.getElementById('media-modal');
  const modalBadge = document.getElementById('modal-badge');
  const modalFilename = document.getElementById('modal-filename');
  const modalCounter = document.getElementById('modal-counter');
  const modalLoading = document.getElementById('modal-loading');
  const modalImg = document.getElementById('modal-img');
  const modalVideoWrap = document.getElementById('modal-video-wrap');
  const modalVideoPlayer = document.getElementById('modal-video-player');
  const modalStage = document.getElementById('modal-stage');
  const modalDownload = document.getElementById('modal-download');
  const modalClose = document.getElementById('modal-close');
  const modalPrev = document.getElementById('modal-prev');
  const modalNext = document.getElementById('modal-next');
  const zoomControls = document.getElementById('zoom-controls');
  const zoomInBtn = document.getElementById('zoom-in');
  const zoomOutBtn = document.getElementById('zoom-out');
  const zoomResetBtn = document.getElementById('zoom-reset');
  const zoomLevelEl = document.getElementById('zoom-level');

  const blobCache = new Map(); // fileId -> { url, name, mimeType }

  let currentFolderId = '';
  let currentFolderName = '';
  let folderStack = []; // for nested subfolders inside a selected sidebar folder
  let mediaItems = [];  // non-folder items currently displayed
  let activeIndex = -1;

  // Zoom & Pan state
  let scale = 1, panX = 0, panY = 0;
  let isDragging = false, startX = 0, startY = 0;

  function applyTransform() {
    modalImg.style.transform = `translate(${panX}px, ${panY}px) scale(${scale})`;
    zoomLevelEl.textContent = `${Math.round(scale * 100)}%`;
  }

  function resetZoom() {
    scale = 1; panX = 0; panY = 0;
    applyTransform();
  }

  function zoomBy(delta) {
    const next = Math.min(5, Math.max(0.5, +(scale + delta).toFixed(2)));
    scale = next;
    if (scale <= 1) { panX = 0; panY = 0; }
    applyTransform();
  }

  function updateHeaderLinks(id, label) {
    if (badge) badge.textContent = label;
    if (backBtn) backBtn.hidden = folderStack.length === 0;
  }

  const clientCache = new Map(); // folderId -> { ts, items }

  function decodeHtml(s) {
    const txt = document.createElement('textarea');
    txt.innerHTML = s;
    return txt.value;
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
      const probe = `${iconUrl} ${name}`;
      if (isFolder) kind = 'folder';
      else if (/\/type\/video\/|\.(mp4|mov|webm|mkv|avi|m4v)$/i.test(probe)) kind = 'video';
      else if (/\/type\/image\/|\.(jpe?g|png|gif|webp|heic|bmp|avif)$/i.test(probe)) kind = 'image';

      items.push({ id, name, kind });
    }
    return items;
  }

  const rootBtn = folderList.querySelector('.folder-btn');
  const ROOT_FOLDER_ID = rootBtn ? rootBtn.dataset.id : '';

  function syncUploadDropdown() {
    if (!uploadFolderSelect) return;
    const prev = uploadFolderSelect.value;
    uploadFolderSelect.innerHTML = '';
    [...folderList.querySelectorAll('.folder-btn')].forEach(btn => {
      const opt = document.createElement('option');
      opt.value = btn.dataset.id;
      opt.textContent = btn.textContent.trim();
      uploadFolderSelect.appendChild(opt);
    });
    if (prev && [...uploadFolderSelect.options].some(o => o.value === prev)) {
      uploadFolderSelect.value = prev;
    } else if (currentFolderId && [...uploadFolderSelect.options].some(o => o.value === currentFolderId)) {
      uploadFolderSelect.value = currentFolderId;
    }
    const sel = uploadFolderSelect.options[uploadFolderSelect.selectedIndex];
    if (sel && uploadTargetBadge) uploadTargetBadge.textContent = sel.textContent;
  }

  function populateSidebarSubfolders(subfolders) {
    // Keep only the first root button ("ทั้งหมด"), then append live subfolders from Google Drive
    const firstLi = folderList.querySelector('li');
    folderList.innerHTML = '';
    if (firstLi) folderList.appendChild(firstLi);

    const sorted = [...subfolders].sort((a, b) => {
      const rank = (name) => {
        if (name === 'ภาพรวม') return 0;
        if (/^\d+\/\d+$/.test(name)) return 1; // 6/1 .. 6/9
        return 2; // 6IS, 6IB, etc.
      };
      const ra = rank(a.name), rb = rank(b.name);
      if (ra !== rb) return ra - rb;
      if (a.name === '6IS' && b.name === '6IB') return -1;
      if (a.name === '6IB' && b.name === '6IS') return 1;
      return a.name.localeCompare(b.name, 'th', { numeric: true });
    });

    sorted.forEach(folder => {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'folder-btn' + (folder.id === currentFolderId ? ' active' : '');
      btn.dataset.id = folder.id;
      btn.textContent = folder.name;
      li.appendChild(btn);
      folderList.appendChild(li);
    });
    syncUploadDropdown();
  }

  function base64ToBlobUrl(base64, mimeType) {
    const bin = atob(base64);
    const len = bin.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
    const blob = new Blob([bytes], { type: mimeType || 'application/octet-stream' });
    return URL.createObjectURL(blob);
  }

  async function fetchPrivateMediaBlob(item, mode = 'view') {
    const cacheKey = `${item.id}:${mode}`;
    const cached = blobCache.get(cacheKey);
    if (cached) return cached;

    const endpoint = DRIVE_SCRIPT_URL.trim();
    if (!endpoint) throw new Error('NO_SCRIPT_URL');

    const url = `${endpoint}${endpoint.includes('?') ? '&' : '?'}action=media&id=${encodeURIComponent(item.id)}&mode=${mode}`;
    const r = await fetch(url);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const data = await r.json();
    if (!data || !data.ok || !data.data) {
      throw new Error((data && data.error) || 'โหลดไฟล์ไม่สำเร็จ');
    }
    const objUrl = base64ToBlobUrl(data.data, data.mimeType || item.mimeType);
    const entry = { url: objUrl, name: data.name || item.name, mimeType: data.mimeType || item.mimeType };
    blobCache.set(cacheKey, entry);
    return entry;
  }

  async function triggerDownload(item, btnEl) {
    const endpoint = DRIVE_SCRIPT_URL.trim();
    if (!endpoint) {
      window.open(`https://drive.google.com/uc?export=download&id=${item.id}`, '_blank', 'noopener');
      return;
    }
    const prevHtml = btnEl ? btnEl.innerHTML : '';
    const isModalBtn = btnEl && btnEl.id === 'modal-download';
    const spinnerSvg = '<svg class="icon icon-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>';
    if (btnEl) {
      btnEl.disabled = true;
      btnEl.classList.add('is-loading');
      btnEl.innerHTML = isModalBtn ? `${spinnerSvg}กำลังโหลด...` : spinnerSvg;
    }
    try {
      const entry = await fetchPrivateMediaBlob(item, 'full');
      const a = document.createElement('a');
      a.href = entry.url;
      a.download = entry.name || item.name || 'download';
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err) {
      alert(`ดาวน์โหลดไม่สำเร็จ: ${err.message || err}`);
    } finally {
      if (btnEl) {
        btnEl.disabled = false;
        btnEl.classList.remove('is-loading');
        btnEl.innerHTML = prevHtml;
      }
    }
  }

  const LIST_CACHE_PREFIX = 'theacs8063_drive_list_';
  const thumbCache = new Map(); // fileId -> dataUrl
  let thumbObserver = null;

  function readPersistedFolderCache(folderId) {
    try {
      const raw = localStorage.getItem(LIST_CACHE_PREFIX + folderId);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.items)) return parsed;
    } catch (_) {}
    return null;
  }

  function writePersistedFolderCache(folderId, items) {
    const key = LIST_CACHE_PREFIX + folderId;
    const payload = { ts: Date.now(), items };
    try {
      localStorage.setItem(key, JSON.stringify(payload));
    } catch (_) {
      // If quota exceeded due to inline base64 thumbs, cache metadata only
      try {
        const slim = items.map(it => it.kind === 'folder' ? it : { ...it, thumb: '' });
        localStorage.setItem(key, JSON.stringify({ ts: Date.now(), items: slim }));
      } catch (_) {}
    }
  }

  function itemsSignature(items) {
    return items.map(it => `${it.id}:${it.name}:${it.kind}:${it.size || 0}`).join('|');
  }

  async function fetchCardThumb(item, imgEl) {
    if (!item || !imgEl) return;
    if (thumbCache.has(item.id)) {
      const cached = thumbCache.get(item.id);
      if (cached) {
        item.thumb = cached;
        imgEl.src = cached;
        imgEl.style.opacity = '';
      }
      return;
    }
    const endpoint = DRIVE_SCRIPT_URL.trim();
    if (!endpoint) return;
    try {
      const url = `${endpoint}${endpoint.includes('?') ? '&' : '?'}action=media&id=${encodeURIComponent(item.id)}&mode=thumb`;
      const r = await fetch(url);
      if (!r.ok) return;
      const data = await r.json();
      if (data && data.ok && data.data) {
        const dataUrl = `data:${data.mimeType || 'image/jpeg'};base64,${data.data}`;
        thumbCache.set(item.id, dataUrl);
        item.thumb = dataUrl;
        imgEl.src = dataUrl;
        imgEl.style.opacity = '';
      }
    } catch (_) {}
  }

  function ensureThumbObserver() {
    if (thumbObserver || typeof IntersectionObserver === 'undefined') return thumbObserver;
    thumbObserver = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const img = entry.target;
        obs.unobserve(img);
        const item = img.__driveItem;
        if (item) fetchCardThumb(item, img);
      });
    }, { rootMargin: '250px 0px' });
    return thumbObserver;
  }

  async function fetchFolderItems(folderId, force = false) {
    const cached = clientCache.get(folderId);
    if (!force && cached && Date.now() - cached.ts < 60000) {
      return cached.items;
    }

    const endpoint = DRIVE_SCRIPT_URL.trim();
    if (endpoint) {
      const url = `${endpoint}${endpoint.includes('?') ? '&' : '?'}action=list&fast=1&folderId=${encodeURIComponent(folderId)}${force ? `&_=${Date.now()}` : ''}`;
      const r = await fetch(url);
      if (!r.ok) throw new Error(`Script HTTP ${r.status}`);
      const data = await r.json();
      if (!data || !data.ok || !Array.isArray(data.items)) {
        throw new Error((data && data.error) || 'Script error');
      }
      // Preserve any already-fetched inline thumbnails if fast mode returns empty thumb
      const merged = data.items.map(it => {
        if (it.thumb) {
          thumbCache.set(it.id, it.thumb);
          return it;
        }
        const known = thumbCache.get(it.id);
        return known ? { ...it, thumb: known } : it;
      });
      clientCache.set(folderId, { ts: Date.now(), items: merged });
      writePersistedFolderCache(folderId, merged);
      return merged;
    }

    // If DRIVE_SCRIPT_URL is not configured yet, check if folder happens to be public; otherwise prompt to set DRIVE_SCRIPT_URL
    const err = new Error('NO_SCRIPT_URL');
    err.code = 'NO_SCRIPT_URL';
    throw err;
  }

  function renderItems(items) {
    if (thumbObserver) thumbObserver.disconnect();
    galleryGrid.innerHTML = '';
    const folders = items
      .filter(it => it.kind === 'folder')
      .sort((a, b) => {
        const rank = (name) => name === 'ภาพรวม' ? 0 : (/^\d+\/\d+$/.test(name) ? 1 : 2);
        const ra = rank(a.name), rb = rank(b.name);
        if (ra !== rb) return ra - rb;
        if (a.name === '6IS' && b.name === '6IB') return -1;
        if (a.name === '6IB' && b.name === '6IS') return 1;
        return a.name.localeCompare(b.name, 'th', { numeric: true });
      });
    mediaItems = items.filter(it => it.kind !== 'folder');

    if (!items.length) {
      galleryStatus.hidden = false;
      galleryStatus.textContent = 'ยังไม่มีรูปหรือคลิปในโฟลเดอร์นี้ — กดปุ่ม "+ เพิ่มรูป / คลิป" ด้านบนเพื่ออัปโหลดได้เลย';
      return;
    }
    galleryStatus.hidden = true;

    // Render subfolder cards first
    folders.forEach(folder => {
      const card = document.createElement('div');
      card.className = 'media-card is-folder';
      card.innerHTML = `
        <div class="media-thumb-wrap">
          <svg class="folder-icon-svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M10 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-8l-2-2z"/>
          </svg>
        </div>
        <div class="media-meta">
          <span class="media-name"></span>
        </div>`;
      card.querySelector('.media-name').textContent = folder.name;
      card.addEventListener('click', () => {
        // If matching button exists in sidebar, activate it; otherwise push to stack
        const matchBtn = [...folderList.querySelectorAll('.folder-btn')].find(b => b.dataset.id === folder.id);
        if (matchBtn) {
          matchBtn.click();
        } else {
          folderStack.push({ id: currentFolderId, name: currentFolderName });
          loadFolder(folder.id, folder.name);
        }
      });
      galleryGrid.appendChild(card);
    });

    const obs = ensureThumbObserver();

    // Render image / video / file cards
    mediaItems.forEach((item, idx) => {
      const isVideo = item.kind === 'video';
      const card = document.createElement('div');
      card.className = 'media-card';
      const playIcon = '<svg class="icon-md" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg>';
      const playIconSm = '<svg class="icon-sm" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg>';
      const zoomIconSm = '<svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/><path d="M11 8v6"/><path d="M8 11h6"/></svg>';
      const dlIconSm = '<svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>';
      card.innerHTML = `
        <div class="media-thumb-wrap">
          <img alt="" decoding="async" loading="lazy">
          ${isVideo ? `<div class="video-play-badge"><span>${playIcon}</span></div><span class="kind-pill video">วิดีโอ</span>` : '<span class="kind-pill">รูปภาพ</span>'}
          <div class="card-actions">
            <button type="button" class="card-action-btn act-view" title="${isVideo ? 'เล่นคลิป' : 'ดูขยาย'}">${isVideo ? playIconSm : zoomIconSm}</button>
            <button type="button" class="card-action-btn act-dl" title="ดาวน์โหลด">${dlIconSm}</button>
          </div>
        </div>
        <div class="media-meta">
          <span class="media-name"></span>
        </div>`;
      const img = card.querySelector('img');
      img.alt = item.name;
      const thumbSrc = item.thumb || thumbCache.get(item.id) || '';
      if (thumbSrc) {
        item.thumb = thumbSrc;
        thumbCache.set(item.id, thumbSrc);
        img.src = thumbSrc;
      } else {
        img.style.opacity = '0';
        img.__driveItem = item;
        if (obs) obs.observe(img);
        else fetchCardThumb(item, img);
      }
      card.querySelector('.media-name').textContent = item.name;

      const dl = card.querySelector('.act-dl');
      dl.addEventListener('click', e => {
        e.stopPropagation();
        triggerDownload(item, dl);
      });

      card.addEventListener('click', () => openLightbox(idx));
      galleryGrid.appendChild(card);
    });
  }

  let loadSeq = 0;

  async function loadFolder(folderId, label, force = false) {
    const seq = ++loadSeq;
    currentFolderId = folderId;
    currentFolderName = label;
    updateHeaderLinks(folderId, label);

    galleryPane.hidden = false;

    // Show cached items immediately (stale-while-revalidate) so page never sits blank
    const memCached = clientCache.get(folderId);
    const diskCached = !memCached ? readPersistedFolderCache(folderId) : null;
    const initialCache = memCached || diskCached;
    let renderedSig = '';

    if (initialCache && Array.isArray(initialCache.items)) {
      if (!memCached) clientCache.set(folderId, initialCache);
      renderItems(initialCache.items);
      renderedSig = itemsSignature(initialCache.items);
      // If memory cache is fresh and not forced, no need to re-fetch immediately
      if (!force && memCached && Date.now() - memCached.ts < 60000) return;
    } else {
      galleryGrid.innerHTML = '';
      galleryStatus.hidden = false;
      galleryStatus.textContent = 'กำลังโหลดรูปและคลิป...';
    }

    try {
      const items = await fetchFolderItems(folderId, force);
      if (seq !== loadSeq) return;
      if (!renderedSig || itemsSignature(items) !== renderedSig) {
        renderItems(items);
      }
    } catch (err) {
      if (seq !== loadSeq) return;
      // Keep showing cached items if background refresh fails
      if (renderedSig) return;
      galleryStatus.hidden = false;
      if (err && (err.code === 'NO_SCRIPT_URL' || err.message === 'NO_SCRIPT_URL')) {
        galleryStatus.innerHTML = 'กรุณาใส่ URL ของ Google Apps Script ลงในตัวแปร <b>DRIVE_SCRIPT_URL</b> ในไฟล์ <b>script.js</b> (บรรทัดที่ 47)';
      } else {
        galleryStatus.innerHTML = `โหลดรายการไม่สำเร็จ (${(err && err.message) || 'เกิดข้อผิดพลาด'}) กรุณากดปุ่ม <b>รีเฟรช</b> ด้านบนอีกครั้ง`;
      }
    }
  }

  // ===== LightboxViewer =====
  let viewSeq = 0;

  async function openLightbox(index) {
    if (index < 0 || index >= mediaItems.length) return;
    const seq = ++viewSeq;
    activeIndex = index;
    const item = mediaItems[index];
    const isVideo = item.kind === 'video';

    modal.hidden = false;
    modalFilename.textContent = item.name;
    modalCounter.textContent = `(${index + 1} / ${mediaItems.length})`;
    modalBadge.textContent = isVideo ? 'วิดีโอ' : 'รูปภาพ';
    modalPrev.hidden = mediaItems.length <= 1;
    modalNext.hidden = mediaItems.length <= 1;

    if (modalVideoPlayer) {
      modalVideoPlayer.pause();
      modalVideoPlayer.removeAttribute('src');
      modalVideoPlayer.load();
    }

    if (isVideo) {
      modalImg.hidden = true;
      modalImg.src = '';
      zoomControls.hidden = true;
      modalVideoWrap.hidden = false;
      if (modalLoading) {
        modalLoading.hidden = false;
        modalLoading.textContent = 'กำลังโหลดวิดีโอ...';
      }
      try {
        const entry = await fetchPrivateMediaBlob(item, 'view');
        if (seq !== viewSeq) return;
        if (modalLoading) modalLoading.hidden = true;
        modalVideoPlayer.src = entry.url;
        modalVideoPlayer.play().catch(() => {});
      } catch (err) {
        if (seq !== viewSeq) return;
        if (modalLoading) modalLoading.textContent = `โหลดวิดีโอไม่สำเร็จ: ${err.message || err}`;
      }
    } else {
      modalVideoWrap.hidden = true;
      zoomControls.hidden = false;
      modalImg.hidden = false;
      resetZoom();
      // Show quick thumbnail immediately while loading full-resolution image
      modalImg.src = item.thumb || '';
      modalImg.alt = item.name;
      if (modalLoading) {
        modalLoading.hidden = false;
        modalLoading.textContent = 'กำลังโหลดภาพความละเอียดเต็ม...';
      }
      try {
        const entry = await fetchPrivateMediaBlob(item, 'view');
        if (seq !== viewSeq) return;
        modalImg.src = entry.url;
        if (modalLoading) modalLoading.hidden = true;
      } catch (err) {
        if (seq !== viewSeq) return;
        if (modalLoading) modalLoading.textContent = `โหลดภาพไม่สำเร็จ: ${err.message || err}`;
      }
    }
  }

  function closeLightbox() {
    viewSeq++;
    modal.hidden = true;
    if (modalLoading) modalLoading.hidden = true;
    if (modalVideoPlayer) {
      modalVideoPlayer.pause();
      modalVideoPlayer.removeAttribute('src');
      modalVideoPlayer.load();
    }
    modalImg.src = '';
    activeIndex = -1;
  }

  modalDownload.addEventListener('click', () => {
    if (activeIndex >= 0 && mediaItems[activeIndex]) {
      triggerDownload(mediaItems[activeIndex], modalDownload);
    }
  });

  function stepLightbox(dir) {
    if (!mediaItems.length) return;
    const next = (activeIndex + dir + mediaItems.length) % mediaItems.length;
    openLightbox(next);
  }

  modalClose.addEventListener('click', closeLightbox);
  modalPrev.addEventListener('click', () => stepLightbox(-1));
  modalNext.addEventListener('click', () => stepLightbox(1));
  modalStage.addEventListener('click', (e) => {
    if (e.target === modalStage) closeLightbox();
  });

  // Zoom buttons, mouse wheel & double-click
  zoomInBtn.addEventListener('click', () => zoomBy(0.35));
  zoomOutBtn.addEventListener('click', () => zoomBy(-0.35));
  zoomResetBtn.addEventListener('click', resetZoom);

  modalStage.addEventListener('wheel', (e) => {
    if (modal.hidden || modalImg.hidden) return;
    e.preventDefault();
    zoomBy(e.deltaY < 0 ? 0.2 : -0.2);
  }, { passive: false });

  modalImg.addEventListener('dblclick', () => {
    if (scale > 1) resetZoom();
    else { scale = 2.2; applyTransform(); }
  });

  // Drag to pan when zoomed
  modalImg.addEventListener('pointerdown', (e) => {
    if (scale <= 1) return;
    isDragging = true;
    startX = e.clientX - panX;
    startY = e.clientY - panY;
    modalImg.classList.add('dragging');
    modalImg.setPointerCapture(e.pointerId);
  });
  modalImg.addEventListener('pointermove', (e) => {
    if (!isDragging) return;
    panX = e.clientX - startX;
    panY = e.clientY - startY;
    applyTransform();
  });
  const endDrag = () => {
    isDragging = false;
    modalImg.classList.remove('dragging');
  };
  modalImg.addEventListener('pointerup', endDrag);
  modalImg.addEventListener('pointercancel', endDrag);

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    if (modal.hidden) return;
    if (e.key === 'Escape') closeLightbox();
    else if (e.key === 'ArrowLeft') stepLightbox(-1);
    else if (e.key === 'ArrowRight') stepLightbox(1);
    else if (!modalImg.hidden && (e.key === '+' || e.key === '=')) zoomBy(0.35);
    else if (!modalImg.hidden && e.key === '-') zoomBy(-0.35);
    else if (!modalImg.hidden && e.key === '0') resetZoom();
  });

  // Sidebar folder clicks
  folderList.addEventListener('click', (e) => {
    const btn = e.target.closest('.folder-btn');
    if (!btn) return;
    folderList.querySelectorAll('.folder-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    folderStack = [];
    loadFolder(btn.dataset.id, btn.textContent.trim());
  });

  if (backBtn) {
    backBtn.addEventListener('click', () => {
      const prev = folderStack.pop();
      if (prev) loadFolder(prev.id, prev.name);
    });
  }

  if (refreshBtn) {
    refreshBtn.addEventListener('click', () => {
      if (currentFolderId) loadFolder(currentFolderId, currentFolderName, true);
    });
  }

  // ===== In-page Upload Modal =====
  const uploadModal = document.getElementById('upload-modal');
  const uploadClose = document.getElementById('upload-close');
  const uploadCancel = document.getElementById('upload-cancel');
  const uploadSubmit = document.getElementById('upload-submit');
  const uploadInput = document.getElementById('upload-input');
  const uploadDropzone = document.getElementById('upload-dropzone');
  const uploadQueueEl = document.getElementById('upload-queue');
  const uploadFolderSelect = document.getElementById('upload-folder-select');
  const uploadTargetBadge = document.getElementById('upload-target-badge');
  const uploadMsg = document.getElementById('upload-msg');

  let queuedFiles = [];
  let isUploading = false;

  function showUploadMsg(text, type = '') {
    if (!uploadMsg) return;
    if (!text) { uploadMsg.hidden = true; uploadMsg.textContent = ''; return; }
    uploadMsg.hidden = false;
    uploadMsg.className = `upload-msg${type ? ' ' + type : ''}`;
    uploadMsg.textContent = text;
  }

  function formatBytes(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1048576).toFixed(1)} MB`;
  }

  // Populate folder dropdown from sidebar buttons
  if (uploadFolderSelect) {
    syncUploadDropdown();
    uploadFolderSelect.addEventListener('change', () => {
      const sel = uploadFolderSelect.options[uploadFolderSelect.selectedIndex];
      if (sel && uploadTargetBadge) uploadTargetBadge.textContent = sel.textContent;
    });
  }

  function updateQueueRow(entry) {
    if (!entry || !entry.el) return;
    const statusEl = entry.el.querySelector('.queue-status');
    if (statusEl) {
      statusEl.className = `queue-status ${entry.state || ''}`;
      statusEl.textContent = entry.statusText || 'พร้อมอัปโหลด';
    }
    const sizeEl = entry.el.querySelector('.queue-size');
    if (sizeEl && entry.sizeLabel) {
      sizeEl.textContent = entry.sizeLabel;
    }
  }

  function renderQueue() {
    uploadQueueEl.innerHTML = '';
    queuedFiles.forEach((entry, idx) => {
      const li = document.createElement('li');
      li.className = 'queue-item';
      const isVid = entry.file.type.startsWith('video/');
      const filmIcon = '<svg class="icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg>';
      const closeIconSm = '<svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';
      li.innerHTML = `
        <div class="queue-thumb">${isVid ? filmIcon : ''}</div>
        <div class="queue-info">
          <div class="queue-name"></div>
          <div class="queue-meta"><span class="queue-size"></span><span>${isVid ? 'วิดีโอ' : 'รูปภาพ'}</span></div>
        </div>
        <span class="queue-status ${entry.state || ''}">${entry.statusText || 'พร้อมอัปโหลด'}</span>
        ${isUploading ? '' : `<button type="button" class="queue-remove" title="เอาออก">${closeIconSm}</button>`}`;
      li.querySelector('.queue-name').textContent = entry.file.name;
      li.querySelector('.queue-size').textContent = entry.sizeLabel || formatBytes(entry.file.size);
      if (!isVid && entry.previewUrl) {
        const img = document.createElement('img');
        img.src = entry.previewUrl;
        img.className = 'queue-thumb';
        li.querySelector('.queue-thumb').replaceWith(img);
      }
      const rm = li.querySelector('.queue-remove');
      if (rm) {
        rm.addEventListener('click', () => {
          if (entry.previewUrl) URL.revokeObjectURL(entry.previewUrl);
          queuedFiles.splice(idx, 1);
          renderQueue();
        });
      }
      entry.el = li;
      uploadQueueEl.appendChild(li);
    });
    uploadSubmit.disabled = isUploading || queuedFiles.length === 0;
  }

  function addFilesToQueue(fileList) {
    showUploadMsg('');
    [...fileList].forEach(file => {
      if (!/^(image|video)\//i.test(file.type)) return;
      const previewUrl = file.type.startsWith('image/') ? URL.createObjectURL(file) : '';
      queuedFiles.push({
        file,
        previewUrl,
        state: '',
        statusText: 'พร้อมอัปโหลด',
        sizeLabel: formatBytes(file.size),
        el: null,
      });
    });
    renderQueue();
  }

  function openUploadModal() {
    if (!uploadModal) return;
    uploadModal.hidden = false;
    showUploadMsg('');
    if (uploadFolderSelect && currentFolderId) {
      const hasOpt = [...uploadFolderSelect.options].some(o => o.value === currentFolderId);
      if (hasOpt) uploadFolderSelect.value = currentFolderId;
      const sel = uploadFolderSelect.options[uploadFolderSelect.selectedIndex];
      if (sel && uploadTargetBadge) uploadTargetBadge.textContent = sel.textContent;
    }
  }

  function closeUploadModal() {
    if (!uploadModal || isUploading) return;
    uploadModal.hidden = true;
  }

  function fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const res = String(reader.result || '');
        const comma = res.indexOf(',');
        resolve(comma >= 0 ? res.slice(comma + 1) : res);
      };
      reader.onerror = () => reject(reader.error || new Error('อ่านไฟล์ไม่สำเร็จ'));
      reader.readAsDataURL(file);
    });
  }

  async function uploadSingleFile(endpoint, folderId, file) {
    const base64 = await fileToBase64(file);
    const payload = JSON.stringify({
      folderId,
      fileName: file.name,
      mimeType: file.type || 'application/octet-stream',
      data: base64,
    });
    // Use text/plain to avoid CORS preflight rejection on Google Apps Script Web Apps
    const r = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: payload,
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const data = await r.json();
    if (!data || !data.ok) throw new Error((data && data.error) || 'อัปโหลดไม่สำเร็จ');
    return data;
  }

  async function startUploadAll() {
    const endpoint = DRIVE_SCRIPT_URL.trim();
    if (!endpoint) {
      showUploadMsg('ยังไม่ได้ตั้งค่า DRIVE_SCRIPT_URL ในไฟล์ script.js', 'err');
      return;
    }
    if (!queuedFiles.length || isUploading) return;

    const targetFolderId = uploadFolderSelect ? uploadFolderSelect.value : currentFolderId;
    const total = queuedFiles.length;
    const pending = queuedFiles.filter(e => e.state !== 'ok');
    let okCount = total - pending.length;
    let doneCount = okCount;
    let failMsg = '';

    isUploading = true;
    uploadSubmit.textContent = `กำลังอัปโหลด (${doneCount}/${total})...`;
    renderQueue();
    showUploadMsg('');

    await Promise.all(pending.map(async (entry) => {
      entry.state = 'run';
      entry.statusText = 'กำลังอัปโหลด...';
      updateQueueRow(entry);

      try {
        const res = await uploadSingleFile(endpoint, targetFolderId, entry.file);
        entry.state = 'ok';
        entry.statusText = 'สำเร็จ';
        okCount++;
        // Record upload log to Supabase without blocking or failing the upload
        logUploadToSupabase({
          fileId: res && res.id ? res.id : null,
          fileName: (res && res.name) || entry.file.name,
          mimeType: (res && res.mimeType) || entry.file.type || null,
          fileSize: entry.file.size,
          folderId: targetFolderId,
        });
      } catch (err) {
        entry.state = 'err';
        entry.statusText = 'ล้มเหลว';
        failMsg = `อัปโหลด "${entry.file.name}" ไม่สำเร็จ: ${err.message || err}`;
        showUploadMsg(failMsg, 'err');
      }
      doneCount++;
      uploadSubmit.textContent = `กำลังอัปโหลด (${doneCount}/${total})...`;
      updateQueueRow(entry);
    }));

    isUploading = false;
    uploadSubmit.textContent = 'เริ่มอัปโหลด';
    renderQueue();

    if (okCount === total) {
      showUploadMsg(`อัปโหลดสำเร็จทั้งหมด ${okCount} ไฟล์! กำลังอัปเดตแกลเลอรี...`, 'ok');
      queuedFiles.forEach(e => e.previewUrl && URL.revokeObjectURL(e.previewUrl));
      queuedFiles = [];
      renderQueue();
      clientCache.delete(targetFolderId);
      if (currentFolderId === targetFolderId) {
        loadFolder(currentFolderId, currentFolderName, true);
      }
    } else if (failMsg) {
      showUploadMsg(failMsg, 'err');
    }
  }

  if (uploadBtn) uploadBtn.addEventListener('click', openUploadModal);
  if (uploadClose) uploadClose.addEventListener('click', closeUploadModal);
  if (uploadCancel) uploadCancel.addEventListener('click', closeUploadModal);
  if (uploadModal) {
    uploadModal.addEventListener('click', (e) => {
      if (e.target === uploadModal) closeUploadModal();
    });
  }
  if (uploadInput) {
    uploadInput.addEventListener('change', () => {
      if (uploadInput.files && uploadInput.files.length) {
        addFilesToQueue(uploadInput.files);
        uploadInput.value = '';
      }
    });
  }
  if (uploadDropzone) {
    ['dragenter', 'dragover'].forEach(ev => uploadDropzone.addEventListener(ev, (e) => {
      e.preventDefault();
      uploadDropzone.classList.add('dragover');
    }));
    ['dragleave', 'drop'].forEach(ev => uploadDropzone.addEventListener(ev, (e) => {
      e.preventDefault();
      uploadDropzone.classList.remove('dragover');
    }));
    uploadDropzone.addEventListener('drop', (e) => {
      if (e.dataTransfer && e.dataTransfer.files) addFilesToQueue(e.dataTransfer.files);
    });
  }
  if (uploadSubmit) uploadSubmit.addEventListener('click', startUploadAll);

  // ===== M.6 Student ID Authentication via Supabase (Room-locked) =====
  const SUPABASE_URL = 'https://qoczomrlaxbmuvitnzul.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_MxKsP9IhyPRcYebvX-OR6Q_kuW8daom';
  const M6_ROOM_FOLDERS = {
    '6/1': '1kIn0XRhNAZAjHpfc9HDzBb4aIseOY983',
    '6/2': '1Pp6wXBkNAnFFV4RDE-MIQ917NsAY8zip',
    '6/3': '1MemOWws7SITmnen3Hus84MD92hZNBPQd',
    '6/4': '1fbz1UnF5IzFn1mvWKwSoGTWL_TAch79B',
    '6/5': '1lSuMSKBN2NYUPMhX_nYKLt4G7IvnTOeG',
    '6/6': '14Xu-UZQchZUJBro5kcdMS6vaMS13o1hx',
    '6/7': '1uqadyAytHWXQAGLHffgx0r215mp-eo91',
    '6/8': '15HO4Qv-c3Vxa2BiNeaRxm0fMqyh8wdSB',
    '6/9': '10CPGOdu8XcGbVu1m_ve17w5MyN1Vy7gC',
    '6IS': '1I4539izmqwbXv7FAs-kf-wwvgu7Ts9X8',
    '6IB': '15E_0on__kfUNKjT3MYcBIM8kSipF3ClQ',
  };
  const SESSION_KEY = 'theacs8063_m6_student_session';
  const authSubmitBtn = authForm ? authForm.querySelector('.auth-submit') : null;
  let currentStudent = null;

  function logUploadToSupabase({ fileId, fileName, mimeType, fileSize, folderId }) {
    let student = currentStudent;
    if (!student) {
      try {
        const raw = sessionStorage.getItem(SESSION_KEY);
        student = raw ? JSON.parse(raw) : null;
      } catch (_) {}
    }
    if (!student || !student.sid) return;

    const payload = {
      student_id: student.sid,
      student_name: student.name || null,
      student_class: student.room || null,
      student_no: student.no ?? null,
      folder_key: student.folderKey || null,
      folder_id: folderId || null,
      drive_file_id: fileId || null,
      file_name: fileName || null,
      mime_type: mimeType || null,
      file_size: typeof fileSize === 'number' ? fileSize : null,
    };

    fetch(`${SUPABASE_URL}/rest/v1/upload_logs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        Prefer: 'return=minimal',
      },
      body: JSON.stringify(payload),
    }).catch(err => console.warn('Upload log failed:', err));
  }

  function showAuthError(msg) {
    if (!authError) return;
    if (!msg) { authError.hidden = true; authError.textContent = ''; return; }
    authError.hidden = false;
    authError.textContent = msg;
  }

  async function lookupStudentFromSupabase(sid) {
    const url = `${SUPABASE_URL}/rest/v1/students?student_id=eq.${encodeURIComponent(sid)}&select=student_id,name,student_class,student_no,folder_key&limit=1`;
    const r = await fetch(url, {
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
      },
    });
    if (!r.ok) {
      throw new Error(`Supabase HTTP ${r.status}`);
    }
    const rows = await r.json();
    if (!Array.isArray(rows) || !rows.length) return null;
    const row = rows[0];
    const room = String(row.student_class || '').trim();
    if (!room.startsWith('ม.6/')) return null;
    const folderKey = String(row.folder_key || room.replace('ม.', '').replace('/', '')).trim();
    return {
      sid: String(row.student_id || sid).trim(),
      name: String(row.name || '').trim(),
      room,
      folderKey,
      no: row.student_no,
    };
  }

  function enterStudentRoom(sid, student) {
    const folderId = M6_ROOM_FOLDERS[student.folderKey] || '';
    if (!folderId) {
      showAuthError(`ไม่พบโฟลเดอร์ของห้อง ${student.room}`);
      return;
    }

    currentStudent = { sid, ...student };
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(currentStudent));
    showAuthError('');

    // Lock sidebar & upload dropdown strictly to this student's own room
    folderList.innerHTML = '';
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'folder-btn active';
    btn.dataset.id = folderId;
    btn.textContent = student.room;
    li.appendChild(btn);
    folderList.appendChild(li);

    folderStack = [];
    currentFolderId = folderId;
    currentFolderName = student.room;
    syncUploadDropdown();

    if (studentChip) {
      studentChip.textContent = `${sid} · ${student.name} (${student.room})`;
    }
    if (authGate) authGate.hidden = true;
    if (photoApp) photoApp.hidden = false;

    loadFolder(folderId, student.room);
  }

  function logoutStudent() {
    currentStudent = null;
    sessionStorage.removeItem(SESSION_KEY);
    loadSeq++;
    closeLightbox();
    closeUploadModal();
    folderList.innerHTML = '';
    galleryGrid.innerHTML = '';
    mediaItems = [];
    currentFolderId = '';
    currentFolderName = '';
    if (photoApp) photoApp.hidden = true;
    if (authGate) authGate.hidden = false;
    if (studentIdInput) {
      studentIdInput.value = '';
      studentIdInput.focus();
    }
  }

  if (authForm) {
    authForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const sid = String(studentIdInput ? studentIdInput.value : '').trim();
      if (!sid) {
        showAuthError('กรุณากรอกเลขประจำตัวนักเรียน');
        return;
      }
      showAuthError('');
      const prevLabel = authSubmitBtn ? authSubmitBtn.textContent : '';
      if (authSubmitBtn) { authSubmitBtn.disabled = true; authSubmitBtn.textContent = 'กำลังตรวจสอบ...'; }
      try {
        const student = await lookupStudentFromSupabase(sid);
        if (!student) {
          showAuthError('ไม่พบเลขประจำตัวนี้ในระดับชั้น ม.6 (เข้าดูได้เฉพาะนักเรียน ม.6 เท่านั้น)');
          return;
        }
        enterStudentRoom(student.sid, student);
      } catch (err) {
        showAuthError(`เชื่อมต่อฐานข้อมูล Supabase ไม่สำเร็จ (${err.message || err})`);
      } finally {
        if (authSubmitBtn) { authSubmitBtn.disabled = false; authSubmitBtn.textContent = prevLabel; }
      }
    });
  }

  if (logoutBtn) {
    logoutBtn.addEventListener('click', logoutStudent);
  }

  // Restore session in current tab if already verified
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    const saved = raw ? JSON.parse(raw) : null;
    if (saved && saved.sid && saved.folderKey && M6_ROOM_FOLDERS[saved.folderKey]) {
      enterStudentRoom(saved.sid, saved);
    } else if (studentIdInput) {
      studentIdInput.focus();
    }
  } catch (_) {
    if (studentIdInput) studentIdInput.focus();
  }
}

// ===== Smooth Page Transitions between internal pages =====
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // Ensure page is visible when navigated back via browser bfcache
  window.addEventListener('pageshow', () => {
    document.body.classList.remove('page-leaving');
  });

  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const link = e.target.closest('a[href]');
    if (!link) return;
    if (link.target === '_blank' || link.hasAttribute('download')) return;

    const rawHref = link.getAttribute('href') || '';
    if (!rawHref || rawHref.startsWith('#') || /^(https?:|mailto:|tel:|javascript:)/i.test(rawHref)) return;

    const currentFile = location.pathname.split('/').pop() || 'index.html';
    const targetFile = rawHref.split('#')[0].split('?')[0].split('/').pop() || 'index.html';
    if (currentFile === targetFile) {
      e.preventDefault();
      return;
    }

    e.preventDefault();
    document.body.classList.add('page-leaving');
    setTimeout(() => {
      window.location.href = rawHref;
    }, 260);
  });
})();
