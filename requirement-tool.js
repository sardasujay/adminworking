/* ===================================================
   InteriorIQ – Requirement Collection Tool
   requirement-tool.js
=================================================== */

// ──────────────────────────────────────────────────
// DATA DEFINITIONS
// ──────────────────────────────────────────────────

const ROOMS = [
  { id: 'kitchen',         label: 'Kitchen',         icon: '🍳' },
  { id: 'master_bedroom',  label: 'Master Bedroom',   icon: '🛏️' },
  { id: 'kids_bedroom',    label: 'Kids Bedroom',     icon: '🧸' },
  { id: 'guest_bedroom',   label: 'Guest Bedroom',    icon: '🛌' },
  { id: 'living_room',     label: 'Living Room',      icon: '🛋️' },
  { id: 'extra_room',      label: 'Extra Room',       icon: '📦' },
  { id: 'pooja_room',      label: 'Pooja Room',       icon: '🪔' },
  { id: 'dining_room',     label: 'Dining Room',      icon: '🍽️' },
  { id: 'utility_area',    label: 'Utility Area',     icon: '🧺' },
  { id: 'entrance',        label: 'Entrance',         icon: '🚪' },
  { id: 'balcony',         label: 'Balcony',          icon: '🌿' },
];

const ADDONS = [
  { id: 'cnc_panels',       label: 'CNC Panels',       icon: '🔲' },
  { id: 'wall_panels',      label: 'Wall Panels',       icon: '🪵' },
  { id: 'glass_shutters',   label: 'Glass Shutters',    icon: '🪟' },
  { id: 'false_ceiling',    label: 'False Ceiling',     icon: '🏗️' },
  { id: 'electrical',       label: 'Electrical',        icon: '⚡' },
  { id: 'painting',         label: 'Painting',          icon: '🎨' },
  { id: 'lighting',         label: 'Lighting',          icon: '💡' },
  { id: 'protection_sheet', label: 'Protection Sheet',  icon: '🛡️' },
  { id: 'debris_removal',   label: 'Debris Removal',    icon: '🧹' },
];

