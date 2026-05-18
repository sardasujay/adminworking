// ============================================
// GALLERY MODULE
// ============================================
// Purpose: Manage project photo albums for public gallery
// Each album: title + cover photo + multiple sub-photos
// Dependencies: config.js, storage.js
// ============================================

function getGallery() {
  const data = getFromStorage(STORAGE_KEYS.gallery);
  return Array.isArray(data) ? data : [];
}
function saveGallery(list) {
  saveToStorage(STORAGE_KEYS.gallery, list);
}
function generateGalleryId() {
  return 'GLR-' + Date.now();
}

// ── Load / Render Admin Table ─────────────────────────────────────────────────

function loadGallery() {
  const albums = getGallery();
  const tbody = document.getElementById('galleryTableBody');
  if (!tbody) return;

  if (albums.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="no-data">No project photos yet. Click "Add Album" to get started.</td></tr>';
    return;
  }

  // Newest first
  const sorted = [...albums].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  tbody.innerHTML = sorted.map(a => {
    const thumbHtml = a.cover
      ? `<img src="${a.cover}" style="width:70px;height:52px;object-fit:cover;border-radius:5px;border:1px solid #333;">`
      : `<div style="width:70px;height:52px;background:#1a1a1a;border-radius:5px;display:flex;align-items:center;justify-content:center;color:#444;"><i class="fas fa-image" style="font-size:18px;"></i></div>`;
    const photoCnt = (a.photos || []).length;
    const visibleBadge = a.visible !== false
      ? '<span style="background:#4CAF50;color:#fff;padding:3px 10px;border-radius:12px;font-size:11px;font-weight:600;">Visible</span>'
      : '<span style="background:#555;color:#fff;padding:3px 10px;border-radius:12px;font-size:11px;font-weight:600;">Hidden</span>';

    return `<tr>
      <td>${thumbHtml}</td>
      <td>
        <strong style="color:#fff;">${a.title}</strong><br>
        <span style="color:#888;font-size:12px;">${a.description || ''}</span>
      </td>
      <td style="color:#c19a6b;text-align:center;font-weight:700;">${photoCnt + 1}<br><small style="color:#555;font-weight:400;">photos</small></td>
      <td style="text-align:center;">${visibleBadge}</td>
      <td style="color:#888;font-size:12px;">${formatGalleryDate(a.createdAt)}</td>
      <td>
        <button onclick="showEditAlbum('${a.id}')" title="Edit" style="background:#2196F3;color:#fff;border:none;padding:6px 10px;border-radius:4px;cursor:pointer;margin-right:4px;font-size:12px;"><i class="fas fa-edit"></i></button>
        <button onclick="toggleAlbumVisibility('${a.id}')" title="Toggle Visibility" style="background:#FF9800;color:#fff;border:none;padding:6px 10px;border-radius:4px;cursor:pointer;margin-right:4px;font-size:12px;"><i class="fas fa-eye"></i></button>
        <button onclick="deleteAlbum('${a.id}')" title="Delete" style="background:#f44336;color:#fff;border:none;padding:6px 10px;border-radius:4px;cursor:pointer;font-size:12px;"><i class="fas fa-trash"></i></button>
      </td>
    </tr>`;
  }).join('');
}

function formatGalleryDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

// ── Add / Edit Modal ──────────────────────────────────────────────────────────

function showAddAlbum()       { openAlbumModal(null); }
function showEditAlbum(id)    {
  const a = getGallery().find(a => a.id === id);
  if (a) openAlbumModal(a);
}

