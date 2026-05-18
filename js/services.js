// ============================================
// SERVICES MANAGEMENT MODULE
// ============================================
// Purpose: Admin management of public homepage services section
// Features:
//   - Rename services, reorder them
//   - Add custom service categories
//   - Service tile clicks open WhatsApp enquiry
// Storage key: interiorcrew_services
// ============================================

var SERVICES_STORAGE_KEY = 'interiorcrew_services';

var DEFAULT_SERVICES = [
  { id: 'complete-home', name: 'Complete Home Interiors', icon: 'fas fa-home', order: 1 },
  { id: 'modular-kitchen', name: 'Modular Kitchen Interiors', icon: 'fas fa-utensils', order: 2 },
  { id: 'luxury-wardrobes', name: 'Luxury Wardrobes', icon: 'fas fa-tshirt', order: 3 },
  { id: 'living-room', name: 'Living Room Interiors', icon: 'fas fa-couch', order: 4 },
  { id: 'bedroom', name: 'Bedroom Interiors', icon: 'fas fa-bed', order: 5 },
  { id: 'false-ceiling', name: 'False Ceiling & Lighting', icon: 'fas fa-lightbulb', order: 6 },
  { id: 'pooja-unit', name: 'Pooja Unit', icon: 'fas fa-place-of-worship', order: 7 },
  { id: 'crockery-cabinets', name: 'Crockery Cabinets', icon: 'fas fa-th-large', order: 8 },
  { id: 'foyer-area', name: 'Foyer Area', icon: 'fas fa-door-open', order: 9 }
];

// ── Storage helpers ────────────────────────────────────────────────────────────

function getServicesData() {
  try {
    var stored = JSON.parse(localStorage.getItem(SERVICES_STORAGE_KEY));
    if (Array.isArray(stored) && stored.length > 0) {
      // Add any brand-new default services not yet in stored data
      DEFAULT_SERVICES.forEach(function (def) {
        if (!stored.find(function (s) { return s.id === def.id; })) {
          stored.push(Object.assign({}, def));
        }
      });
      localStorage.setItem(SERVICES_STORAGE_KEY, JSON.stringify(stored));
      return stored;
    }
  } catch (e) {}
  // First time: seed defaults
  localStorage.setItem(SERVICES_STORAGE_KEY, JSON.stringify(DEFAULT_SERVICES));
  return DEFAULT_SERVICES.map(function (s) { return Object.assign({}, s); });
}

function saveServicesData(list) {
  localStorage.setItem(SERVICES_STORAGE_KEY, JSON.stringify(list));
}

// ── Admin table render ─────────────────────────────────────────────────────────

function loadServices() {
  var services = getServicesData().sort(function (a, b) {
    return (a.order || 99) - (b.order || 99);
  });

  var tbody = document.getElementById('servicesTableBody');
  if (!tbody) return;

  if (services.length === 0) {
    tbody.innerHTML = '<tr><td colspan="4" class="no-data">No services found.</td></tr>';
    return;
  }

  var defaultIds = DEFAULT_SERVICES.map(function (d) { return d.id; });

  tbody.innerHTML = services.map(function (s, idx) {
    var isCustom = defaultIds.indexOf(s.id) === -1;

    var posOptions = services.map(function (_, pos) {
      return '<option value="' + (pos + 1) + '"' + (idx === pos ? ' selected' : '') + '>' + (pos + 1) + '</option>';
    }).join('');

    return '<tr>' +
      '<td style="text-align:center;color:#c19a6b;font-weight:700;font-size:15px;">' + (s.order || idx + 1) + '</td>' +
      '<td><strong style="color:#fff;">' + s.name + '</strong>' +
        (isCustom ? ' <span style="background:#FF9800;color:#000;font-size:10px;padding:2px 6px;border-radius:4px;font-weight:700;margin-left:6px;">CUSTOM</span>' : '') +
      '</td>' +
      '<td style="text-align:center;">' +
        '<select onchange="moveServiceToPosition(\'' + s.id + '\', this.value)" title="Move to position" ' +
          'style="background:#0a0a0a;border:1px solid #7B1FA2;color:#fff;padding:6px 8px;border-radius:4px;cursor:pointer;font-size:13px;font-weight:600;">' +
          posOptions +
        '</select>' +
      '</td>' +
      '<td style="white-space:nowrap;">' +
        '<button onclick="openServiceEditor(\'' + s.id + '\')" style="background:#2196F3;color:#fff;border:none;padding:6px 10px;border-radius:4px;cursor:pointer;margin-right:5px;font-size:12px;font-weight:600;">' +
          '<i class="fas fa-edit"></i> Edit' +
        '</button>' +
        (isCustom ? '<button onclick="deleteAdminService(\'' + s.id + '\')" style="background:#f44336;color:#fff;border:none;padding:6px 10px;border-radius:4px;cursor:pointer;font-size:12px;">' +
          '<i class="fas fa-trash"></i></button>' : '') +
      '</td>' +
    '</tr>';
  }).join('');
}

// ── Reorder ────────────────────────────────────────────────────────────────────

function moveServiceUp(id) {
  var services = getServicesData().sort(function (a, b) { return (a.order || 99) - (b.order || 99); });
  var idx = services.findIndex(function (s) { return s.id === id; });
  if (idx <= 0) return;
  var tmp = services[idx].order;
  services[idx].order   = services[idx - 1].order;
  services[idx - 1].order = tmp;
  saveServicesData(services);
  loadServices();
}

function moveServiceDown(id) {
  var services = getServicesData().sort(function (a, b) { return (a.order || 99) - (b.order || 99); });
  var idx = services.findIndex(function (s) { return s.id === id; });
  if (idx < 0 || idx >= services.length - 1) return;
  var tmp = services[idx].order;
  services[idx].order   = services[idx + 1].order;
  services[idx + 1].order = tmp;
  saveServicesData(services);
  loadServices();
}