// Room config schema
function getRoomConfig(roomId) {
  const bedroom = {
    sections: [
      {
        title: 'Wardrobe Type',
        type: 'radio',
        key: 'wardrobe_type',
        icon: '🚪',
        options: ['Swing Wardrobe', 'Sliding Wardrobe', 'None'],
      },
      {
        title: 'Wardrobe Features',
        type: 'checkbox',
        key: 'wardrobe_features',
        icon: '📦',
        options: ['Loft Storage', 'Drawer Unit', 'Open Shelves'],
      },
      {
        title: 'Bed',
        type: 'toggle',
        key: 'bed',
        icon: '🛏️',
        items: [
          { id: 'bed_with_storage', label: 'Bed with Storage' },
          { id: 'bed_without_storage', label: 'Bed without Storage' },
        ],
      },
      {
        title: 'Furniture & Fittings',
        type: 'checkbox',
        key: 'furniture',
        icon: '🪑',
        options: ['Side Tables', 'Dressing Table', 'Study Table', 'TV Unit', 'Wall Design'],
      },
    ],
  };

  const configs = {
    kitchen: {
      sections: [
        {
          title: 'Kitchen Cabinets',
          type: 'checkbox',
          key: 'cabinets',
          icon: '🗄️',
          options: ['Lower Cabinets', 'Upper Cabinets', 'Loft Storage', 'Tall Unit', 'Open Shelves'],
        },
        {
          title: 'Countertop & Finish',
          type: 'checkbox',
          key: 'finish',
          icon: '🪨',
          options: ['Granite', 'Tiles'],
        },
        {
          title: 'Accessories',
          type: 'checkbox',
          key: 'accessories',
          icon: '🔧',
          options: [
            'Tandem Drawer', 'Wicker Basket', 'Bottle Pullout', 'Pantry Unit',
            'Detergent Cargo', 'Cutlery Tray', 'Plate Tray', 'Glass Tray',
            'D Tray', 'Magic Corner',
          ],
        },
      ],
    },
    master_bedroom:  bedroom,
    kids_bedroom:    bedroom,
    guest_bedroom:   bedroom,
    living_room: {
      sections: [
        {
          title: 'Living Room Elements',
          type: 'checkbox',
          key: 'elements',
          icon: '🛋️',
          options: ['TV Unit', 'Wall Paneling', 'Display Shelves', 'Bar Cabinet', 'Console Table', 'Crockery Unit'],
        },
        {
          title: 'Seating',
          type: 'checkbox',
          key: 'seating',
          icon: '🪑',
          options: ['Sofa', 'Accent Chair', 'Ottoman', 'Recliner'],
        },
      ],
    },
    extra_room: {
      sections: [
        {
          title: 'Usage',
          type: 'checkbox',
          key: 'usage',
          icon: '📋',
          options: ['Home Office', 'Storage Room', 'AV Room', 'Play Area', 'Gym'],
        },
        {
          title: 'Furniture',
          type: 'checkbox',
          key: 'furniture',
          icon: '🪑',
          options: ['Workstation', 'Wardrobe', 'Shelving', 'Day Bed'],
        },
      ],
    },
    pooja_room: {
      sections: [
        {
          title: 'Pooja Unit',
          type: 'checkbox',
          key: 'elements',
          icon: '🪔',
          options: ['Mandir Unit', 'Marble Platform', 'Overhead Canopy', 'Stainless Steel Mesh', 'LED Backlight', 'Storage Below'],
        },
      ],
    },
    dining_room: {
      sections: [
        {
          title: 'Dining Area',
          type: 'checkbox',
          key: 'elements',
          icon: '🍽️',
          options: ['Dining Table', 'Crockery Unit', 'Bar Cabinet', 'Wall Shelves', 'Pendant Lighting'],
        },
      ],
    },
    utility_area: {
      sections: [
        {
          title: 'Utility Fittings',
          type: 'checkbox',
          key: 'elements',
          icon: '🧺',
          options: ['Washing Machine Platform', 'Storage Shelves', 'Broom Holder', 'Overhead Cabinets', 'Sink Unit'],
        },
      ],
    },
    entrance: {
      sections: [
        {
          title: 'Entrance Elements',
          type: 'checkbox',
          key: 'elements',
          icon: '🚪',
          options: ['Shoe Rack', 'Console Table', 'Mirror', 'Coat Hanger', 'Wall Art', 'Overhead Cabinet'],
        },
      ],
    },
    balcony: {
      sections: [
        {
          title: 'Balcony Elements',
          type: 'checkbox',
          key: 'elements',
          icon: '🌿',
          options: ['Deck Flooring', 'Planter Boxes', 'Outdoor Seating', 'Pergola / Shade', 'Railing Upgrade', 'Lighting'],
        },
      ],
    },
  };

  return configs[roomId] || {
    sections: [
      {
        title: 'General Requirements',
        type: 'checkbox',
        key: 'general',
        icon: '📋',
        options: ['Storage', 'Display Shelf', 'Lighting', 'Flooring', 'Wall Design'],
      },
    ],
  };
}

// ──────────────────────────────────────────────────
// STATE
// ──────────────────────────────────────────────────
const state = {
  currentStep: 1,
  selectedProperty: null,
  customProperty: '',
  selectedRooms: [],   // array of room ids
  roomData: {},        // { roomId: { sectionKey: [values] | value } }
  selectedAddons: [],
  customAddons: [],
};

// ──────────────────────────────────────────────────
// HELPERS
// ──────────────────────────────────────────────────
function $(id) { return document.getElementById(id); }