function openAlbumModal(album) {
  const isEdit = !!album;
  const a = album || {};
  // existing sub-photos stored in _editPhotos array
  window._editAlbumPhotos = a.photos ? [...a.photos] : [];

  const modalBody = document.getElementById('modalBody');
  if (!modalBody) return;

  modalBody.innerHTML = `
    <h3 style="color:#c19a6b;margin-bottom:20px;border-bottom:1px solid #333;padding-bottom:10px;">
      <i class="fas fa-images"></i> ${isEdit ? 'Edit Project Album' : 'Add Project Album'}
    </h3>
    <form id="albumForm" onsubmit="saveAlbum(event)">

      <!-- Title + Description -->
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:16px;">
        <div>
          <label style="color:#aaa;font-size:13px;margin-bottom:5px;display:block;">Album Title *</label>
          <input type="text" id="albumTitle" value="${a.title || ''}" required
            style="width:100%;padding:10px;background:#0a0a0a;border:1px solid #333;color:#fff;border-radius:6px;font-size:14px;box-sizing:border-box;"
            placeholder="e.g. Modular Kitchen — HSR Layout">
        </div>
        <div>
          <label style="color:#aaa;font-size:13px;margin-bottom:5px;display:block;">Short Description</label>
          <input type="text" id="albumDesc" value="${a.description || ''}"
            style="width:100%;padding:10px;background:#0a0a0a;border:1px solid #333;color:#fff;border-radius:6px;font-size:14px;box-sizing:border-box;"
            placeholder="e.g. 2BHK complete interior, Bangalore">
        </div>
      </div>

      <!-- Cover Photo -->
      <div style="margin-bottom:20px;">
        <label style="color:#c19a6b;font-size:13px;font-weight:700;margin-bottom:8px;display:block;">
          <i class="fas fa-image"></i> Cover Photo * <span style="color:#555;font-weight:400;font-size:11px;">(main photo shown on homepage)</span>
        </label>
        <div style="display:flex;gap:10px;align-items:flex-start;flex-wrap:wrap;">
          <input type="text" id="albumCoverUrl" value="${a.cover || ''}" oninput="previewAlbumCoverUrl()"
            style="flex:1;min-width:200px;padding:10px;background:#0a0a0a;border:1px solid #333;color:#fff;border-radius:6px;font-size:13px;box-sizing:border-box;"
            placeholder="Paste image URL or upload →">
          <label style="cursor:pointer;padding:10px 14px;background:#1a1a1a;border:1px solid #333;border-radius:6px;color:#aaa;font-size:13px;white-space:nowrap;">
            <i class="fas fa-upload"></i> Upload
            <input type="file" accept="image/*" onchange="uploadAlbumCover(this)" style="display:none;">
          </label>
        </div>
        <div id="albumCoverPreview" style="margin-top:10px;">
          ${a.cover ? `<img src="${a.cover}" style="height:120px;border-radius:8px;border:2px solid #c19a6b;object-fit:cover;">` : ''}
        </div>
        <div style="margin-top:8px;">
          <input type="text" id="albumCoverAlt" value="${a.coverAlt || ''}"
            style="width:100%;padding:9px;background:#0a0a0a;border:1px solid #333;color:#fff;border-radius:6px;font-size:12px;box-sizing:border-box;"
            placeholder="SEO alt text for cover photo (e.g. Modular Kitchen Interior Bangalore HSR Layout)">
        </div>
      </div>

      <!-- Additional Photos -->
      <div style="margin-bottom:20px;">
        <label style="color:#c19a6b;font-size:13px;font-weight:700;margin-bottom:8px;display:block;">
          <i class="fas fa-th"></i> Additional Project Photos <span style="color:#555;font-weight:400;font-size:11px;">(shown as thumbnails below cover)</span>
        </label>
        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:6px;">
          <input type="text" id="albumPhotoUrlInput"
            style="flex:1;min-width:200px;padding:10px;background:#0a0a0a;border:1px solid #333;color:#fff;border-radius:6px;font-size:13px;box-sizing:border-box;"
            placeholder="Paste image URL and click Add →"
            onkeydown="if(event.key==='Enter'){event.preventDefault();addPhotoFromUrl();}">
          <button type="button" onclick="addPhotoFromUrl()"
            style="padding:10px 16px;background:#333;color:#fff;border:1px solid #444;border-radius:6px;cursor:pointer;font-size:13px;white-space:nowrap;">
            + Add URL
          </button>
          <label style="cursor:pointer;padding:10px 14px;background:#1a1a1a;border:1px solid #333;border-radius:6px;color:#aaa;font-size:13px;white-space:nowrap;">
            <i class="fas fa-upload"></i> Upload Photos
            <input type="file" accept="image/*" multiple onchange="uploadMultiplePhotos(this)" style="display:none;">
          </label>
        </div>
        <div style="margin-bottom:10px;">
          <input type="text" id="albumPhotoAltInput"
            style="width:100%;padding:9px;background:#0a0a0a;border:1px solid #333;color:#fff;border-radius:6px;font-size:12px;box-sizing:border-box;"
            placeholder="SEO alt text for this photo (e.g. Kitchen Tiles Interior Design Bangalore — optional)">
        </div>
        <div id="albumPhotosGrid" style="display:flex;flex-wrap:wrap;gap:10px;min-height:30px;"></div>
        <p style="color:#555;font-size:11px;margin-top:8px;"><i class="fas fa-info-circle"></i> Click the × on any photo to remove it</p>
      </div>

      <!-- Visibility -->
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:20px;">
        <label style="cursor:pointer;display:flex;align-items:center;gap:8px;color:#aaa;font-size:14px;">
          <input type="checkbox" id="albumVisible" ${(a.visible !== false) ? 'checked' : ''} style="accent-color:#4CAF50;width:16px;height:16px;">
          <span style="color:#4CAF50;font-weight:600;"><i class="fas fa-eye"></i> Show on public homepage</span>
        </label>
      </div>

      <input type="hidden" id="albumEditId" value="${a.id || ''}">

      <div style="display:flex;gap:10px;justify-content:flex-end;border-top:1px solid #222;padding-top:16px;">
        <button type="button" onclick="closeModal()" style="padding:12px 24px;background:#333;color:#fff;border:none;border-radius:6px;cursor:pointer;font-size:14px;font-weight:600;">Cancel</button>
        <button type="submit" style="padding:12px 28px;background:#c19a6b;color:#000;border:none;border-radius:6px;cursor:pointer;font-size:14px;font-weight:700;">
          <i class="fas fa-save"></i> ${isEdit ? 'Update Album' : 'Save Album'}
        </button>
      </div>
    </form>
  `;

  document.getElementById('modal').style.display = 'block';
  renderAlbumPhotosGrid();
}

