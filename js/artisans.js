// ============================================
// ARTISANS MODULE
// ============================================
// Purpose: Handcrafted Artisan Directory — CRUD + click tracking
// Dependencies: config.js, storage.js, state.js
// ============================================

// ── Helpers ──────────────────────────────────────────────────────────────────

function getArtisans() {
  const data = getFromStorage(STORAGE_KEYS.artisans);
  return Array.isArray(data) ? data : [];
}

function saveArtisans(list) {
  saveToStorage(STORAGE_KEYS.artisans, list);
}

function getArtisanClicks() {
  const data = getFromStorage(STORAGE_KEYS.artisanClicks);
  return Array.isArray(data) ? data : [];
}

function saveArtisanClicks(list) {
  saveToStorage(STORAGE_KEYS.artisanClicks, list);
}

function generateArtisanId() {
  return 'ART-' + Date.now();
}

// ── Click Tracking ────────────────────────────────────────────────────────────

/**
 * Record a click (instagram / whatsapp) then redirect
 * Called from public artisan-directory.html as well as inline buttons
 */
function recordArtisanClick(artisanId, clickType, redirectUrl) {
  const clicks = getArtisanClicks();
  clicks.push({
    id: 'CLK-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
    artisan_id: artisanId,
    click_type: clickType,          // 'instagram' | 'whatsapp'
    timestamp: new Date().toISOString(),
    user_agent: navigator.userAgent.slice(0, 100)
  });
  saveArtisanClicks(clicks);

  // Open in new tab after recording
  if (redirectUrl) {
    window.open(redirectUrl, '_blank', 'noopener,noreferrer');
  }
}

// ── Load / Render Artisans Table (Admin) ─────────────────────────────────────

function loadArtisans() {
  const artisans = getArtisans();
  const clicks = getArtisanClicks();
  const searchVal = (document.getElementById('searchArtisans') || {}).value || '';
  const filterSpec = (document.getElementById('filterSpecialization') || {}).value || '';
  const filterCity = (document.getElementById('filterCity') || {}).value || '';

  let filtered = artisans.filter(a => {
    const matchSearch = !searchVal ||
      a.name.toLowerCase().includes(searchVal.toLowerCase()) ||
      a.specialization.toLowerCase().includes(searchVal.toLowerCase()) ||
      a.city.toLowerCase().includes(searchVal.toLowerCase());
    const matchSpec = !filterSpec || a.specialization === filterSpec;
    const matchCity = !filterCity || a.city.toLowerCase().includes(filterCity.toLowerCase());
    return matchSearch && matchSpec && matchCity;
  });

  const tbody = document.getElementById('artisansTableBody');
  if (!tbody) return;

  if (filtered.length === 0) {
    tbody.innerHTML = '<tr><td colspan="8" class="no-data">No artisans found</td></tr>';
    return;
  }

  tbody.innerHTML = filtered.map(a => {
    const totalClicks = clicks.filter(c => c.artisan_id === a.id).length;
    const igClicks = clicks.filter(c => c.artisan_id === a.id && c.click_type === 'instagram').length;
    const waClicks = clicks.filter(c => c.artisan_id === a.id && c.click_type === 'whatsapp').length;
    const photoHtml = a.photo
      ? `<img src="${a.photo}" alt="${a.name}" style="width:40px;height:40px;border-radius:50%;object-fit:cover;border:2px solid #c19a6b;">`
      : `<div style="width:40px;height:40px;border-radius:50%;background:#333;display:flex;align-items:center;justify-content:center;color:#c19a6b;font-size:16px;"><i class="fas fa-user"></i></div>`;
    const statusBadge = a.status === 'active'
      ? '<span style="background:#4CAF50;color:#fff;padding:3px 10px;border-radius:12px;font-size:11px;font-weight:600;">Active</span>'
      : '<span style="background:#666;color:#fff;padding:3px 10px;border-radius:12px;font-size:11px;font-weight:600;">Inactive</span>';
    const featuredBadge = a.featured
      ? '<span style="background:#c19a6b;color:#000;padding:2px 8px;border-radius:10px;font-size:10px;font-weight:700;margin-left:4px;">★ Featured</span>'
      : '';

    return `<tr>
      <td style="text-align:center;">${photoHtml}</td>
      <td>
        <strong style="color:#fff;">${a.name}</strong>${featuredBadge}<br>
        <span style="color:#888;font-size:12px;">${a.city}${a.state ? ', ' + a.state : ''}</span>
      </td>
      <td style="color:#c19a6b;font-size:13px;">${a.specialization}</td>
      <td style="color:#aaa;font-size:12px;max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${a.whatTheySell}">${a.whatTheySell || '—'}</td>
      <td style="text-align:center;">
        <span style="color:#e1306c;font-weight:600;" title="Instagram clicks"><i class="fab fa-instagram"></i> ${igClicks}</span>
        &nbsp;
        <span style="color:#25d366;font-weight:600;" title="WhatsApp clicks"><i class="fab fa-whatsapp"></i> ${waClicks}</span>
        <br><small style="color:#888;">${totalClicks} total</small>
      </td>
      <td style="text-align:center;">${statusBadge}</td>
      <td style="font-size:12px;color:#888;">${formatArtisanDate(a.createdAt)}</td>
      <td>
        <button onclick="showEditArtisan('${a.id}')" class="btn-icon" title="Edit" style="background:#2196F3;color:#fff;border:none;padding:6px 10px;border-radius:4px;cursor:pointer;margin-right:4px;font-size:12px;"><i class="fas fa-edit"></i></button>
        <button onclick="toggleArtisanStatus('${a.id}')" class="btn-icon" title="Toggle Status" style="background:#FF9800;color:#fff;border:none;padding:6px 10px;border-radius:4px;cursor:pointer;margin-right:4px;font-size:12px;"><i class="fas fa-toggle-on"></i></button>
        <button onclick="toggleArtisanFeatured('${a.id}')" class="btn-icon" title="Toggle Featured" style="background:#c19a6b;color:#000;border:none;padding:6px 10px;border-radius:4px;cursor:pointer;margin-right:4px;font-size:12px;"><i class="fas fa-star"></i></button>
        <button onclick="deleteArtisan('${a.id}')" class="btn-icon" title="Delete" style="background:#f44336;color:#fff;border:none;padding:6px 10px;border-radius:4px;cursor:pointer;font-size:12px;"><i class="fas fa-trash"></i></button>
      </td>
    </tr>`;
  }).join('');

  populateSpecializationFilter(artisans);
}

function formatArtisanDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function populateSpecializationFilter(artisans) {
  const sel = document.getElementById('filterSpecialization');
  if (!sel) return;
  const current = sel.value;
  const specs = [...new Set(artisans.map(a => a.specialization).filter(Boolean))].sort();
  sel.innerHTML = '<option value="">All Specializations</option>' +
    specs.map(s => `<option value="${s}" ${s === current ? 'selected' : ''}>${s}</option>`).join('');
}

// ── Add / Edit Modal ──────────────────────────────────────────────────────────

function showAddArtisan() {
  openArtisanModal(null);
}

function showEditArtisan(id) {
  const artisan = getArtisans().find(a => a.id === id);
  if (artisan) openArtisanModal(artisan);
}

function openArtisanModal(artisan) {
  const isEdit = !!artisan;
  const a = artisan || {};

  const modalBody = document.getElementById('modalBody');
  if (!modalBody) return;

  modalBody.innerHTML = `
    <h3 style="color:#c19a6b;margin-bottom:20px;border-bottom:1px solid #333;padding-bottom:10px;">
      <i class="fas fa-hands"></i> ${isEdit ? 'Edit Artisan' : 'Add New Artisan'}
    </h3>

    <form id="artisanForm" onsubmit="saveArtisan(event)" style="display:grid;grid-template-columns:1fr 1fr;gap:20px;">

      <!-- LEFT COLUMN -->
      <div>
        <h4 style="color:#c19a6b;margin-bottom:12px;font-size:13px;text-transform:uppercase;letter-spacing:1px;">
          <i class="fas fa-user-circle"></i> Basic Info
        </h4>

        <div class="form-group" style="margin-bottom:14px;">
          <label style="color:#aaa;font-size:13px;margin-bottom:5px;display:block;">Artisan Name *</label>
          <input type="text" id="artisanName" value="${a.name || ''}" required
            style="width:100%;padding:10px;background:#0a0a0a;border:1px solid #333;color:#fff;border-radius:6px;font-size:14px;box-sizing:border-box;" placeholder="e.g. Ramesh Woodworks">
        </div>

        <div class="form-group" style="margin-bottom:14px;">
          <label style="color:#aaa;font-size:13px;margin-bottom:5px;display:block;">Profile Photo (URL or Base64)</label>
          <input type="text" id="artisanPhotoUrl" value="${a.photo || ''}"
            style="width:100%;padding:10px;background:#0a0a0a;border:1px solid #333;color:#fff;border-radius:6px;font-size:14px;box-sizing:border-box;" placeholder="https://... or leave blank">
          <div style="margin-top:6px;">
            <label style="color:#aaa;font-size:12px;cursor:pointer;">
              <i class="fas fa-upload"></i> Or upload image:
              <input type="file" id="artisanPhotoFile" accept="image/*" onchange="previewArtisanPhoto(this)"
                style="margin-left:8px;font-size:12px;color:#888;">
            </label>
          </div>
          <div id="artisanPhotoPreview" style="margin-top:8px;">
            ${a.photo ? `<img src="${a.photo}" style="width:60px;height:60px;border-radius:50%;object-fit:cover;border:2px solid #c19a6b;">` : ''}
          </div>
        </div>

        <div class="form-group" style="margin-bottom:14px;">
          <label style="color:#aaa;font-size:13px;margin-bottom:5px;display:block;">Bio / Story *</label>
          <textarea id="artisanBio" rows="4" required
            style="width:100%;padding:10px;background:#0a0a0a;border:1px solid #333;color:#fff;border-radius:6px;font-size:14px;resize:vertical;box-sizing:border-box;" placeholder="Tell the artisan's story...">${a.bio || ''}</textarea>
        </div>

        <h4 style="color:#c19a6b;margin-bottom:12px;margin-top:18px;font-size:13px;text-transform:uppercase;letter-spacing:1px;">
          <i class="fas fa-map-marker-alt"></i> Business Info
        </h4>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px;">
          <div class="form-group">
            <label style="color:#aaa;font-size:13px;margin-bottom:5px;display:block;">City *</label>
            <input type="text" id="artisanCity" value="${a.city || ''}" required
              style="width:100%;padding:10px;background:#0a0a0a;border:1px solid #333;color:#fff;border-radius:6px;font-size:14px;box-sizing:border-box;" placeholder="e.g. Jaipur">
          </div>
          <div class="form-group">
            <label style="color:#aaa;font-size:13px;margin-bottom:5px;display:block;">State</label>
            <input type="text" id="artisanState" value="${a.state || ''}"
              style="width:100%;padding:10px;background:#0a0a0a;border:1px solid #333;color:#fff;border-radius:6px;font-size:14px;box-sizing:border-box;" placeholder="e.g. Rajasthan">
          </div>
        </div>

        <div class="form-group" style="margin-bottom:14px;">
          <label style="color:#aaa;font-size:13px;margin-bottom:5px;display:block;">Specialization *</label>
          <input type="text" id="artisanSpecialization" value="${a.specialization || ''}" required list="specSuggestions"
            style="width:100%;padding:10px;background:#0a0a0a;border:1px solid #333;color:#fff;border-radius:6px;font-size:14px;box-sizing:border-box;" placeholder="e.g. Wooden Decor">
          <datalist id="specSuggestions">
            <option value="Wooden Decor">
            <option value="Wall Art">
            <option value="Metal Crafts">
            <option value="Textile & Weaving">
            <option value="Pottery & Ceramics">
            <option value="Bamboo Crafts">
            <option value="Jewelry & Accessories">
            <option value="Leather Work">
            <option value="Painting & Canvas Art">
            <option value="Stone Carving">
          </datalist>
        </div>
      </div>

      <!-- RIGHT COLUMN -->
      <div>
        <h4 style="color:#c19a6b;margin-bottom:12px;font-size:13px;text-transform:uppercase;letter-spacing:1px;">
          <i class="fas fa-store"></i> What They Sell
        </h4>

        <div class="form-group" style="margin-bottom:14px;">
          <label style="color:#aaa;font-size:13px;margin-bottom:5px;display:block;">Products / Services Description *</label>
          <textarea id="artisanWhatTheySell" rows="6" required
            style="width:100%;padding:10px;background:#0a0a0a;border:1px solid #333;color:#fff;border-radius:6px;font-size:14px;resize:vertical;box-sizing:border-box;"
            placeholder="Handmade wooden wall frames, mandir, custom furniture, carved panels, photo frames, book shelves...">${a.whatTheySell || ''}</textarea>
          <p style="color:#666;font-size:11px;margin-top:4px;"><i class="fas fa-info-circle"></i> Describe all products & services. No pricing needed — customers will contact directly.</p>
        </div>

        <h4 style="color:#c19a6b;margin-bottom:12px;margin-top:18px;font-size:13px;text-transform:uppercase;letter-spacing:1px;">
          <i class="fas fa-share-alt"></i> Contact Details
        </h4>

        <div class="form-group" style="margin-bottom:14px;">
          <label style="color:#e1306c;font-size:13px;margin-bottom:5px;display:block;"><i class="fab fa-instagram"></i> Instagram Profile URL</label>
          <input type="url" id="artisanInstagram" value="${a.instagram || ''}"
            style="width:100%;padding:10px;background:#0a0a0a;border:1px solid #333;color:#fff;border-radius:6px;font-size:14px;box-sizing:border-box;" placeholder="https://instagram.com/username">
        </div>

        <div class="form-group" style="margin-bottom:14px;">
          <label style="color:#25d366;font-size:13px;margin-bottom:5px;display:block;"><i class="fab fa-whatsapp"></i> WhatsApp Number</label>
          <input type="tel" id="artisanWhatsapp" value="${a.whatsapp || ''}"
            style="width:100%;padding:10px;background:#0a0a0a;border:1px solid #333;color:#fff;border-radius:6px;font-size:14px;box-sizing:border-box;" placeholder="919876543210 (with country code, no +)">
          <p style="color:#666;font-size:11px;margin-top:4px;">Include country code, e.g. 919876543210 for India</p>
        </div>

        <h4 style="color:#c19a6b;margin-bottom:12px;margin-top:18px;font-size:13px;text-transform:uppercase;letter-spacing:1px;">
          <i class="fas fa-toggle-on"></i> Status
        </h4>

        <div style="display:flex;gap:12px;margin-bottom:20px;">
          <label style="cursor:pointer;display:flex;align-items:center;gap:8px;color:#aaa;font-size:14px;">
            <input type="radio" name="artisanStatus" value="active" ${(!a.status || a.status === 'active') ? 'checked' : ''} style="accent-color:#4CAF50;">
            <span style="color:#4CAF50;font-weight:600;">Active</span>
          </label>
          <label style="cursor:pointer;display:flex;align-items:center;gap:8px;color:#aaa;font-size:14px;">
            <input type="radio" name="artisanStatus" value="inactive" ${a.status === 'inactive' ? 'checked' : ''} style="accent-color:#666;">
            <span style="color:#888;font-weight:600;">Inactive</span>
          </label>
        </div>

        <label style="cursor:pointer;display:flex;align-items:center;gap:10px;color:#aaa;font-size:14px;margin-bottom:20px;">
          <input type="checkbox" id="artisanFeatured" ${a.featured ? 'checked' : ''} style="accent-color:#c19a6b;width:16px;height:16px;">
          <span style="color:#c19a6b;font-weight:600;"><i class="fas fa-star"></i> Mark as Featured Artisan</span>
        </label>

        <input type="hidden" id="artisanEditId" value="${a.id || ''}">

        <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:10px;">
          <button type="button" onclick="closeModal()" style="padding:12px 24px;background:#333;color:#fff;border:none;border-radius:6px;cursor:pointer;font-size:14px;font-weight:600;">
            Cancel
          </button>
          <button type="submit" style="padding:12px 28px;background:#c19a6b;color:#000;border:none;border-radius:6px;cursor:pointer;font-size:14px;font-weight:700;">
            <i class="fas fa-save"></i> ${isEdit ? 'Update Artisan' : 'Save Artisan'}
          </button>
        </div>
      </div>

    </form>
  `;

  document.getElementById('modal').style.display = 'block';
}