function goToStep(n) {
  document.querySelectorAll('.step-section').forEach(s => s.classList.remove('active'));
  $('step' + n).classList.add('active');

  document.querySelectorAll('.step').forEach(s => {
    const sn = parseInt(s.dataset.step);
    s.classList.remove('active','completed');
    if (sn === n) s.classList.add('active');
    else if (sn < n) s.classList.add('completed');
  });
  document.querySelectorAll('.step-line').forEach((line, i) => {
    line.classList.toggle('done', i < n - 1);
  });

  state.currentStep = n;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ──────────────────────────────────────────────────
// STEP 1 – Property
// ──────────────────────────────────────────────────
document.querySelectorAll('.property-tile').forEach(tile => {
  tile.addEventListener('click', () => {
    document.querySelectorAll('.property-tile').forEach(t => t.classList.remove('selected'));
    tile.classList.add('selected');
    state.selectedProperty = tile.dataset.value;

    if (state.selectedProperty === 'Custom') {
      $('customPropertyBox').classList.remove('hidden');
    } else {
      $('customPropertyBox').classList.add('hidden');
      $('step1Next').disabled = false;
    }
  });
});

$('confirmCustomProperty').addEventListener('click', () => {
  const val = $('customPropertyInput').value.trim();
  if (val) {
    state.customProperty = val;
    $('step1Next').disabled = false;
  }
});

$('customPropertyInput').addEventListener('input', () => {
  $('step1Next').disabled = $('customPropertyInput').value.trim() === '';
});

$('step1Next').addEventListener('click', () => {
  buildRoomGrid();
  goToStep(2);
});

// ──────────────────────────────────────────────────
// STEP 2 – Rooms
// ──────────────────────────────────────────────────
function buildRoomGrid() {
  const grid = $('roomGrid');
  grid.innerHTML = '';
  ROOMS.forEach(room => {
    const tile = document.createElement('div');
    tile.className = 'tile room-tile' + (state.selectedRooms.includes(room.id) ? ' selected' : '');
    tile.dataset.id = room.id;
    tile.innerHTML = `<div class="tile-icon">${room.icon}</div><div class="tile-label">${room.label}</div>`;
    tile.addEventListener('click', () => toggleRoom(room.id, tile));
    grid.appendChild(tile);
  });
  updateStep2Next();
}

function toggleRoom(id, tile) {
  if (state.selectedRooms.includes(id)) {
    state.selectedRooms = state.selectedRooms.filter(r => r !== id);
    tile.classList.remove('selected');
  } else {
    state.selectedRooms.push(id);
    tile.classList.add('selected');
  }
  updateStep2Next();
}

function updateStep2Next() {
  $('step2Next').disabled = state.selectedRooms.length === 0;
}

$('addCustomRoom').addEventListener('click', () => {
  const val = $('customRoomInput').value.trim();
  if (!val) return;
  const id = 'custom_' + val.toLowerCase().replace(/\s+/g, '_');
  if (!ROOMS.find(r => r.id === id) && !state.selectedRooms.includes(id)) {
    ROOMS.push({ id, label: val, icon: '🏠' });
    state.selectedRooms.push(id);
    buildRoomGrid();
    $('customRoomInput').value = '';
  }
});

$('customRoomInput').addEventListener('keydown', e => {
  if (e.key === 'Enter') $('addCustomRoom').click();
});

$('step2Next').addEventListener('click', () => {
  buildRoomTabs();
  goToStep(3);
});

$('step2Back').addEventListener('click', () => goToStep(1));

// ──────────────────────────────────────────────────
// STEP 3 – Room Configuration
// ──────────────────────────────────────────────────
function buildRoomTabs() {
  const tabsEl = $('roomTabs');
  const panelsEl = $('roomConfigPanels');
  tabsEl.innerHTML = '';
  panelsEl.innerHTML = '';

  state.selectedRooms.forEach((roomId, idx) => {
    const roomMeta = ROOMS.find(r => r.id === roomId) || { label: roomId, icon: '🏠' };
    if (!state.roomData[roomId]) state.roomData[roomId] = {};

    // Tab button
    const tab = document.createElement('button');
    tab.className = 'room-tab' + (idx === 0 ? ' active' : '');
    tab.dataset.roomId = roomId;
    tab.innerHTML = `${roomMeta.icon} ${roomMeta.label}`;
    tab.addEventListener('click', () => activateRoomTab(roomId));
    tabsEl.appendChild(tab);

    // Panel
    const panel = document.createElement('div');
    panel.className = 'room-panel' + (idx === 0 ? ' active' : '');
    panel.id = 'panel_' + roomId;
    panel.appendChild(buildRoomPanel(roomId, roomMeta));
    panelsEl.appendChild(panel);
  });
}

function activateRoomTab(roomId) {
  document.querySelectorAll('.room-tab').forEach(t => t.classList.toggle('active', t.dataset.roomId === roomId));
  document.querySelectorAll('.room-panel').forEach(p => p.classList.toggle('active', p.id === 'panel_' + roomId));
}

function buildRoomPanel(roomId, roomMeta) {
  const cfg = getRoomConfig(roomId);
  const wrapper = document.createElement('div');

  cfg.sections.forEach(section => {
    const card = document.createElement('div');
    card.className = 'config-card';
    card.innerHTML = `
      <div class="config-card-header">
        <span class="config-card-icon">${section.icon}</span>
        <span class="config-card-title">${section.title}</span>
      </div>`;

    if (section.type === 'checkbox') {
      card.appendChild(buildCheckboxSection(roomId, section));
    } else if (section.type === 'toggle') {
      card.appendChild(buildToggleSection(roomId, section));
    } else if (section.type === 'radio') {
      card.appendChild(buildRadioSection(roomId, section));
    }

    wrapper.appendChild(card);
  });

  return wrapper;
}

function ensureArray(roomId, key) {
  if (!Array.isArray(state.roomData[roomId][key])) state.roomData[roomId][key] = [];
}

function buildCheckboxSection(roomId, section) {
  const wrap = document.createElement('div');
  ensureArray(roomId, section.key);

  const grid = document.createElement('div');
  grid.className = 'checkbox-grid';

  section.options.forEach(opt => {
    const item = document.createElement('label');
    item.className = 'checkbox-item' + (state.roomData[roomId][section.key].includes(opt) ? ' checked' : '');
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = state.roomData[roomId][section.key].includes(opt);
    cb.addEventListener('change', () => {
      const arr = state.roomData[roomId][section.key];
      if (cb.checked) { arr.push(opt); item.classList.add('checked'); }
      else { state.roomData[roomId][section.key] = arr.filter(v => v !== opt); item.classList.remove('checked'); }
    });
    const lbl = document.createElement('span');
    lbl.className = 'checkbox-label';
    lbl.textContent = opt;
    item.appendChild(cb);
    item.appendChild(lbl);
    grid.appendChild(item);
  });

  wrap.appendChild(grid);

  // Custom add
  wrap.appendChild(buildCustomItemAdder(roomId, section.key, grid, 'checkbox'));
  return wrap;
}

function buildToggleSection(roomId, section) {
  const wrap = document.createElement('div');
  if (!state.roomData[roomId][section.key]) state.roomData[roomId][section.key] = {};

  const toggleGrid = document.createElement('div');
  toggleGrid.className = 'toggle-grid';

  section.items.forEach(item => {
    const ti = document.createElement('label');
    ti.className = 'toggle-item' + (state.roomData[roomId][section.key][item.id] ? ' active' : '');

    const lbl = document.createElement('span');
    lbl.className = 'toggle-label';
    lbl.textContent = item.label;

    const sw = document.createElement('label');
    sw.className = 'toggle-switch';

    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = !!state.roomData[roomId][section.key][item.id];
    input.addEventListener('change', () => {
      state.roomData[roomId][section.key][item.id] = input.checked;
      ti.classList.toggle('active', input.checked);
    });

    const slider = document.createElement('span');
    slider.className = 'toggle-slider';

    sw.appendChild(input);
    sw.appendChild(slider);
    ti.appendChild(lbl);
    ti.appendChild(sw);
    toggleGrid.appendChild(ti);
  });

  wrap.appendChild(toggleGrid);
  return wrap;
}

function buildRadioSection(roomId, section) {
  const wrap = document.createElement('div');
  if (!state.roomData[roomId][section.key]) state.roomData[roomId][section.key] = null;

  const rg = document.createElement('div');
  rg.className = 'radio-group';

  section.options.forEach(opt => {
    const btn = document.createElement('label');
    btn.className = 'radio-option' + (state.roomData[roomId][section.key] === opt ? ' selected' : '');

    const inp = document.createElement('input');
    inp.type = 'radio';
    inp.name = roomId + '_' + section.key;
    inp.value = opt;
    inp.checked = state.roomData[roomId][section.key] === opt;
    inp.addEventListener('change', () => {
      state.roomData[roomId][section.key] = opt;
      rg.querySelectorAll('.radio-option').forEach(r => r.classList.remove('selected'));
      btn.classList.add('selected');
    });

    btn.appendChild(inp);
    btn.appendChild(document.createTextNode(opt));
    rg.appendChild(btn);
  });

  wrap.appendChild(rg);
  return wrap;
}

function buildCustomItemAdder(roomId, key, grid, type) {
  const row = document.createElement('div');
  row.className = 'custom-item-add';

  const inp = document.createElement('input');
  inp.type = 'text';
  inp.className = 'custom-input';
  inp.placeholder = 'Add custom item...';

  const btn = document.createElement('button');
  btn.className = 'btn-add';
  btn.textContent = '+ Add';

  btn.addEventListener('click', () => {
    const val = inp.value.trim();
    if (!val) return;
    // add to section options and state
    ensureArray(roomId, key);
    if (!state.roomData[roomId][key].includes(val)) {
      state.roomData[roomId][key].push(val);
      const item = document.createElement('label');
      item.className = 'checkbox-item checked';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = true;
      cb.addEventListener('change', () => {
        const arr = state.roomData[roomId][key];
        if (cb.checked) { arr.push(val); item.classList.add('checked'); }
        else { state.roomData[roomId][key] = arr.filter(v => v !== val); item.classList.remove('checked'); }
      });
      const lbl = document.createElement('span');
      lbl.className = 'checkbox-label';
      lbl.textContent = val;
      item.appendChild(cb);
      item.appendChild(lbl);
      grid.appendChild(item);
      inp.value = '';
    }
  });

  inp.addEventListener('keydown', e => { if (e.key === 'Enter') btn.click(); });
  row.appendChild(inp);
  row.appendChild(btn);
  return row;
}

$('step3Back').addEventListener('click', () => goToStep(2));
$('step3Next').addEventListener('click', () => {
  buildAddons();
  goToStep(4);
});

// ──────────────────────────────────────────────────
// STEP 4 – Add-ons
// ──────────────────────────────────────────────────
function buildAddons() {
  const grid = $('addonsGrid');
  grid.innerHTML = '';
  [...ADDONS, ...state.customAddons.map(a => ({ id: 'c_' + a, label: a, icon: '➕' }))].forEach(addon => {
    const card = document.createElement('div');
    card.className = 'addon-card' + (state.selectedAddons.includes(addon.id) ? ' selected' : '');
    card.innerHTML = `<span class="addon-icon">${addon.icon}</span><span class="addon-name">${addon.label}</span>`;
    card.addEventListener('click', () => {
      if (state.selectedAddons.includes(addon.id)) {
        state.selectedAddons = state.selectedAddons.filter(a => a !== addon.id);
        card.classList.remove('selected');
      } else {
        state.selectedAddons.push(addon.id);
        card.classList.add('selected');
      }
    });
    grid.appendChild(card);
  });
}

$('addCustomAddon').addEventListener('click', () => {
  const val = $('customAddonInput').value.trim();
  if (val && !state.customAddons.includes(val)) {
    state.customAddons.push(val);
    state.selectedAddons.push('c_' + val);
    $('customAddonInput').value = '';
    buildAddons();
  }
});

$('customAddonInput').addEventListener('keydown', e => { if (e.key === 'Enter') $('addCustomAddon').click(); });
$('step4Back').addEventListener('click', () => goToStep(3));
$('step4Next').addEventListener('click', () => {
  buildSummary();
  goToStep(5);
});

// ──────────────────────────────────────────────────
// STEP 5 – Summary
// ──────────────────────────────────────────────────
function buildSummary() {
  const el = $('summaryContent');
  el.innerHTML = '';

  // Property
  const propDisplay = state.selectedProperty === 'Custom'
    ? state.customProperty || 'Custom'
    : state.selectedProperty;

  const propRow = document.createElement('div');
  propRow.className = 'summary-property';
  propRow.innerHTML = `
    <span style="font-size:1.6rem">🏠</span>
    <div>
      <div style="font-size:0.75rem;color:var(--text-muted);text-transform:uppercase;letter-spacing:.05em;font-weight:700;margin-bottom:4px">Property Type</div>
      <span class="prop-badge">${propDisplay}</span>
    </div>`;
  el.appendChild(propRow);

  // Rooms
  if (state.selectedRooms.length > 0) {
    const rmTitle = document.createElement('div');
    rmTitle.className = 'summary-section-title';
    rmTitle.textContent = 'Rooms Configured';
    el.appendChild(rmTitle);

    state.selectedRooms.forEach(roomId => {
      const meta = ROOMS.find(r => r.id === roomId) || { label: roomId, icon: '🏠' };
      const data = state.roomData[roomId] || {};

      const block = document.createElement('div');
      block.className = 'summary-room-block';

      const title = document.createElement('div');
      title.className = 'summary-room-title';
      title.innerHTML = `<span>${meta.icon}</span> ${meta.label}`;
      block.appendChild(title);

      const tags = document.createElement('div');
      tags.className = 'summary-tags';

      let hasItems = false;
      Object.entries(data).forEach(([key, val]) => {
        if (Array.isArray(val) && val.length > 0) {
          val.forEach(v => {
            const t = document.createElement('span');
            t.className = 'summary-tag';
            t.textContent = v;
            tags.appendChild(t);
          });
          hasItems = true;
        } else if (val && typeof val === 'string') {
          const t = document.createElement('span');
          t.className = 'summary-tag';
          t.textContent = val;
          tags.appendChild(t);
          hasItems = true;
        } else if (val && typeof val === 'object') {
          Object.entries(val).forEach(([k, v]) => {
            if (v) {
              const t = document.createElement('span');
              t.className = 'summary-tag';
              t.textContent = k.replace(/_/g, ' ');
              tags.appendChild(t);
              hasItems = true;
            }
          });
        }
      });

      if (!hasItems) {
        tags.innerHTML = '<span style="color:var(--text-muted);font-size:0.82rem">No items selected</span>';
      }

      block.appendChild(tags);
      el.appendChild(block);
    });
  }

  // Add-ons
  const selectedAddonLabels = [];
  state.selectedAddons.forEach(id => {
    const a = ADDONS.find(x => x.id === id);
    if (a) { selectedAddonLabels.push(a.label); return; }
    // custom
    const cLabel = state.customAddons.find(ca => 'c_' + ca === id);
    if (cLabel) selectedAddonLabels.push(cLabel);
  });

  if (selectedAddonLabels.length > 0) {
    const adTitle = document.createElement('div');
    adTitle.className = 'summary-section-title';
    adTitle.textContent = 'Add-ons Selected';
    el.appendChild(adTitle);

    const adTags = document.createElement('div');
    adTags.className = 'summary-tags';
    adTags.style.marginTop = '8px';
    selectedAddonLabels.forEach(label => {
      const t = document.createElement('span');
      t.className = 'summary-tag addon';
      t.textContent = label;
      adTags.appendChild(t);
    });
    el.appendChild(adTags);
  }
}

$('step5Back').addEventListener('click', () => goToStep(4));

$('submitBtn').addEventListener('click', () => {
  $('summaryContent').classList.add('hidden');
  $('step5Back').classList.add('hidden');
  $('submitBtn').classList.add('hidden');
  $('successBanner').classList.remove('hidden');
  console.log('Submitted Requirements:', JSON.stringify(state, null, 2));
});

// ──────────────────────────────────────────────────
// RESET
// ──────────────────────────────────────────────────
function resetApp() {
  state.currentStep = 1;
  state.selectedProperty = null;
  state.customProperty = '';
  state.selectedRooms = [];
  state.roomData = {};
  state.selectedAddons = [];
  state.customAddons = [];

  document.querySelectorAll('.property-tile').forEach(t => t.classList.remove('selected'));
  $('customPropertyBox').classList.add('hidden');
  $('customPropertyInput').value = '';
  $('step1Next').disabled = true;
  $('summaryContent').classList.remove('hidden');
  $('step5Back').classList.remove('hidden');
  $('submitBtn').classList.remove('hidden');
  $('successBanner').classList.add('hidden');

  goToStep(1);
}