function moveServiceToPosition(id, newPos) {
  var pos      = parseInt(newPos, 10) - 1;
  var services = getServicesData().sort(function (a, b) { return (a.order || 99) - (b.order || 99); });
  var fromIdx  = services.findIndex(function (s) { return s.id === id; });
  if (fromIdx === -1) return;
  var toIdx = Math.max(0, Math.min(pos, services.length - 1));
  if (fromIdx === toIdx) return;
  var item = services.splice(fromIdx, 1)[0];
  services.splice(toIdx, 0, item);
  services.forEach(function (s, i) { s.order = i + 1; });
  saveServicesData(services);
  loadServices();
}

// ── Delete custom service ──────────────────────────────────────────────────────

function deleteAdminService(id) {
  if (!confirm('Delete this custom service? This cannot be undone.')) return;
  var services = getServicesData().filter(function (s) { return s.id !== id; });
  saveServicesData(services);
  loadServices();
}

// ── Add custom service ─────────────────────────────────────────────────────────

function showAddCustomService() {
  var modalBody = document.getElementById('modalBody');
  if (!modalBody) return;
  modalBody.innerHTML =
    '<h3 style="color:#c19a6b;margin-bottom:20px;border-bottom:1px solid #333;padding-bottom:10px;">' +
      '<i class="fas fa-plus"></i> Add Custom Service' +
    '</h3>' +
    '<div style="margin-bottom:20px;">' +
      '<label style="color:#aaa;font-size:13px;margin-bottom:6px;display:block;">Service Name *</label>' +
      '<input type="text" id="newSvcName" style="width:100%;padding:10px;background:#0a0a0a;border:1px solid #333;color:#fff;border-radius:6px;font-size:14px;box-sizing:border-box;" placeholder="e.g. Study Room Interiors">' +
    '</div>' +
    '<div style="display:flex;gap:10px;justify-content:flex-end;border-top:1px solid #222;padding-top:16px;">' +
      '<button type="button" onclick="closeModal()" style="padding:12px 24px;background:#333;color:#fff;border:none;border-radius:6px;cursor:pointer;font-size:14px;font-weight:600;">Cancel</button>' +
      '<button type="button" onclick="addCustomServiceSave()" style="padding:12px 28px;background:#c19a6b;color:#000;border:none;border-radius:6px;cursor:pointer;font-size:14px;font-weight:700;">' +
        '<i class="fas fa-plus"></i> Add Service' +
      '</button>' +
    '</div>';
  document.getElementById('modal').style.display = 'block';
}

function addCustomServiceSave() {
  var name = document.getElementById('newSvcName').value.trim();
  if (!name) { alert('Please enter a service name.'); return; }
  var services = getServicesData();
  var maxOrder = services.reduce(function (m, s) { return Math.max(m, s.order || 0); }, 0);
  services.push({ id: 'custom-' + Date.now(), name: name, icon: 'fas fa-star', order: maxOrder + 1 });
  saveServicesData(services);
  closeModal();
  loadServices();
}

// ── Edit modal ─────────────────────────────────────────────────────────────────

function openServiceEditor(id) {
  var services = getServicesData();
  var service  = services.find(function (s) { return s.id === id; }) || {};

  var modalBody = document.getElementById('modalBody');
  if (!modalBody) return;

  modalBody.innerHTML =
    '<h3 style="color:#c19a6b;margin-bottom:20px;border-bottom:1px solid #333;padding-bottom:10px;">' +
      '<i class="fas fa-cog"></i> Edit Service' +
    '</h3>' +

    '<!-- Name -->' +
    '<div style="margin-bottom:24px;">' +
      '<label style="color:#aaa;font-size:13px;margin-bottom:6px;display:block;"><i class="fas fa-tag"></i> Service Name</label>' +
      '<input type="text" id="svcEditName" value="' + (service.name || '') + '" ' +
        'style="width:100%;padding:10px;background:#0a0a0a;border:1px solid #333;color:#fff;border-radius:6px;font-size:14px;box-sizing:border-box;" ' +
        'placeholder="e.g. Modular Kitchen Interiors">' +
    '</div>' +

    '<p style="color:#555;font-size:12px;margin-bottom:16px;"><i class="fas fa-info-circle"></i> When visitors click this service tile, they will be redirected to WhatsApp to request a free quote.</p>' +

    '<input type="hidden" id="svcEditId" value="' + (service.id || '') + '">' +

    '<div style="display:flex;gap:10px;justify-content:flex-end;border-top:1px solid #222;padding-top:16px;">' +
      '<button type="button" onclick="closeModal()" style="padding:12px 24px;background:#333;color:#fff;border:none;border-radius:6px;cursor:pointer;font-size:14px;font-weight:600;">Cancel</button>' +
      '<button type="button" onclick="saveServiceEdit()" style="padding:12px 28px;background:#c19a6b;color:#000;border:none;border-radius:6px;cursor:pointer;font-size:14px;font-weight:700;">' +
        '<i class="fas fa-save"></i> Save Changes' +
      '</button>' +
    '</div>';

  document.getElementById('modal').style.display = 'block';
}

function saveServiceEdit() {
  var id   = document.getElementById('svcEditId').value;
  var name = document.getElementById('svcEditName').value.trim();
  if (!name) { alert('Please enter a service name.'); return; }

  var services = getServicesData();
  var idx = services.findIndex(function (s) { return s.id === id; });
  if (idx !== -1) {
    services[idx].name = name;
    saveServicesData(services);
    closeModal();
    loadServices();
    alert('✓ Service updated! Refresh the public homepage to see changes.');
  }
}

console.log('✓ services.js loaded');