function previewArtisanPhoto(input) {
  const file = input.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(e) {
    document.getElementById('artisanPhotoUrl').value = e.target.result;
    document.getElementById('artisanPhotoPreview').innerHTML =
      `<img src="${e.target.result}" style="width:60px;height:60px;border-radius:50%;object-fit:cover;border:2px solid #c19a6b;">`;
  };
  reader.readAsDataURL(file);
}

// ── Save (Create / Update) ────────────────────────────────────────────────────

function saveArtisan(event) {
  event.preventDefault();

  const id = document.getElementById('artisanEditId').value;
  const isEdit = !!id;

  const name = document.getElementById('artisanName').value.trim();
  const photo = document.getElementById('artisanPhotoUrl').value.trim();
  const bio = document.getElementById('artisanBio').value.trim();
  const city = document.getElementById('artisanCity').value.trim();
  const state = document.getElementById('artisanState').value.trim();
  const specialization = document.getElementById('artisanSpecialization').value.trim();
  const whatTheySell = document.getElementById('artisanWhatTheySell').value.trim();
  const instagram = document.getElementById('artisanInstagram').value.trim();
  const whatsapp = document.getElementById('artisanWhatsapp').value.trim();
  const status = document.querySelector('input[name="artisanStatus"]:checked')?.value || 'active';
  const featured = document.getElementById('artisanFeatured').checked;

  const artisans = getArtisans();

  if (isEdit) {
    const idx = artisans.findIndex(a => a.id === id);
    if (idx !== -1) {
      artisans[idx] = { ...artisans[idx], name, photo, bio, city, state, specialization, whatTheySell, instagram, whatsapp, status, featured, updatedAt: new Date().toISOString() };
    }
  } else {
    artisans.push({
      id: generateArtisanId(),
      name, photo, bio, city, state, specialization, whatTheySell, instagram, whatsapp, status, featured,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
  }

  saveArtisans(artisans);
  closeModal();
  loadArtisans();
  showArtisanSuccess(isEdit ? 'Artisan updated successfully!' : 'Artisan added successfully!');
}

// ── Delete ────────────────────────────────────────────────────────────────────

function deleteArtisan(id) {
  if (!confirm('Delete this artisan? All click data for this artisan will also be removed.')) return;
  const artisans = getArtisans().filter(a => a.id !== id);
  saveArtisans(artisans);
  // Remove associated click records
  const clicks = getArtisanClicks().filter(c => c.artisan_id !== id);
  saveArtisanClicks(clicks);
  loadArtisans();
  showArtisanSuccess('Artisan deleted.');
}

// ── Status / Featured Toggles ─────────────────────────────────────────────────

function toggleArtisanStatus(id) {
  const artisans = getArtisans();
  const idx = artisans.findIndex(a => a.id === id);
  if (idx === -1) return;
  artisans[idx].status = artisans[idx].status === 'active' ? 'inactive' : 'active';
  artisans[idx].updatedAt = new Date().toISOString();
  saveArtisans(artisans);
  loadArtisans();
}

function toggleArtisanFeatured(id) {
  const artisans = getArtisans();
  const idx = artisans.findIndex(a => a.id === id);
  if (idx === -1) return;
  artisans[idx].featured = !artisans[idx].featured;
  artisans[idx].updatedAt = new Date().toISOString();
  saveArtisans(artisans);
  loadArtisans();
}

// ── Toast ─────────────────────────────────────────────────────────────────────

function showArtisanSuccess(msg) {
  let toast = document.getElementById('artisanToast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'artisanToast';
    toast.style.cssText = 'position:fixed;bottom:30px;right:30px;background:#4CAF50;color:#fff;padding:14px 22px;border-radius:8px;font-size:14px;font-weight:600;z-index:9999;box-shadow:0 4px 16px rgba(0,0,0,0.4);transition:opacity 0.4s;';
    document.body.appendChild(toast);
  }
  toast.textContent = '✓ ' + msg;
  toast.style.opacity = '1';
  setTimeout(() => { toast.style.opacity = '0'; }, 2800);
}

console.log('✓ artisans.js loaded');