// ── Photo helpers in modal ────────────────────────────────────────────────────

function previewAlbumCoverUrl() {
  const url = document.getElementById('albumCoverUrl').value.trim();
  document.getElementById('albumCoverPreview').innerHTML = url
    ? `<img src="${url}" style="height:120px;border-radius:8px;border:2px solid #c19a6b;object-fit:cover;" onerror="this.style.display='none'">`
    : '';
}

function uploadAlbumCover(input) {
  const file = input.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    document.getElementById('albumCoverUrl').value = e.target.result;
    document.getElementById('albumCoverPreview').innerHTML =
      `<img src="${e.target.result}" style="height:120px;border-radius:8px;border:2px solid #c19a6b;object-fit:cover;">`;
  };
  reader.readAsDataURL(file);
}

function addPhotoFromUrl() {
  const input    = document.getElementById('albumPhotoUrlInput');
  const altInput = document.getElementById('albumPhotoAltInput');
  const url = input.value.trim();
  if (!url) return;
  const alt = altInput ? altInput.value.trim() : '';
  window._editAlbumPhotos.push(alt ? { url, alt } : url);
  input.value = '';
  if (altInput) altInput.value = '';
  renderAlbumPhotosGrid();
}

function uploadMultiplePhotos(input) {
  const files = Array.from(input.files);
  let loaded = 0;
  files.forEach(file => {
    const reader = new FileReader();
    reader.onload = e => {
      window._editAlbumPhotos.push(e.target.result);
      loaded++;
      if (loaded === files.length) renderAlbumPhotosGrid();
    };
    reader.readAsDataURL(file);
  });
  input.value = '';
}

function removeAlbumPhoto(idx) {
  window._editAlbumPhotos.splice(idx, 1);
  renderAlbumPhotosGrid();
}

function renderAlbumPhotosGrid() {
  const grid = document.getElementById('albumPhotosGrid');
  if (!grid) return;
  const photos = window._editAlbumPhotos || [];
  if (photos.length === 0) {
    grid.innerHTML = '<span style="color:#444;font-size:13px;">No additional photos yet</span>';
    return;
  }
  grid.innerHTML = photos.map((p, i) => {
    const src = typeof p === 'object' ? p.url : p;
    const alt = typeof p === 'object' ? (p.alt || '') : '';
    return `<div style="position:relative;display:inline-block;text-align:center;vertical-align:top;">
      <img src="${src}" title="${alt}" style="width:90px;height:68px;object-fit:cover;border-radius:6px;border:1px solid #333;" onerror="this.style.opacity='0.3'">
      <button type="button" onclick="removeAlbumPhoto(${i})"
        style="position:absolute;top:-6px;right:-6px;background:#f44336;color:#fff;border:none;border-radius:50%;width:20px;height:20px;font-size:12px;cursor:pointer;line-height:1;display:flex;align-items:center;justify-content:center;">×</button>
      ${alt ? `<div style="font-size:9px;color:#888;max-width:90px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;margin-top:2px;" title="${alt}">${alt}</div>` : ''}
    </div>`;
  }).join('');
}

// ── Save ──────────────────────────────────────────────────────────────────────

function saveAlbum(event) {
  event.preventDefault();
  const id       = document.getElementById('albumEditId').value;
  const isEdit   = !!id;
  const title    = document.getElementById('albumTitle').value.trim();
  const desc     = document.getElementById('albumDesc').value.trim();
  const cover    = document.getElementById('albumCoverUrl').value.trim();
  const coverAlt = (document.getElementById('albumCoverAlt') || {}).value || '';
  const visible  = document.getElementById('albumVisible').checked;
  const photos   = window._editAlbumPhotos || [];

  if (!cover) { alert('Please add a cover photo.'); return; }

  const albums = getGallery();
  const now = new Date().toISOString();

  if (isEdit) {
    const idx = albums.findIndex(a => a.id === id);
    if (idx !== -1) albums[idx] = { ...albums[idx], title, description: desc, cover, coverAlt, photos, visible, updatedAt: now };
  } else {
    albums.push({ id: generateGalleryId(), title, description: desc, cover, coverAlt, photos, visible, createdAt: now, updatedAt: now });
  }

  saveGallery(albums);
  closeModal();
  loadGallery();
  showGalleryToast(isEdit ? 'Album updated!' : 'Album added to homepage gallery!');
}

// ── Toggle Visibility / Delete ────────────────────────────────────────────────

function toggleAlbumVisibility(id) {
  const albums = getGallery();
  const idx = albums.findIndex(a => a.id === id);
  if (idx === -1) return;
  albums[idx].visible = albums[idx].visible === false ? true : false;
  albums[idx].updatedAt = new Date().toISOString();
  saveGallery(albums);
  loadGallery();
}

function deleteAlbum(id) {
  if (!confirm('Delete this album? All photos will be removed from the homepage gallery.')) return;
  saveGallery(getGallery().filter(a => a.id !== id));
  loadGallery();
  showGalleryToast('Album deleted.');
}

// ── Toast ─────────────────────────────────────────────────────────────────────

function showGalleryToast(msg) {
  let t = document.getElementById('galleryToast');
  if (!t) {
    t = document.createElement('div');
    t.id = 'galleryToast';
    t.style.cssText = 'position:fixed;bottom:30px;right:30px;background:#4CAF50;color:#fff;padding:14px 22px;border-radius:8px;font-size:14px;font-weight:600;z-index:9999;box-shadow:0 4px 16px rgba(0,0,0,.4);transition:opacity .4s;';
    document.body.appendChild(t);
  }
  t.textContent = '✓ ' + msg;
  t.style.opacity = '1';
  setTimeout(() => { t.style.opacity = '0'; }, 2800);
}

console.log('✓ gallery.js loaded');
