// ============================================
// ESTIMATES MODULE  
// ============================================
// Purpose: Complete estimation calculator with product management
// Features: 
//   - Tile-based material selection GUI
//   - Product calculator (plywood + laminate + hardware)
//   - Manual rate/qty mode for Granite/Tiles
//   - Multi-product estimates with revision tracking
//   - In-place product editing from view modal
//   - Excel export with multi-sheet workbooks
//   - Customer decision modal (Append vs New Revision)
// Dependencies: constants.js, state.js, storage.js, auth.js
// ============================================

// ============ ESTIMATES ============

function loadEstimates() {
  const user = getCurrentUser();
  let estimates = getFromStorage(STORAGE_KEYS.estimates);
  const customers = getFromStorage(STORAGE_KEYS.customers);
  const tbody = document.getElementById('estimatesTableBody');

  // Determine permission state for manager — expired = read-only view
  const permExpired = (user && user.role === 'manager')
    ? (typeof checkManagerEstimatePermission === 'function' ? !checkManagerEstimatePermission() : false)
    : false;

  // New Estimate button — hide when expired or customer
  const btnNew = document.getElementById('btnNewEstimate');
  if (btnNew) {
    btnNew.style.display = (user && user.role === 'customer') || permExpired ? 'none' : 'inline-block';
  }

  // Read-only banner — show only when permission expired, remove if valid
  const _existBanner = document.getElementById('_estPermExpiredBanner');
  if (permExpired) {
    if (!_existBanner) {
      const banner = document.createElement('div');
      banner.id = '_estPermExpiredBanner';
      banner.style.cssText = 'background:#1e0a0a;border:1px solid #f44336;border-radius:8px;padding:12px 18px;margin-bottom:16px;display:flex;align-items:center;gap:12px;';
      banner.innerHTML =
        '<i class="fas fa-lock" style="color:#f44336;font-size:22px;flex-shrink:0;"></i>' +
        '<div>' +
          '<strong style="color:#f44336;font-size:13px;">Read-Only Mode — Estimate Permission Expired</strong><br>' +
          '<span style="color:#888;font-size:12px;">You can view estimates and export your data, but cannot create, edit, or download estimates. Contact admin to renew.</span>' +
        '</div>';
      const pageActions = document.querySelector('#estimatesPage .page-actions');
      if (pageActions) pageActions.insertAdjacentElement('afterend', banner);
    }
  } else if (_existBanner) {
    _existBanner.remove();
  }

  // Filter estimates based on user role
  if (user && user.role === 'customer') {
    const customerId = user.customerId || null;
    if (customerId) {
      estimates = estimates.filter(e => e.customerId === customerId);
    } else {
      // Fallback for old customer accounts
      estimates = estimates.filter(e => e.customerEmail === user.email);
    }
  } else if (user && user.role === 'manager') {
    // Manager sees estimates for customers assigned to them
    const managerCustomerIds = customers
      .filter(c => c.managerId == user.managerId)
      .map(c => c.id);
    
    estimates = estimates.filter(e => managerCustomerIds.includes(e.customerId));
  }
  
  const ACTIVE_STATUSES = ['Draft', 'Pending', 'Follow Up', 'FollowUp', 'InProgress'];
  const CLOSED_STATUSES = ['Approved', 'Completed', 'NA', 'Rejected'];

  const closedEstimates = estimates.filter(e => CLOSED_STATUSES.includes(e.status));
  const activeEstimates = estimates.filter(e => !CLOSED_STATUSES.includes(e.status));

  if (activeEstimates.length === 0 && closedEstimates.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="no-data">No estimates found</td></tr>';
    const _cs = document.getElementById('closedEstimatesSection');
    if (_cs) _cs.style.display = 'none';
    return;
  }

  const buildRow = (est, idx) => {
    // Set default status if not present
    const status = est.status || 'Draft';
    const statusColors = {
      'Draft': 'draft',
      'Pending': 'pending',
      'Follow Up': 'followup',
      'Approved': 'approved',
      'Rejected': 'rejected',
      'NA': 'na',
      // Old statuses for backward compatibility
      'InProgress': 'inprogress',
      'FollowUp': 'followup',
      'Completed': 'completed'
    };
    
    // Get customer details by ID
    let customerName = 'Unknown';
    if (est.customerId) {
      const customer = customers.find(c => c.id === est.customerId);
      if (customer) customerName = customer.name;
    } else if (est.customerName) {
      customerName = est.customerName; // Fallback for old estimates
    }
    
    // Check if customer role
    const isCustomer = user && user.role === 'customer';
    const isAdmin = user && user.role === 'admin';
    const isManager = user && user.role === 'manager';
    const CLOSED_STATUSES = ['Approved', 'Completed', 'NA', 'Rejected'];
    const isClosed = CLOSED_STATUSES.includes(est.status);
    
    // Build customer display with revision number
    const revisionBadge = `<span style="background:#2196F3; color:#fff; padding:2px 6px; border-radius:4px; font-size:11px; margin-left:5px;">Rev ${Number(est.revisionNumber) || 1}</span>`;
    
    const estTotal    = parseFloat(est.total || 0);
    const appVal      = est.approvedValue !== undefined ? parseFloat(est.approvedValue) : null;
    const totalDisplay = appVal !== null
      ? `<span style="color:#4CAF50;font-weight:700;">₹${appVal.toLocaleString('en-IN')}</span><br><small style="color:#666;font-size:10px;">Est: ₹${estTotal.toLocaleString('en-IN')}</small>`
      : `₹${estTotal.toLocaleString('en-IN')}`;

    // canEditEst: manager can edit only if permission is valid and estimate is not closed
    const canEditEst = isAdmin || (isManager && !isClosed && !permExpired);
    // canDownload: manager can download only if permission is valid
    const canDownload = isAdmin || (isManager && !permExpired);

    return `
    <tr>
      <td>${est.customerId || est.id || idx + 1}</td>
      <td>${customerName}${revisionBadge}</td>
      <td>${est.date}</td>
      <td>${totalDisplay}</td>
      <td><span class="status-badge status-${statusColors[status]}">${status}</span></td>
      <td style="white-space:nowrap;">
        <button class="action-btn" onclick="viewEstimate(${idx})" title="View">
          <i class="fas fa-eye"></i>
        </button>
        ${canEditEst ? `
        <button class="action-btn" onclick="editEstimate(${idx})" style="margin-left:5px;" title="Revise Quote">
          <i class="fas fa-edit"></i>
        </button>
        ` : ''}
        ${canEditEst && !['Approved', 'Completed'].includes(status) ? `
        <button class="action-btn" onclick="approveEstimate(${idx},'${_estimatePaymentKey(est)}')" style="margin-left:5px;background:#4CAF50;" title="Approve Quote" aria-label="Approve Quote"><i class="fas fa-check"></i></button>
        ` : ''}
        ${isAdmin && status === 'Approved' ? `
        <button class="action-btn" onclick="editApprovedValue(${idx})" style="margin-left:5px;background:#FF9800;" title="Edit Approved Value">
          <i class="fas fa-rupee-sign"></i>
        </button>
        ` : ''}
        ${(isAdmin || isManager) && status === 'Approved' ? `
        <button class="action-btn" onclick="viewPaymentTrackerOnly(${idx})" style="margin-left:5px;background:#4CAF50;" title="Payments & Receipts">
          <i class="fas fa-money-bill-wave"></i>
        </button>
        ` : ''}
        ${isAdmin ? `
        <button class="action-btn" onclick="copyEstimateToCustomer(${idx})" style="margin-left:5px;background:#9C27B0;" title="Copy to another customer">
          <i class="fas fa-copy"></i>
        </button>
        ` : ''}
        ${isAdmin ? `
        <button class="action-btn" onclick="deleteEstimate(${idx})" style="margin-left:5px;" title="Delete">
          <i class="fas fa-trash"></i>
        </button>
        ` : ''}
        ${canDownload ? `
        <button class="action-btn" onclick="downloadEstimateExcel(${idx})" style="margin-left:5px; background:#4CAF50;" title="Download">
          <i class="fas fa-download"></i>
        </button>
        ` : ''}
      </td>
    </tr>
  `;
  };

  // Active estimates (Draft / Pending / Follow Up)
  tbody.innerHTML = activeEstimates.length > 0
    ? activeEstimates.map((est, i) => buildRow(est, estimates.indexOf(est))).join('')
    : '<tr><td colspan="6" class="no-data">No active estimates</td></tr>';

  // Closed estimates grouped in fixed order: Approved → NA → Rejected
  const closedSection = document.getElementById('closedEstimatesSection');
  const closedTbody = document.getElementById('closedEstimatesTableBody');
  if (closedSection && closedTbody) {
    if (closedEstimates.length > 0) {
      closedSection.style.display = 'block';
      const groups = [
        { label: 'Approved', statuses: ['Approved', 'Completed'], color: '#4CAF50' },
        { label: 'NA',       statuses: ['NA'],                    color: '#9E9E9E' },
        { label: 'Rejected', statuses: ['Rejected'],              color: '#f44336' }
      ];
      const filter = window._closedEstFilter || 'All';
      const sortKey = window._closedEstSort || 'date_desc';
      const sortSel = document.getElementById('closedEstSort');
      if (sortSel) sortSel.value = sortKey;

      const tabs = document.getElementById('closedEstFilterTabs');
      if (tabs) {
        const tabBtn = (label, count, color) => {
          const active = filter === label;
          return `<button onclick="setClosedEstimatesFilter('${label}')" style="padding:6px 12px; border-radius:16px; cursor:pointer; font-size:12px; font-weight:600; border:1px solid ${color}; background:${active ? color : 'transparent'}; color:${active ? '#000' : color};">${label} (${count})</button>`;
        };
        tabs.innerHTML = tabBtn('All', closedEstimates.length, '#c19a6b') +
          groups.map(g => tabBtn(g.label, closedEstimates.filter(e => g.statuses.includes(e.status)).length, g.color)).join('');
      }

      const custName = est => (customers.find(c => c.id === est.customerId)?.name || est.customerName || '').toLowerCase();
      const amount = est => est.approvedValue !== undefined ? parseFloat(est.approvedValue) || 0 : parseFloat(est.total) || 0;
      const dateVal = est => {
        const m = String(est.date || '').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/); // en-IN d/m/yyyy
        const t = m ? new Date(+m[3], +m[2] - 1, +m[1]).getTime() : Date.parse(est.date);
        return isNaN(t) ? (Date.parse(est.lastModified) || est.id || 0) : t;
      };
      const comparators = {
        date_desc:   (a, b) => dateVal(b) - dateVal(a),
        date_asc:    (a, b) => dateVal(a) - dateVal(b),
        amount_desc: (a, b) => amount(b) - amount(a),
        amount_asc:  (a, b) => amount(a) - amount(b),
        name_asc:    (a, b) => custName(a).localeCompare(custName(b)),
        name_desc:   (a, b) => custName(b).localeCompare(custName(a))
      };
      const cmp = comparators[sortKey] || comparators.date_desc;

      const html = groups
        .filter(g => filter === 'All' || filter === g.label)
        .map(g => {
          const rows = closedEstimates.filter(e => g.statuses.includes(e.status)).sort(cmp);
          if (rows.length === 0) return '';
          return `<tr><td colspan="6" style="background:#111; color:${g.color}; font-weight:700; font-size:13px; padding:8px 12px; border-left:4px solid ${g.color};">${g.label} (${rows.length})</td></tr>` +
            rows.map(est => buildRow(est, estimates.indexOf(est))).join('');
        }).join('');
      closedTbody.innerHTML = html || '<tr><td colspan="6" class="no-data">No closed estimates</td></tr>';
    } else {
      closedSection.style.display = 'none';
    }
  }
}

function setClosedEstimatesFilter(label) {
  window._closedEstFilter = label;
  loadEstimates();
}

function setClosedEstimatesSort(key) {
  window._closedEstSort = key;
  loadEstimates();
}

// NOTE: Constants (COMBINATION_RATES, HARDWARE_RATES) are loaded from constants.js
// NOTE: Global state variables (estimationProducts, estimationProductCounter, editingProductId, selectedCustomerForEstimate) are loaded from state.js

// ─────────────────────────────────────────────────────────────
//  MULTI-STEP ESTIMATION WIZARD  (Steps 1-7)
// ─────────────────────────────────────────────────────────────

// Wizard state – reset on every new estimate
let _wiz = {};

function _wizReset() {
  _wiz = {
    step: 1,           // current step 1-6
    customerId: null,
    isNewCustomer: false,
    newCustomerData: {},
    property: '',       // "2BHK" etc.
    rooms: [],          // selected room keys
    roomConfig: {},     // { roomKey: { items:[{productType,checked,plywood,laminate,hingeGrade,channelGrade,handles:[],accessories:[],notes}] } }
    addons: [],         // list of selected global add-on strings
    addonData: {},      // { addonName: { type:'lumpsum'|'qtyrate', amount:'', qty:'', rate:'' } }
    roomMaterials: {},  // per-room material bar state { roomKey: { plywood, laminate, hingeGrade, channelGrade } }
    globalMaterials: {  // global defaults that pre-populate room config
      plywood: 'BWR (IS 303)',
      laminate: 'Matte',
      hingeGrade: 'Standard',
      channelGrade: 'Standard'
    },
    _editSummaryIdx: null    // index of product being edited inline in Step 6
  };
}

// ── Room definitions ──────────────────────────────────────────
const WIZ_ROOMS = [
  { key:'kitchen',      label:'Kitchen',         icon:'🍳' },
  { key:'master_bed',   label:'Master Bedroom',  icon:'🛏️' },
  { key:'kids_bed',     label:'Kids Bedroom',    icon:'🧸' },
  { key:'guest_bed',    label:'Guest Bedroom',   icon:'🛌' },
  { key:'living',       label:'Living Room',     icon:'🛋️' },
  { key:'extra_room',   label:'Extra Room',      icon:'📦' },
  { key:'pooja',        label:'Pooja Room',      icon:'🪔' },
  { key:'dining',       label:'Dining Room',     icon:'🍽️' },
  { key:'utility',      label:'Utility Area',    icon:'🔧' },
  { key:'entrance',     label:'Entrance/Foyer',  icon:'🚪' },
  { key:'balcony',      label:'Balcony',         icon:'🌿' },
];

const WIZ_ROOM_ITEMS = {
  kitchen: [
    { productType:'Lower Cabinets', defaultOn:true },
    { productType:'Upper Cabinets', defaultOn:true },
    { productType:'Loft Storage',   defaultOn:false },
    { productType:'Tall Unit',      defaultOn:false },
    { productType:'Open Shelves',   defaultOn:false },
    { productType:'Granite',        defaultOn:false, manualRate:true },
    { productType:'Tiles',          defaultOn:false, manualRate:true },
    { productType:'Tandem Drawer',  defaultOn:false, accessory:true },
    { productType:'Wicker Basket',  defaultOn:false, accessory:true },
    { productType:'Bottle Pullout', defaultOn:false, accessory:true },
    { productType:'Pantry Unit',    defaultOn:false, accessory:true },
    { productType:'Detergent Cargo',defaultOn:false, accessory:true },
    { productType:'Cutlery Tray',   defaultOn:false, accessory:true },
    { productType:'Plate Tray',     defaultOn:false, accessory:true },
    { productType:'Glass Tray',     defaultOn:false, accessory:true },
    { productType:'D Tray',         defaultOn:false, accessory:true },
    { productType:'Magic Corner',   defaultOn:false, accessory:true },
  ],
  master_bed: 'bedroom',
  kids_bed:   'bedroom',
  guest_bed:  'bedroom',
  extra_room: 'bedroom',
  living: [
    { productType:'TV Unit',       defaultOn:true  },
    { productType:'Wall Panels',   defaultOn:false },
    { productType:'Wall Design',   defaultOn:false },
    { productType:'Crockery Unit', defaultOn:false },
    { productType:'Book Shelf',    defaultOn:false },
    { productType:'False Ceiling', defaultOn:false },
  ],
  pooja: [
    { productType:'Pooja Unit',     defaultOn:true  },
    { productType:'Wall Cladding',  defaultOn:false },
    { productType:'Open Shelves',   defaultOn:false },
  ],
  dining: [
    { productType:'Crockery Unit', defaultOn:true  },
    { productType:'Open Shelves',  defaultOn:false },
    { productType:'Wall Design',   defaultOn:false },
  ],
  utility: [
    { productType:'Utility Cabinets',defaultOn:true  },
    { productType:'Washing Area',    defaultOn:false },
  ],
  entrance: [
    { productType:'Shoe Rack',     defaultOn:true  },
    { productType:'Console Unit',  defaultOn:false },
    { productType:'Wall Design',   defaultOn:false },
  ],
  balcony: [
    { productType:'Storage Unit',  defaultOn:false },
    { productType:'Seating',       defaultOn:false },
  ],
};

const WIZ_BEDROOM_ITEMS = [
  { productType:'Wardrobe (Swing)',   defaultOn:true  },
  { productType:'Wardrobe (Sliding)', defaultOn:false },
  { productType:'Loft Storage',       defaultOn:false },
  { productType:'Drawer Unit',        defaultOn:false },
  { productType:'Bed with Storage',   defaultOn:false },
  { productType:'Bed without Storage',defaultOn:false },
  { productType:'Side Tables',        defaultOn:false },
  { productType:'Dressing Table',     defaultOn:false },
  { productType:'Study Table',        defaultOn:false },
  { productType:'Open Shelves',       defaultOn:false },
  { productType:'TV Unit',            defaultOn:false },
  { productType:'Wall Design',        defaultOn:false },
];

const WIZ_ADDONS = [
  'CNC Panels','Wall Panels','Glass Shutters','False Ceiling',
  'Electrical','Painting','Lighting','Protection Sheet','Debris Removal'
];

// Per-room sensible material/hardware defaults
const WIZ_ROOM_DEFAULTS = {
  kitchen:    { plywood:'BWP (IS 710)', laminate:'Gloss',    hingeGrade:'Premium',  channelGrade:'Premium' },
  master_bed: { plywood:'MR (IS 303)', laminate:'Matte',    hingeGrade:'Premium',  channelGrade:'Premium' },
  kids_bed:   { plywood:'MR (IS 303)', laminate:'Matte',    hingeGrade:'Premium',  channelGrade:'Premium' },
  guest_bed:  { plywood:'MR (IS 303)', laminate:'Matte',    hingeGrade:'Premium',  channelGrade:'Premium' },
  extra_room: { plywood:'MR (IS 303)',  laminate:'Matte',    hingeGrade:'Premium',    channelGrade:'Premium'    },
  living:     { plywood:'MR (IS 303)', laminate:'Matte',    hingeGrade:'Premium',  channelGrade:'Premium' },
  pooja:      { plywood:'MR (IS 303)', laminate:'Matte',    hingeGrade:'Premium',  channelGrade:'Premium' },
  dining:     { plywood:'MR (IS 303)', laminate:'Matte',    hingeGrade:'Premium',  channelGrade:'Premium' },
  utility:    { plywood:'MR (IS 303)', laminate:'Matte',    hingeGrade:'Premium',  channelGrade:'Premium' },
  entrance:   { plywood:'MR (IS 303)', laminate:'Matte',    hingeGrade:'Premium',  channelGrade:'Premium' },
  balcony:    { plywood:'MR (IS 303)', laminate:'Matte',    hingeGrade:'Premium',  channelGrade:'Premium' },
};

// Wizard chip labels <-> stored material keys. Unlisted values (e.g. 'Marine Grade', 'WPC', 'High Gloss') pass through unchanged.
const WIZ_PLY_TO_KEY = {'MR (IS 303)':'MR Grade','BWR (IS 303)':'BWR Grade','BWP (IS 710)':'BWP Grade','HDHMR':'HDHMR'};
const WIZ_LAM_TO_KEY = {'Matte':'Matte Finish','Gloss':'Gloss Finish','Textured':'Textured Laminate','Acrylic':'Acrylic','Veneer':'Veneer Finish'};
const WIZ_KEY_TO_PLY = {'MR Grade':'MR (IS 303)','BWR Grade':'BWR (IS 303)','BWP Grade':'BWP (IS 710)','HDHMR':'HDHMR'};
const WIZ_KEY_TO_LAM = {'Matte Finish':'Matte','Gloss Finish':'Gloss','Textured Laminate':'Textured','Acrylic':'Acrylic','Veneer Finish':'Veneer'};

/** Auto rate (₹/sq.ft) = item override, else combination + hinge + channel add-ons. Accepts wizard labels or stored keys. */
function _estAutoRate(plywood, laminate, hingeGrade, channelGrade, roomName, productType) {
  const pc = (typeof getPricingConfiguration === 'function') ? getPricingConfiguration() : null;
  const pw = WIZ_PLY_TO_KEY[plywood] || plywood;
  const lm = WIZ_LAM_TO_KEY[laminate] || laminate;
  const ov = (roomName && productType) ? pc?.itemOverrides?.[`${roomName}||${productType}`] : undefined;
  if (ov !== undefined && ov > 0) {
    return { combinationRate: ov, hardwareAddOn: 0, channelAddOn: 0, total: ov, pw, lm, isOverride: true, found: true };
  }
  let combinationRate = 0, found = false;
  if (pc?.combinationRates?.[pw]?.[lm] !== undefined) { combinationRate = pc.combinationRates[pw][lm]; found = true; }
  else if (COMBINATION_RATES?.[pw]?.[lm] !== undefined) { combinationRate = COMBINATION_RATES[pw][lm]; found = true; }
  const hw = hingeGrade || 'Standard';
  let hardwareAddOn = 0;
  if (pc?.hardwareRates?.[hw] !== undefined) hardwareAddOn = pc.hardwareRates[hw];
  else if (HARDWARE_RATES?.[hw] !== undefined) hardwareAddOn = HARDWARE_RATES[hw];
  const channelAddOn = pc?.channelRates?.[channelGrade || 'Standard'] ?? 0;
  return { combinationRate, hardwareAddOn, channelAddOn, total: combinationRate + hardwareAddOn + channelAddOn, pw, lm, isOverride: false, found };
}

// Product notes are stored as "Handles: X | user notes"; strip the prefix so it isn't duplicated on rebuild.
function _wizStripHandlesNote(notes) {
  return String(notes || '').replace(/^Handles:[^|]*(\|\s*)?/, '').trim();
}

/** Resolve the Step-4 config item (or addon) a Step-6 product was built from. */
function _wizCfgRef(p) {
  const ref = p && p._wizRef;
  if (ref) {
    const sep = ref.lastIndexOf('::');
    const key = ref.slice(0, sep), idx = ref.slice(sep + 2);
    if (key === 'addon') return { addon: idx };
    const item = _wiz.roomConfig?.[key]?.items?.[parseInt(idx, 10)];
    if (item) return { key, item };
  }
  if (p && p.roomName === 'General') return { addon: p.productType };
  // Fallback for products without a ref: match by room label + productType
  for (const key of [..._wiz.rooms, ...(_wiz.customRooms || [])]) {
    const lbl = WIZ_ROOMS.find(r => r.key === key)?.label || key;
    if (lbl !== p?.roomName) continue;
    const item = _wiz.roomConfig[key]?.items.find(ci => ci.productType === p.productType);
    if (item) return { key, item };
  }
  return null;
}

/** Strip wizard-only fields before persisting products. */
function _wizProductsForSave() {
  return estimationProducts.map(({ _wizRef, ...rest }) => rest);
}

// Room → product list mapping (used by editEstimate + editProductFromView)
const _EDIT_ROOM_PRODUCTS = {
  'Kitchen':            ['Lower Cabinets','Upper Cabinets','Loft Storage','Tall Unit','Open Shelves','Granite','Tiles'],
  'Master Bedroom':     ['Wardrobe (Swing)','Wardrobe (Sliding)','Loft Storage','Drawer Unit','Bed with Storage','Bed without Storage','Side Tables','Dressing Table','Study Table','Open Shelves','TV Unit','Wall Design'],
  'Kids Bedroom':       ['Wardrobe (Swing)','Wardrobe (Sliding)','Loft Storage','Drawer Unit','Bed with Storage','Bed without Storage','Side Tables','Study Table','Open Shelves','Wall Design'],
  'Guest Bedroom':      ['Wardrobe (Swing)','Wardrobe (Sliding)','Loft Storage','Drawer Unit','Bed with Storage','Bed without Storage','Side Tables','Dressing Table','Open Shelves'],
  'Extra Room':         ['Wardrobe (Swing)','Wardrobe (Sliding)','Loft Storage','Study Table','Open Shelves','TV Unit'],
  'Living Room':        ['TV Unit','Wall Panels','Wall Design','Crockery Unit','Book Shelf','False Ceiling','Console Unit'],
  'Pooja Room':         ['Pooja Unit','Wall Cladding','Open Shelves'],
  'Dining Room':        ['Crockery Unit','Open Shelves','Wall Design'],
  'Utility Area':       ['Utility Cabinets','Washing Area','Storage Unit'],
  'Utility/Balcony':    ['Utility Cabinets','Washing Area','Storage Unit','Seating'],
  'Entrance/Foyer':     ['Shoe Rack','Console Unit','Wall Design','Seating'],
  'Balcony':            ['Storage Unit','Seating'],
  'Study Room':         ['Study Table','Book Shelf','Open Shelves','Wall Design','Wardrobe (Swing)'],
  'Bathroom':           ['Vanity Unit','Mirror Cabinet','Tiles'],
  'False Ceiling':      ['False Ceiling'],
  'Painting':           ['Interior Painting','Exterior Painting','Wall Texture'],
  'Electricals':        ['Lights','Switches','Fans','Power Points'],
  'Bedroom-1 (Master)': ['Wardrobe (Swing)','Wardrobe (Sliding)','Loft Storage','Drawer Unit','Bed with Storage','Bed without Storage','Side Tables','Dressing Table','Study Table','Open Shelves','TV Unit','Wall Design'],
  'Bedroom-2 (Kids)':   ['Wardrobe (Swing)','Wardrobe (Sliding)','Loft Storage','Drawer Unit','Bed with Storage','Bed without Storage','Side Tables','Study Table','Open Shelves','TV Unit'],
  'Bedroom-3 (Guest)':  ['Wardrobe (Swing)','Wardrobe (Sliding)','Loft Storage','Drawer Unit','Bed with Storage','Bed without Storage','Side Tables','Dressing Table','Open Shelves'],
  'Bedroom-4':          ['Wardrobe (Swing)','Wardrobe (Sliding)','Loft Storage','Drawer Unit','Bed with Storage','Bed without Storage','Side Tables','Open Shelves'],
  'Home':               ['Wardrobes','TV Unit','Crockery Unit','Study Table','Shoe Rack'],
};
const _EDIT_ROOM_PRODUCTS_DEFAULT = ['Wardrobe','Loft','TV Unit','Crockery Unit','Wall Panels','Study Table','Shoe Rack','Bookshelf','Granite','Tiles','Debris','Protection Sheet','Inside Laminates','Wall Design'];

// ── Entry: showAddEstimate ─────────────────────────────────────
/**
 * Opens the estimation wizard modal.
 * CALLED BY: admin.html onclick="showAddEstimate()"
 */
function showAddEstimate() {
  const user = getCurrentUser();
  if (user.role === 'customer') {
    alert('Customers cannot create estimates. Please contact admin.');
    return;
  }
  if (user.role === 'manager') {
    if (typeof checkManagerEstimatePermission === 'function' && !checkManagerEstimatePermission()) {
      alert('\u26d4 Estimate access expired.\n\nYour 30-day permission has expired or was not granted.\nPlease contact the admin to renew access.');
      return;
    }
  }

  // Reset global product arrays
  estimationProducts = [];
  editingProductId = null;
  const estimates = getFromStorage(STORAGE_KEYS.estimates);
  let maxProductId = 0;
  estimates.forEach(est => {
    (est.products || []).forEach(p => { if (p.id > maxProductId) maxProductId = p.id; });
  });
  estimationProductCounter = maxProductId + 1;

  _wizReset();
  _wizRender();
}

// ── Wizard CSS injected once ──────────────────────────────────
function _wizInjectCSS() {
  if (document.getElementById('_wizCSS')) return;
  const s = document.createElement('style');
  s.id = '_wizCSS';
  s.textContent = `
    .wiz-wrap{font-family:'Poppins',sans-serif;color:#e0e0e0;max-width:860px;margin:0 auto;}
    .wiz-progress{display:flex;align-items:center;margin-bottom:24px;gap:0;}
    .wiz-step-dot{display:flex;flex-direction:column;align-items:center;flex:1;position:relative;}
    .wiz-step-dot .dot{width:34px;height:34px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:13px;border:2px solid #333;background:#1a1a1a;color:#888;transition:all .3s;}
    .wiz-step-dot.active .dot{background:#c19a6b;border-color:#c19a6b;color:#000;}
    .wiz-step-dot.done .dot{background:#4CAF50;border-color:#4CAF50;color:#fff;}
    .wiz-step-dot label{font-size:10px;margin-top:4px;color:#666;white-space:nowrap;}
    .wiz-step-dot.active label,.wiz-step-dot.done label{color:#c19a6b;}
    .wiz-step-dot:not(:last-child)::after{content:'';position:absolute;top:17px;left:60%;width:80%;height:2px;background:#333;z-index:0;}
    .wiz-step-dot.done:not(:last-child)::after{background:#4CAF50;}
    .wiz-card{background:#0d0d0d;border:1px solid #222;border-radius:12px;padding:20px;margin-bottom:14px;box-shadow:0 4px 20px rgba(0,0,0,.4);}
    .wiz-title{font-size:18px;font-weight:700;color:#c19a6b;margin:0 0 6px 0;}
    .wiz-sub{font-size:12px;color:#666;margin:0 0 18px 0;}
    .wiz-prop-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:16px;}
    .wiz-prop-tile{background:#111;border:2px solid #2a2a2a;border-radius:10px;padding:20px 10px;text-align:center;cursor:pointer;transition:all .2s;}
    .wiz-prop-tile:hover{border-color:#c19a6b;transform:translateY(-2px);}
    .wiz-prop-tile.sel{border-color:#c19a6b;background:#1a1209;}
    .wiz-prop-tile .t-icon{font-size:32px;display:block;margin-bottom:8px;}
    .wiz-prop-tile .t-label{font-size:14px;font-weight:700;color:#fff;}
    .wiz-prop-tile .t-desc{font-size:11px;color:#888;margin-top:3px;}
    .wiz-room-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:16px;}
    .wiz-room-tile{background:#111;border:2px solid #2a2a2a;border-radius:8px;padding:14px 10px;text-align:center;cursor:pointer;transition:all .2s;display:flex;align-items:center;gap:8px;}
    .wiz-room-tile:hover{border-color:#c19a6b;}
    .wiz-room-tile.sel{border-color:#c19a6b;background:#1a1209;}
    .wiz-room-tile .r-icon{font-size:20px;flex-shrink:0;}
    .wiz-room-tile .r-label{font-size:13px;font-weight:600;text-align:left;}
    .wiz-section{background:#111;border:1px solid #222;border-radius:8px;padding:14px;margin-bottom:12px;}
    .wiz-section-head{font-size:12px;font-weight:700;color:#c19a6b;text-transform:uppercase;letter-spacing:1px;margin-bottom:10px;display:flex;align-items:center;gap:6px;}
    .wiz-chip-row{display:flex;flex-wrap:wrap;gap:7px;}
    .wiz-chip{padding:6px 12px;border-radius:20px;border:1.5px solid #333;background:#1a1a1a;color:#aaa;font-size:12px;cursor:pointer;transition:all .2s;user-select:none;}
    .wiz-chip:hover{border-color:#c19a6b;}
    .wiz-chip.sel{background:#c19a6b22;border-color:#c19a6b;color:#c19a6b;font-weight:600;}
    .wiz-item-row{display:flex;align-items:center;justify-content:space-between;padding:8px 0;border-bottom:1px solid #1a1a1a;}
    .wiz-item-row:last-child{border-bottom:none;}
    .wiz-item-label{font-size:13px;font-weight:600;}
    .wiz-toggle{position:relative;display:inline-block;width:40px;height:22px;}
    .wiz-toggle input{opacity:0;width:0;height:0;}
    .wiz-toggle .slider{position:absolute;cursor:pointer;top:0;left:0;right:0;bottom:0;background:#333;border-radius:22px;transition:.3s;}
    .wiz-toggle .slider:before{content:'';position:absolute;height:16px;width:16px;left:3px;bottom:3px;background:#777;border-radius:50%;transition:.3s;}
    .wiz-toggle input:checked + .slider{background:#c19a6b;}
    .wiz-toggle input:checked + .slider:before{background:#fff;transform:translateX(18px);}
    .wiz-addon-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;}
    .wiz-addon-tile{background:#111;border:1.5px solid #2a2a2a;border-radius:8px;padding:12px;text-align:center;cursor:pointer;transition:all .2s;font-size:12px;font-weight:600;}
    .wiz-addon-tile:hover{border-color:#c19a6b;}
    .wiz-addon-tile.sel{border-color:#c19a6b;background:#1a1209;color:#c19a6b;}
    .wiz-btn-row{display:flex;gap:10px;margin-top:20px;}
    .wiz-btn{padding:12px 24px;border:none;border-radius:8px;font-size:14px;font-weight:700;cursor:pointer;transition:all .2s;}
    .wiz-btn-primary{background:#c19a6b;color:#000;flex:1;}
    .wiz-btn-primary:hover{background:#d4aa7a;}
    .wiz-btn-ghost{background:#222;color:#aaa;}
    .wiz-btn-ghost:hover{background:#333;color:#fff;}
    .wiz-summary-product{background:#111;border:1px solid #222;border-radius:8px;padding:12px;margin-bottom:8px;display:flex;justify-content:space-between;align-items:start;}
    .wiz-input{width:100%;padding:10px;background:#1a1a1a;border:1px solid #333;color:#fff;border-radius:6px;font-size:13px;box-sizing:border-box;}
    .wiz-input:focus{outline:none;border-color:#c19a6b;}
    .wiz-label{font-size:12px;color:#888;margin-bottom:4px;display:block;}
    .wiz-dim-row{display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;margin-top:10px;}
    .wiz-custom-input{margin-top:8px;display:flex;gap:8px;}
    .wiz-custom-input input{flex:1;padding:8px;background:#1a1a1a;border:1px solid #444;color:#fff;border-radius:6px;font-size:12px;}
    .wiz-custom-input button{padding:8px 14px;background:#c19a6b;color:#000;border:none;border-radius:6px;font-size:12px;font-weight:700;cursor:pointer;}
    .wiz-notes-area{width:100%;padding:10px;background:#1a1a1a;border:1px solid #333;color:#fff;border-radius:6px;font-size:13px;min-height:60px;resize:vertical;box-sizing:border-box;font-family:inherit;}
    .wiz-tag{display:inline-block;padding:2px 8px;border-radius:4px;font-size:10px;font-weight:700;background:#c19a6b22;color:#c19a6b;margin-left:6px;}

    /* ── MOBILE RESPONSIVE ── */
    @media (max-width: 600px) {
      .wiz-wrap{max-width:100%;padding:0 2px;}
      .wiz-card{padding:14px 12px;border-radius:8px;}
      .wiz-title{font-size:15px;}
      .wiz-step-dot label{font-size:8px;}
      .wiz-step-dot .dot{width:26px;height:26px;font-size:11px;}
      .wiz-step-dot:not(:last-child)::after{top:13px;}
      .wiz-progress{margin-bottom:16px;}

      /* grids → 2 column on mobile */
      .wiz-prop-grid{grid-template-columns:repeat(2,1fr);gap:8px;}
      .wiz-room-grid{grid-template-columns:repeat(2,1fr);gap:8px;}
      .wiz-addon-grid{grid-template-columns:repeat(2,1fr);gap:6px;}

      /* dimension row → stack vertically */
      .wiz-dim-row{grid-template-columns:1fr 1fr;gap:8px;}

      /* items configure section */
      .wiz-section{padding:10px;}
      .wiz-chip{padding:5px 10px;font-size:11px;}
      .wiz-item-row{flex-wrap:wrap;gap:6px;}

      /* summary product card */
      .wiz-summary-product{flex-direction:column;gap:8px;align-items:stretch;}

      /* buttons */
      .wiz-btn-row{flex-direction:column;gap:8px;}
      .wiz-btn{width:100%;padding:14px;font-size:15px;}
      .wiz-btn-ghost{order:2;}
      .wiz-btn-primary{order:1;}

      /* room tile text */
      .wiz-room-tile .r-label{font-size:12px;}
      .wiz-room-tile{padding:10px 8px;}

      /* prop tile */
      .wiz-prop-tile{padding:14px 6px;}
      .wiz-prop-tile .t-icon{font-size:24px;}
      .wiz-prop-tile .t-label{font-size:12px;}

      /* addon tile */
      .wiz-addon-tile{padding:10px 6px;font-size:11px;}

      /* input */
      .wiz-input{font-size:14px;padding:12px 10px;}
      .wiz-label{font-size:11px;}

      /* cost display */
      #wiz_cost_row{flex-wrap:wrap;gap:4px;font-size:11px;}
    }
    @media (min-width:601px) and (max-width:900px) {
      .wiz-prop-grid{grid-template-columns:repeat(2,1fr);}
      .wiz-room-grid{grid-template-columns:repeat(2,1fr);}
      .wiz-addon-grid{grid-template-columns:repeat(3,1fr);}
    }
  `;
  document.head.appendChild(s);
}

// ── Wizard step progress bar HTML ─────────────────────────────
function _wizProgressHTML() {
  const steps = [
    {n:1,label:'Customer'},
    {n:2,label:'Property'},
    {n:3,label:'Rooms'},
    {n:4,label:'Configure'},
    {n:5,label:'Add-ons'},
    {n:6,label:'Summary'},
  ];
  return `<div class="wiz-progress">${steps.map(s => {
    let cls = s.n === _wiz.step ? 'active' : (s.n < _wiz.step ? 'done' : '');
    return `<div class="wiz-step-dot ${cls}"><div class="dot">${s.n < _wiz.step ? '✓' : s.n}</div><label>${s.label}</label></div>`;
  }).join('')}</div>`;
}

// ── Master render dispatcher ──────────────────────────────────
function _wizRender() {
  _wizInjectCSS();
  const modal = document.getElementById('modal');
  const body  = document.getElementById('modalBody');
  if (!modal || !body) return;
  modal.style.display = 'block';
  // Mark unsaved changes once user has moved past customer selection step
  window._modalUnsavedChanges = (_wiz.step > 1);

  const steps = {1:_wizStep1, 2:_wizStep2, 3:_wizStep3, 4:_wizStep4, 5:_wizStep5, 6:_wizStep6};
  // Save scroll positions before innerHTML wipe
  const _s4scroll = document.getElementById('wiz-step4-scroll')?.scrollTop || 0;
  const _s5scroll = document.getElementById('wiz-step5-scroll')?.scrollTop || 0;
  body.innerHTML = `<div class="wiz-wrap">${_wizProgressHTML()}${steps[_wiz.step]()}</div>`;
  // Restore scroll positions after re-render
  if (_s4scroll > 0) { const el = document.getElementById('wiz-step4-scroll'); if (el) el.scrollTop = _s4scroll; }
  if (_s5scroll > 0) { const el = document.getElementById('wiz-step5-scroll'); if (el) el.scrollTop = _s5scroll; }
  // After Step 4 renders, populate live cost displays for all checked items in the current room
  if (_wiz.step === 4) requestAnimationFrame(_wizRefreshCostDisplays);
}

// ── Step 1: Customer Selection helpers ───────────────────────────

/** Builds <option>/<optgroup> HTML for the customer select.
 *  Called on initial render and on every search / filter change. */
function _wizBuildCustOptHtml(search, showClosed) {
  const q   = (search || '').toLowerCase().trim();
  const hit = c =>
    !q ||
    (c.name        || '').toLowerCase().includes(q) ||
    (String(c.phone || '')).includes(q) ||
    (c.projectName || '').toLowerCase().includes(q);

  const fu  = (_wiz._custFollowUp || []).filter(hit);
  const act = (_wiz._custActive   || []).filter(hit);
  const cls = showClosed ? (_wiz._custClosed || []).filter(hit) : [];

  const opt    = c => '<option value="' + c.id + '">' + c.name + ' (' + (c.phone || c.email || '\u2014') + ')</option>';
  const clsOpt = c => '<option value="' + c.id + '">' + c.name + ' (' + (c.phone || c.email || '\u2014') + ') \u00b7 ' + (c.projectStatus || 'Closed') + '</option>';

  let html = '<option value="">-- Select Customer --</option>';
  if (fu.length)  html += '<optgroup label="\u2b50 Follow-Up (' + fu.length + ')">'  + fu.map(opt).join('')   + '</optgroup>';
  if (act.length) html += '<optgroup label="Active ('           + act.length + ')">' + act.map(opt).join('')  + '</optgroup>';
  if (cls.length) html += '<optgroup label="Closed ('           + cls.length + ')">' + cls.map(clsOpt).join('') + '</optgroup>';
  if (!fu.length && !act.length && !cls.length && q)
    html += '<option value="" disabled>No customers match "' + q + '"</option>';
  html += '<option value="new">+ Add New Customer</option>';
  return html;
}

/** Live-search / filter handler — called on input and checkbox change */
function _wizBuildCustOptions() {
  const sel        = document.getElementById('wiz_custSel');
  const search     = (document.getElementById('wiz_custSearch') || {}).value  || '';
  const showClosed = (document.getElementById('wiz_showClosed') || {}).checked || false;
  if (!sel) return;
  const prev = sel.value;
  sel.innerHTML = _wizBuildCustOptHtml(search, showClosed);
  if (prev) sel.value = prev;
  // Auto-select when the search narrows down to exactly one customer
  const custOpts = [...sel.options].filter(o => o.value && o.value !== 'new');
  if (!sel.value && search.trim().length >= 3 && custOpts.length === 1) {
    sel.value = custOpts[0].value;
    _wizCustSelChange();
  }
  _wizRenderCustSuggest(search);
}

function _wizCustMatches(search) {
  const q = (search || '').toLowerCase().trim();
  if (q.length < 3) return [];
  const digits = q.replace(/\D/g, '');
  const all = [
    ...(_wiz._custFollowUp || []).map(c => ({ c, tag: 'Follow-Up' })),
    ...(_wiz._custActive   || []).map(c => ({ c, tag: '' })),
    ...(_wiz._custClosed   || []).map(c => ({ c, tag: c.projectStatus || 'Closed' }))
  ];
  return all.filter(({ c }) =>
    (c.name        || '').toLowerCase().includes(q) ||
    (c.projectName || '').toLowerCase().includes(q) ||
    (c.email       || '').toLowerCase().includes(q) ||
    (digits.length >= 3 && String(c.phone || '').includes(digits))
  ).sort((a, b) => {
    // Names starting with the query rank first
    const as = (a.c.name || '').toLowerCase().startsWith(q) ? 0 : 1;
    const bs = (b.c.name || '').toLowerCase().startsWith(q) ? 0 : 1;
    return as - bs || (a.c.name || '').localeCompare(b.c.name || '');
  }).slice(0, 15);
}

function _wizRenderCustSuggest(search) {
  const box = document.getElementById('wiz_custSuggest');
  if (!box) return;
  const q = (search || '').trim();
  if (q.length < 3) { box.style.display = 'none'; box.innerHTML = ''; return; }
  const esc = s => String(s || '').replace(/[&<>"']/g, ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[ch]));
  const matches = _wizCustMatches(q);
  box.innerHTML = matches.length === 0
    ? `<div style="padding:10px 12px;color:#888;font-size:12px;">No customers match "${esc(q)}"</div>`
    : matches.map(({ c, tag }) => `
      <div onmousedown="event.preventDefault();_wizPickCustSuggest('${esc(c.id)}')" style="padding:8px 12px;cursor:pointer;border-bottom:1px solid #222;font-size:12px;" onmouseover="this.style.background='#c19a6b22'" onmouseout="this.style.background='transparent'">
        <div style="color:#fff;font-weight:600;">${esc(c.name)}${tag ? ` <span style="color:#c19a6b;font-size:10px;font-weight:400;">· ${esc(tag)}</span>` : ''}</div>
        <div style="color:#888;font-size:11px;">${esc(c.phone || c.email || '—')}${c.projectName ? ' · ' + esc(c.projectName) : ''}</div>
      </div>`).join('');
  box.style.display = 'block';
}

function _wizPickCustSuggest(id) {
  const all = [...(_wiz._custFollowUp || []), ...(_wiz._custActive || []), ...(_wiz._custClosed || [])];
  const c = all.find(x => String(x.id) === String(id));
  if (!c) return;
  const isClosed = (_wiz._custClosed || []).includes(c);
  const chk = document.getElementById('wiz_showClosed');
  if (isClosed && chk) chk.checked = true;
  const inp = document.getElementById('wiz_custSearch');
  if (inp) inp.value = c.name;
  const sel = document.getElementById('wiz_custSel');
  if (sel) {
    sel.innerHTML = _wizBuildCustOptHtml(c.name, isClosed || (chk && chk.checked));
    sel.value = String(c.id);
  }
  const box = document.getElementById('wiz_custSuggest');
  if (box) box.style.display = 'none';
  _wizCustSelChange();
}

function _wizCustSearchKey(e) {
  const box = document.getElementById('wiz_custSuggest');
  if (e.key === 'Escape' && box) { box.style.display = 'none'; return; }
  if (e.key === 'Enter') {
    e.preventDefault();
    const first = _wizCustMatches(e.target.value)[0];
    if (first) _wizPickCustSuggest(first.c.id);
  }
}

// ── Step 1: Customer Selection ─────────────────────────────────
function _wizStep1() {
  const user       = getCurrentUser();
  const estimates  = getFromStorage(STORAGE_KEYS.estimates);
  const managers   = getFromStorage(STORAGE_KEYS.managers);
  let   customers  = getFromStorage(STORAGE_KEYS.customers);
  if (user.role === 'manager') customers = customers.filter(c => c.managerId == user.managerId);

  const CLOSED_PROJ  = ['Completed', 'Rejected', 'NA'];
  const followUp     = customers.filter(c => estimates.some(e => e.customerId === c.id && (e.status === 'FollowUp' || e.status === 'Follow Up')));
  const followUpIds  = new Set(followUp.map(c => c.id));
  const active       = customers.filter(c => !followUpIds.has(c.id) && !CLOSED_PROJ.includes(c.projectStatus));
  const closed       = customers.filter(c => !followUpIds.has(c.id) &&  CLOSED_PROJ.includes(c.projectStatus));

  // Store on wizard state for live-search rebuilds
  _wiz._custFollowUp = followUp;
  _wiz._custActive   = active;
  _wiz._custClosed   = closed;

  const managerOpts  = managers.map(m=>`<option value="${m.id}">${m.name}</option>`).join('');
  const initialOpts  = _wizBuildCustOptHtml('', false);

  return `
  <div class="wiz-card">
    <p class="wiz-title"><i class="fas fa-user"></i> Select Customer</p>
    <p class="wiz-sub">Choose an existing customer or add a new one to continue</p>
    <label class="wiz-label">Customer</label>

    <div style="display:flex;gap:8px;align-items:center;margin-bottom:8px;">
      <div style="position:relative;flex:1;">
        <i class="fas fa-search" style="position:absolute;left:10px;top:50%;transform:translateY(-50%);color:#555;font-size:12px;pointer-events:none;"></i>
        <input id="wiz_custSearch" class="wiz-input" placeholder="Type 3+ letters of name, phone or project…" autocomplete="off"
          style="padding-left:32px;" oninput="_wizBuildCustOptions()" onkeydown="_wizCustSearchKey(event)"
          onblur="setTimeout(()=>{const s=document.getElementById('wiz_custSuggest'); if(s) s.style.display='none';},200)">
        <div id="wiz_custSuggest" style="display:none;position:absolute;left:0;right:0;top:100%;margin-top:4px;max-height:260px;overflow-y:auto;background:#141414;border:1px solid #c19a6b55;border-radius:6px;z-index:1000;box-shadow:0 6px 18px rgba(0,0,0,.6);"></div>
      </div>
      <label style="display:flex;align-items:center;gap:6px;font-size:12px;color:#888;white-space:nowrap;cursor:pointer;">
        <input type="checkbox" id="wiz_showClosed" onchange="_wizBuildCustOptions()" style="accent-color:#c19a6b;">
        Show closed (${closed.length})
      </label>
    </div>

    <select id="wiz_custSel" class="wiz-input" onchange="_wizCustSelChange()">
      ${initialOpts}
    </select>

    <div id="wiz_custInfo" style="display:none;margin-top:10px;padding:10px;background:#111;border-radius:6px;font-size:12px;color:#aaa;line-height:1.8;"></div>

    <div id="wiz_newCust" style="display:none;margin-top:14px;background:#0d1a0d;border:1px solid #2a4a2a;border-radius:8px;padding:14px;">
      <p style="color:#81C784;font-size:12px;margin:0 0 12px 0;"><i class="fas fa-user-plus"></i> Quick-add — Name, Phone & Project required</p>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px;">
        <div><label class="wiz-label">Customer Name *</label><input id="wiz_nc_name" class="wiz-input" placeholder="Full name"></div>
        <div><label class="wiz-label">Phone (10 digits) *</label><input id="wiz_nc_phone" class="wiz-input" placeholder="9876543210" maxlength="10" pattern="[0-9]{10}"></div>
      </div>
      <div style="margin-bottom:10px;"><label class="wiz-label">Project Name *</label><input id="wiz_nc_project" class="wiz-input" placeholder="Project name"></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px;">
        <div><label class="wiz-label">Flat / Door No.</label><input id="wiz_nc_flat" class="wiz-input" placeholder="NA"></div>
        <div><label class="wiz-label">Project Status</label>
          <select id="wiz_nc_status" class="wiz-input">
            <option>Draft</option><option>InProgress</option><option>OnHold</option><option>Approved</option>
          </select>
        </div>
      </div>
      ${user.role==='admin' ? `<div><label class="wiz-label">Assign Manager</label><select id="wiz_nc_mgr" class="wiz-input"><option value="">-- Select --</option>${managerOpts}</select></div>` : `<input type="hidden" id="wiz_nc_mgr" value="${user.managerId||''}">`}
      <p style="color:#888;font-size:11px;margin-top:8px;">Login credentials auto-generate when status becomes <strong>Approved</strong>.</p>
    </div>
  </div>
  <div class="wiz-btn-row">
    <button class="wiz-btn wiz-btn-ghost" onclick="closeModal()"><i class="fas fa-times"></i> Cancel</button>
    <button class="wiz-btn wiz-btn-primary" onclick="_wizStep1Next()">Next: Property Type <i class="fas fa-arrow-right"></i></button>
  </div>`;
}

function _wizCustSelChange() {
  const v    = document.getElementById('wiz_custSel').value;
  const info = document.getElementById('wiz_custInfo');
  const nw   = document.getElementById('wiz_newCust');
  if (v === 'new') { nw.style.display='block'; info.style.display='none'; return; }
  nw.style.display='none';
  if (!v) { info.style.display='none'; return; }
  const c = getFromStorage(STORAGE_KEYS.customers).find(x=>x.id==v);
  if (c) {
    info.style.display='block';
    info.innerHTML=`<strong>Name:</strong> ${c.name} &nbsp;|&nbsp; <strong>Phone:</strong> ${c.phone||'N/A'} &nbsp;|&nbsp; <strong>Project:</strong> ${c.projectName||'N/A'} &nbsp;|&nbsp; <strong>Manager:</strong> ${c.managerName||'N/A'}`;
  }
}

function _wizStep1Next() {
  const v = document.getElementById('wiz_custSel').value;
  if (!v) { alert('Please select a customer.'); return; }

  if (v === 'new') {
    const name    = (document.getElementById('wiz_nc_name').value||'').trim();
    const phone   = (document.getElementById('wiz_nc_phone').value||'').trim();
    const project = (document.getElementById('wiz_nc_project').value||'').trim();
    if (!name||!phone||!project) { alert('Name, Phone & Project are required.'); return; }
    if (!/^[0-9]{10}$/.test(phone)) { alert('Phone must be exactly 10 digits.'); return; }
    _wiz.isNewCustomer  = true;
    _wiz.newCustomerData = {
      name, phone, project,
      flat: (document.getElementById('wiz_nc_flat').value||'NA').trim(),
      status: document.getElementById('wiz_nc_status').value,
      managerId: document.getElementById('wiz_nc_mgr').value
    };
    _wiz.customerId = null;
  } else {
    _wiz.isNewCustomer  = false;
    _wiz.customerId     = parseInt(v);
    // Check existing estimates
    const existing = getFromStorage(STORAGE_KEYS.estimates).filter(e=>e.customerId===_wiz.customerId);
    if (existing.length > 0) {
      closeModal();
      setTimeout(() => showEstimateDecisionModal(_wiz.customerId, existing), 200);
      return;
    }
  }
  _wiz.step = 2;
  _wizRender();
}

// ── Step 2: Property Type ─────────────────────────────────────
function _wizStep2() {
  const props = [
    {v:'1BHK',icon:'🏢',label:'1 BHK',desc:'1 Bed · Hall · Kitchen'},
    {v:'2BHK',icon:'🏠',label:'2 BHK',desc:'2 Beds · Hall · Kitchen'},
    {v:'3BHK',icon:'🏡',label:'3 BHK',desc:'3 Beds · Hall · Kitchen'},
    {v:'4BHK',icon:'🏘️',label:'4 BHK',desc:'4 Beds · Hall · Kitchen'},
    {v:'Villa',icon:'🏰',label:'Villa',desc:'Spacious multi-level home'},
    {v:'Custom',icon:'✏️',label:'Custom',desc:'Enter your configuration'},
  ];
  const tileHTML = props.map(p=>`
    <div class="wiz-prop-tile${_wiz.property===p.v?' sel':''}" onclick="_wizSelectProp('${p.v}')">
      <span class="t-icon">${p.icon}</span>
      <div class="t-label">${p.label}</div>
      <div class="t-desc">${p.desc}</div>
    </div>`).join('');

  return `
  <div class="wiz-card">
    <p class="wiz-title">🏠 Property Type</p>
    <p class="wiz-sub">Select the type of property for this estimate</p>
    <div class="wiz-prop-grid">${tileHTML}</div>
    <div id="wiz_custPropBox" style="display:${_wiz.property==='Custom'?'block':'none'};margin-top:8px;">
      <label class="wiz-label">Describe your property</label>
      <div class="wiz-custom-input">
        <input id="wiz_custPropText" class="wiz-input" placeholder="e.g. Studio, Duplex, Penthouse..." value="${_wiz.property!=='Custom'?'':(_wiz.customPropertyText||'')}" style="flex:1;">
      </div>
    </div>
  </div>
  <div class="wiz-btn-row">
    <button class="wiz-btn wiz-btn-ghost" onclick="_wizBack()"><i class="fas fa-arrow-left"></i> Back</button>
    <button class="wiz-btn wiz-btn-primary" onclick="_wizStep2Next()">Next: Select Rooms <i class="fas fa-arrow-right"></i></button>
  </div>`;
}

function _wizSelectProp(v) {
  _wiz.property = v;
  const box = document.getElementById('wiz_custPropBox');
  if (box) box.style.display = v==='Custom'?'block':'none';
  document.querySelectorAll('.wiz-prop-tile').forEach(t => {
    const onc = t.getAttribute('onclick') || '';
    t.classList.toggle('sel', onc.includes(`'${v}'`));
  });
}

function _wizStep2Next() {
  if (!_wiz.property) { alert('Please select a property type.'); return; }
  if (_wiz.property === 'Custom') {
    const txt = (document.getElementById('wiz_custPropText').value||'').trim();
    if (!txt) { alert('Please describe your custom property.'); return; }
    _wiz.customPropertyText = txt;
  }
  _wiz.step = 3;
  _wizRender();
}

// ── Step 3: Room Selection ────────────────────────────────────
function _wizStep3() {
  const tileHTML = WIZ_ROOMS.map(r=>`
    <div class="wiz-room-tile${_wiz.rooms.includes(r.key)?' sel':''}" onclick="_wizToggleRoom('${r.key}')">
      <span class="r-icon">${r.icon}</span>
      <span class="r-label">${r.label}</span>
    </div>`).join('');

  return `
  <div class="wiz-card">
    <p class="wiz-title">🛏️ Select Rooms</p>
    <p class="wiz-sub">Choose all rooms to be included in this estimate (multi-select)</p>
    <div class="wiz-room-grid">${tileHTML}</div>
    <div style="margin-top:10px;">
      <label class="wiz-label">+ Add custom room</label>
      <div class="wiz-custom-input">
        <input id="wiz_custRoomInput" placeholder="e.g. Gym, Server Room..." style="flex:1;padding:8px;background:#1a1a1a;border:1px solid #444;color:#fff;border-radius:6px;font-size:12px;">
        <button onclick="_wizAddCustomRoom()" style="padding:8px 14px;background:#c19a6b;color:#000;border:none;border-radius:6px;font-size:12px;font-weight:700;cursor:pointer;">Add</button>
      </div>
      <div id="wiz_customRooms" style="margin-top:8px;display:flex;flex-wrap:wrap;gap:6px;">
        ${(_wiz.customRooms||[]).map(r=>`<span class="wiz-chip sel" onclick="_wizRemoveCustomRoom('${r}')">${r} ✕</span>`).join('')}
      </div>
    </div>
  </div>
  <div class="wiz-btn-row">
    <button class="wiz-btn wiz-btn-ghost" onclick="_wizBack()"><i class="fas fa-arrow-left"></i> Back</button>
    <button class="wiz-btn wiz-btn-primary" onclick="_wizStep3Next()">Next: Configure Rooms <i class="fas fa-arrow-right"></i></button>
  </div>`;
}

function _wizToggleRoom(key) {
  const idx = _wiz.rooms.indexOf(key);
  if (idx === -1) _wiz.rooms.push(key);
  else _wiz.rooms.splice(idx, 1);
  // Update tile visually without full re-render
  document.querySelectorAll('.wiz-room-tile').forEach(t => {
    const onc = t.getAttribute('onclick') || '';
    if (onc.includes(`'${key}'`)) t.classList.toggle('sel', _wiz.rooms.includes(key));
  });
}

function _wizAddCustomRoom() {
  const inp = document.getElementById('wiz_custRoomInput');
  const val = (inp.value||'').trim();
  if (!val) return;
  if (!_wiz.customRooms) _wiz.customRooms = [];
  if (!_wiz.customRooms.includes(val)) _wiz.customRooms.push(val);
  inp.value = '';
  const cont = document.getElementById('wiz_customRooms');
  if (cont) cont.innerHTML = _wiz.customRooms.map(r=>`<span class="wiz-chip sel" onclick="_wizRemoveCustomRoom('${r}')">${r} ✕</span>`).join('');
}

function _wizRemoveCustomRoom(r) {
  _wiz.customRooms = (_wiz.customRooms||[]).filter(x=>x!==r);
  const cont = document.getElementById('wiz_customRooms');
  if (cont) cont.innerHTML = _wiz.customRooms.map(x=>`<span class="wiz-chip sel" onclick="_wizRemoveCustomRoom('${x}')">${x} ✕</span>`).join('');
}

function _wizStep3Next() {
  const all = [..._wiz.rooms, ...(_wiz.customRooms||[])];
  if (all.length === 0) { alert('Please select at least one room.'); return; }
  // Initialize room config for selected rooms that don't yet have config
  all.forEach(key => {
    if (!_wiz.roomConfig[key]) {
      const rawItems = WIZ_ROOM_ITEMS[key];
      const items = rawItems === 'bedroom' ? WIZ_BEDROOM_ITEMS : (rawItems || [{ productType: key, defaultOn: true }]);
      const roomDef = WIZ_ROOM_DEFAULTS[key] || _wiz.globalMaterials;
      if (!_wiz.roomMaterials) _wiz.roomMaterials = {};
      if (!_wiz.roomMaterials[key]) _wiz.roomMaterials[key] = { ...roomDef };
      _wiz.roomConfig[key] = {
        items: items.map(item => ({
          productType: item.productType,
          checked: item.defaultOn,
          isAccessory: !!item.accessory,
          isManualRate: !!item.manualRate,
          plywood: roomDef.plywood,
          laminate: roomDef.laminate,
          hingeGrade: roomDef.hingeGrade,
          channelGrade: roomDef.channelGrade,
          handles: [],
          notes: '',
          width: '', height: '', depth: '',
          manualQty: '', manualRate: '',
          customRate: '', customQty: '',
          expanded: false,
          lumpSumMode: false
        }))
      };
    }
  });
  _wiz.step = 4;
  _wiz._configRoomIdx = 0;
  _wizRender();
}

// ── Step 4: Room Configuration ────────────────────────────────
function _wizStep4() {
  const allRooms = [..._wiz.rooms, ...(_wiz.customRooms||[])];
  if (allRooms.length === 0) { _wiz.step=3; return _wizStep3(); }

  // Room tab bar
  const tabBar = allRooms.map((key,i) => {
    const label = WIZ_ROOMS.find(r=>r.key===key)?.label || key;
    const icon  = WIZ_ROOMS.find(r=>r.key===key)?.icon || '🏠';
    const active = i === (_wiz._configRoomIdx||0);
    return `<button onclick="_wizSetConfigRoom(${i})" style="padding:8px 14px;border:none;border-radius:6px;cursor:pointer;font-size:12px;font-weight:${active?700:500};background:${active?'#c19a6b':'#1a1a1a'};color:${active?'#000':'#aaa'};transition:all .2s;">${icon} ${label}</button>`;
  }).join('');

  const idx   = _wiz._configRoomIdx || 0;
  const key   = allRooms[idx];
  const label = WIZ_ROOMS.find(r=>r.key===key)?.label || key;
  const cfg   = _wiz.roomConfig[key];

  const PLYWOOD_OPTS  = ['MR (IS 303)','BWR (IS 303)','BWP (IS 710)','HDHMR','Marine Grade','WPC'];
  const LAM_OPTS      = ['Matte','Gloss','Textured','High Gloss','Acrylic','Veneer'];
  const HINGE_GRADES  = ['Basic','Standard','Premium','Luxury'];
  const CHANNEL_GRADES= ['Basic','Standard','Premium','Luxury'];
  const HANDLE_TYPES  = ['Knobs','Pull Handles','Profile Handles','Concealed Handles','Recessed/Flush','Handle-less (Push)'];

  const rmats = (_wiz.roomMaterials||{})[key] || WIZ_ROOM_DEFAULTS[key] || _wiz.globalMaterials;
  // Room-scoped material defaults bar (only applies to items in the current room tab)
  const globalBar = `
    <div style="background:#0a0a0a;border:1px solid #2a2a2a;border-radius:8px;padding:12px;margin-bottom:14px;">
      <p style="font-size:11px;color:#666;margin:0 0 2px 0;text-transform:uppercase;letter-spacing:1px;">Default Materials <span style="color:#c19a6b;">— ${label}</span></p>
      <p style="font-size:10px;color:#444;margin:0 0 8px 0;">Applies to all items in this room (per-room, does not affect other rooms)</p>
      <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:flex-start;">
        <div>
          <span style="font-size:11px;color:#888;">Plywood:</span>
          <div style="display:flex;gap:4px;margin-top:3px;">
            ${PLYWOOD_OPTS.map(v=>`<span class="wiz-chip${rmats.plywood===v?' sel':''}" onclick="_wizSetRoomMat('${key}','plywood','${v}')">${v}</span>`).join('')}
          </div>
        </div>
        <div>
          <span style="font-size:11px;color:#888;">Laminate:</span>
          <div style="display:flex;gap:4px;margin-top:3px;">
            ${LAM_OPTS.map(v=>`<span class="wiz-chip${rmats.laminate===v?' sel':''}" onclick="_wizSetRoomMat('${key}','laminate','${v}')">${v}</span>`).join('')}
          </div>
        </div>
        <div>
          <span style="font-size:11px;color:#888;">Hinges:</span>
          <div style="display:flex;gap:4px;margin-top:3px;">
            ${HINGE_GRADES.map(v=>`<span class="wiz-chip${rmats.hingeGrade===v?' sel':''}" onclick="_wizSetRoomMat('${key}','hingeGrade','${v}')">${v}</span>`).join('')}
          </div>
        </div>
        <div>
          <span style="font-size:11px;color:#888;">Channels:</span>
          <div style="display:flex;gap:4px;margin-top:3px;">
            ${CHANNEL_GRADES.map(v=>`<span class="wiz-chip${rmats.channelGrade===v?' sel':''}" onclick="_wizSetRoomMat('${key}','channelGrade','${v}')">${v}</span>`).join('')}
          </div>
        </div>
      </div>
    </div>`;

  // Per-item rows
  const mainItems = cfg.items.filter(it=>!it.isAccessory);
  const accItems  = cfg.items.filter(it=> it.isAccessory);

  function itemHTML(item, itemIdx) {
    const fullIdx = cfg.items.indexOf(item);
    const isManual = item.isManualRate;

    // ── Accessory content: lump sum or qty×rate only ──
    const accessoryContent = item.checked ? `
      <div style="padding-top:8px;border-top:1px solid #1a1a1a;">
        <div style="display:flex;gap:6px;margin-bottom:10px;">
          <button onclick="_wizAccessoryMode('${key}',${fullIdx},'lumpsum')" style="padding:4px 10px;border-radius:5px;border:1px solid ${item.lumpSumMode?'#c19a6b':'#333'};background:${item.lumpSumMode?'#c19a6b22':'transparent'};color:${item.lumpSumMode?'#c19a6b':'#888'};font-size:11px;cursor:pointer;">Lump Sum</button>
          <button onclick="_wizAccessoryMode('${key}',${fullIdx},'qtyrate')" style="padding:4px 10px;border-radius:5px;border:1px solid ${!item.lumpSumMode?'#c19a6b':'#333'};background:${!item.lumpSumMode?'#c19a6b22':'transparent'};color:${!item.lumpSumMode?'#c19a6b':'#888'};font-size:11px;cursor:pointer;">Qty &times; Rate</button>
        </div>
        ${item.lumpSumMode ? `
        <div><label class="wiz-label">Lump Sum Amount (&#x20B9;)</label>
          <input class="wiz-input" type="number" min="0" placeholder="e.g. 3500" value="${item.manualRate||''}" oninput="_wizItemProp('${key}',${fullIdx},'manualRate',this.value)">
        </div>
        ` : `
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
          <div><label class="wiz-label">Qty</label><input class="wiz-input" type="number" step="1" min="0" placeholder="e.g. 2" value="${item.manualQty||''}" oninput="_wizItemProp('${key}',${fullIdx},'manualQty',this.value)"></div>
          <div><label class="wiz-label">Rate per unit (&#x20B9;)</label><input class="wiz-input" type="number" min="0" placeholder="e.g. 1800" value="${item.manualRate||''}" oninput="_wizItemProp('${key}',${fullIdx},'manualRate',this.value)"></div>
        </div>
        `}
        <div style="margin-top:8px;">
          <label class="wiz-label">Notes (optional)</label>
          <input class="wiz-input" placeholder="Special notes for this accessory..." value="${item.notes||''}" oninput="_wizItemProp('${key}',${fullIdx},'notes',this.value)">
        </div>
      </div>` : '';

    // ── Regular item: dimensions always visible, material types collapsible ──
    const regularContent = item.checked ? `
      <div style="padding-top:8px;border-top:1px solid #1a1a1a;">
        ${!isManual ? `
        <div class="wiz-dim-row">
          <div><label class="wiz-label">Width (in)</label><input class="wiz-input" type="number" step="0.5" min="0" placeholder="e.g. 96" value="${item.width||''}" oninput="_wizItemProp('${key}',${fullIdx},'width',this.value)"></div>
          <div><label class="wiz-label">Height (in)</label><input class="wiz-input" type="number" step="0.5" min="0" placeholder="e.g. 84" value="${item.height||''}" oninput="_wizItemProp('${key}',${fullIdx},'height',this.value)"></div>
          <div><label class="wiz-label">Depth (in)</label><input class="wiz-input" type="number" step="0.5" min="0" placeholder="e.g. 24" value="${item.depth||''}" oninput="_wizItemProp('${key}',${fullIdx},'depth',this.value)"></div>
        </div>
        <div id="wiz_cost_${key}_${fullIdx}" style="margin-top:8px;padding:8px 10px;background:#0a0a0a;border:1px solid #1e3a1e;border-radius:6px;font-size:12px;display:${(parseFloat(item.width)>0&&parseFloat(item.height)>0)||parseFloat(item.customRate)>0||parseFloat(item.customQty)>0?'flex':'none'};align-items:center;gap:8px;flex-wrap:wrap;"></div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:8px;">
          <div><label class="wiz-label">Custom Rate &#x20B9;/sq.ft <span style="color:#555;font-size:10px;">(leave blank for auto)</span></label><input class="wiz-input" type="number" min="0" step="any" placeholder="e.g. 950" value="${item.customRate||''}" oninput="_wizItemProp('${key}',${fullIdx},'customRate',this.value)"></div>
          <div><label class="wiz-label">Custom Qty <span style="color:#555;font-size:10px;">(blank = auto from dims)</span></label><input class="wiz-input" type="number" min="0" step="any" placeholder="e.g. 4" value="${item.customQty||''}" oninput="_wizItemProp('${key}',${fullIdx},'customQty',this.value)"></div>
        </div>
        <div style="margin-top:10px;">
          <button onclick="_wizToggleItemExpand('${key}',${fullIdx})" style="width:100%;padding:5px 10px;border:1px solid #2a2a2a;border-radius:5px;background:#111;color:${item.expanded?'#c19a6b':'#666'};font-size:11px;cursor:pointer;text-align:left;">
            ${item.expanded ? '&#9650; Hide Material Types' : '&#9660; Change Material Types'}
          </button>
        </div>
        ${item.expanded ? `
        <div style="margin-top:8px;padding:10px;background:#111;border:1px solid #2a2a2a;border-radius:6px;">
          <div style="margin-bottom:8px;">
            <p style="font-size:11px;color:#888;margin:0 0 5px 0;">Plywood</p>
            <div class="wiz-chip-row">${PLYWOOD_OPTS.map(v=>`<span class="wiz-chip${item.plywood===v?' sel':''}" onclick="_wizItemChipSel('${key}',${fullIdx},'plywood','${v}')">${v}</span>`).join('')}</div>
          </div>
          <div style="margin-bottom:8px;">
            <p style="font-size:11px;color:#888;margin:0 0 5px 0;">Laminate</p>
            <div class="wiz-chip-row">${LAM_OPTS.map(v=>`<span class="wiz-chip${item.laminate===v?' sel':''}" onclick="_wizItemChipSel('${key}',${fullIdx},'laminate','${v}')">${v}</span>`).join('')}</div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:8px;">
            <div>
              <p style="font-size:11px;color:#888;margin:0 0 5px 0;">Hinges</p>
              <div class="wiz-chip-row">${HINGE_GRADES.map(v=>`<span class="wiz-chip${item.hingeGrade===v?' sel':''}" onclick="_wizItemChipSel('${key}',${fullIdx},'hingeGrade','${v}')">${v}</span>`).join('')}</div>
            </div>
            <div>
              <p style="font-size:11px;color:#888;margin:0 0 5px 0;">Channels</p>
              <div class="wiz-chip-row">${CHANNEL_GRADES.map(v=>`<span class="wiz-chip${item.channelGrade===v?' sel':''}" onclick="_wizItemChipSel('${key}',${fullIdx},'channelGrade','${v}')">${v}</span>`).join('')}</div>
            </div>
          </div>
          <div>
            <p style="font-size:11px;color:#888;margin:0 0 5px 0;">Handles</p>
            <div class="wiz-chip-row">${HANDLE_TYPES.map(v=>`<span class="wiz-chip${(item.handles||[]).includes(v)?' sel':''}" onclick="_wizToggleHandle('${key}',${fullIdx},'${v}')">${v}</span>`).join('')}</div>
          </div>
        </div>
        ` : ''}
        ` : `
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
          <div><label class="wiz-label">Qty / Measurement</label><input class="wiz-input" type="number" step="0.5" min="0" placeholder="Qty" value="${item.manualQty||''}" oninput="_wizItemProp('${key}',${fullIdx},'manualQty',this.value)"></div>
          <div><label class="wiz-label">Rate per unit (&#x20B9;)</label><input class="wiz-input" type="number" min="0" placeholder="Rate" value="${item.manualRate||''}" oninput="_wizItemProp('${key}',${fullIdx},'manualRate',this.value)"></div>
        </div>
        `}
        <div style="margin-top:8px;">
          <label class="wiz-label">Notes (optional)</label>
          <input class="wiz-input" placeholder="Special notes for this item..." value="${item.notes||''}" oninput="_wizItemProp('${key}',${fullIdx},'notes',this.value)">
        </div>
      </div>` : '';

    return `
    <div style="background:#0d0d0d;border:1px solid ${item.checked?'#c19a6b33':'#1a1a1a'};border-radius:8px;padding:12px;margin-bottom:8px;transition:all .2s;">
      <div class="wiz-item-row" style="border:none;padding:0 0 ${item.checked?'8':'0'}px 0;">
        <div style="display:flex;align-items:center;gap:10px;">
          <label class="wiz-toggle">
            <input type="checkbox" ${item.checked?'checked':''} onchange="_wizToggleItem('${key}',${fullIdx})">
            <span class="slider"></span>
          </label>
          <span class="wiz-item-label" style="color:${item.checked?'#fff':'#555'}">${item.productType}</span>
          ${item.isAccessory?'<span class="wiz-tag">Accessory</span>':''}
        </div>
      </div>
      ${item.checked ? (item.isAccessory ? accessoryContent : regularContent) : ''}
    </div>`;
  }

  const mainHTML = mainItems.map(it => itemHTML(it, cfg.items.indexOf(it))).join('');
  const accHTML  = accItems.length ? `
    <div class="wiz-section" style="margin-top:12px;">
      <div class="wiz-section-head"><i class="fas fa-box-open"></i> Accessories / Add-ons for ${label}</div>
      ${accItems.map(it=>itemHTML(it, cfg.items.indexOf(it))).join('')}
    </div>` : '';

  // Custom item adder
  const customAdder = `
    <div style="margin-top:12px;padding:12px;background:#0a0a0a;border:1px dashed #333;border-radius:8px;">
      <p style="font-size:12px;color:#888;margin:0 0 8px 0;"><i class="fas fa-plus"></i> Add custom item to ${label}</p>
      <div style="display:flex;gap:8px;">
        <input id="wiz_custItem_${key}" class="wiz-input" placeholder="e.g. Wine Rack, Pull-out Bin..." style="flex:1;">
        <button onclick="_wizAddCustomItem('${key}')" style="padding:8px 14px;background:#c19a6b;color:#000;border:none;border-radius:6px;font-size:12px;font-weight:700;cursor:pointer;">+ Add</button>
      </div>
    </div>`;

  return `
  <div class="wiz-card" style="padding-bottom:12px;">
    <p class="wiz-title"><i class="fas fa-sliders-h"></i> Configure Rooms</p>
    <p class="wiz-sub">Toggle items and set materials for each room</p>
    <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:16px;">${tabBar}</div>
    ${globalBar}
    <div id="wiz-step4-scroll" style="max-height:440px;overflow-y:auto;padding-right:4px;">
      ${mainHTML}${accHTML}${customAdder}
    </div>
  </div>
  <div class="wiz-btn-row">
    <button class="wiz-btn wiz-btn-ghost" onclick="_wizBack()"><i class="fas fa-arrow-left"></i> Back</button>
    <button class="wiz-btn wiz-btn-primary" onclick="_wizStep4Next()">Next: Add-ons <i class="fas fa-arrow-right"></i></button>
  </div>`;
}

function _wizSetConfigRoom(idx) {
  _wiz._configRoomIdx = idx;
  _wizRender();
}

function _wizSetGlobal(prop, val) {
  _wiz.globalMaterials[prop] = val;
  const allRooms = [..._wiz.rooms, ...(_wiz.customRooms||[])];
  allRooms.forEach(key => {
    if (_wiz.roomConfig[key]) {
      _wiz.roomConfig[key].items.forEach(it => { it[prop] = val; });
    }
  });
  _wizRender();
}

// Apply a material default to items in ONE specific room only
function _wizSetRoomMat(key, prop, val) {
  if (!_wiz.roomMaterials) _wiz.roomMaterials = {};
  if (!_wiz.roomMaterials[key]) _wiz.roomMaterials[key] = { ...(WIZ_ROOM_DEFAULTS[key] || _wiz.globalMaterials) };
  const prev = _wiz.roomMaterials[key][prop];
  _wiz.roomMaterials[key][prop] = val;
  // Only items still following the room default change; individually customised items keep their value
  (_wiz.roomConfig[key]?.items || []).forEach(it => {
    if (it.isAccessory || it.isManualRate) return;
    if (!it[prop] || it[prop] === prev) it[prop] = val;
  });
  _wizRender();
}

function _wizToggleItem(key, idx) {
  _wiz.roomConfig[key].items[idx].checked = !_wiz.roomConfig[key].items[idx].checked;
  // Auto-fill accessory default rate from pricing config when toggled on
  const item = _wiz.roomConfig[key].items[idx];
  if (item.checked && item.isAccessory && !item.manualRate) {
    const pc = (typeof getPricingConfiguration === 'function') ? getPricingConfiguration() : null;
    const defRate = pc?.accessoryItemRates?.[item.productType];
    if (defRate > 0) { item.manualRate = String(defRate); item.lumpSumMode = false; }
  }
  _wizRender();
}

function _wizItemProp(key, idx, prop, val) {
  _wiz.roomConfig[key].items[idx][prop] = val;
  if (['width','height','customRate','customQty'].includes(prop)) {
    _wizUpdateItemCostDisplay(key, idx);
  }
}

// Refresh cost display for all checked items in the currently-visible room tab (called after re-render)
function _wizRefreshCostDisplays() {
  const allRooms = [..._wiz.rooms, ...(_wiz.customRooms||[])];
  const key = allRooms[_wiz._configRoomIdx || 0];
  if (!key || !_wiz.roomConfig[key]) return;
  _wiz.roomConfig[key].items.forEach((item, idx) => {
    if (item.checked) _wizUpdateItemCostDisplay(key, idx);
  });
}

// Compute and render live cost preview for a wizard Step-4 item
function _wizUpdateItemCostDisplay(key, fullIdx) {
  const div = document.getElementById(`wiz_cost_${key}_${fullIdx}`);
  if (!div) return;
  const item = _wiz.roomConfig[key]?.items[fullIdx];
  if (!item || !item.checked) { div.style.display = 'none'; return; }
  const w  = parseFloat(item.width)  || 0;
  const h  = parseFloat(item.height) || 0;
  const cr = parseFloat(item.customRate) || 0;
  const cq = parseFloat(item.customQty)  || 0;
  if (w <= 0 && h <= 0 && cr <= 0 && cq <= 0) { div.style.display = 'none'; return; }
  const area = Math.ceil(cq > 0 ? cq : (w * h) / 144);
  const roomLbl = WIZ_ROOMS.find(r => r.key === key)?.label || key;
  let rate = 0, isOverride = false, isCustom = false;
  if (cr > 0) {
    rate = cr; isCustom = true;
  } else {
    const r = _estAutoRate(item.plywood, item.laminate, item.hingeGrade, item.channelGrade, roomLbl, item.productType);
    rate = r.total; isOverride = r.isOverride;
  }
  const total = area * rate;
  div.style.display = 'flex';
  // Build area/qty display portion
  let areaDisplay;
  if (cq > 0) {
    areaDisplay = `<span style="color:#aaa;">Qty: <strong style="color:#c19a6b;">${area}</strong></span>`;
  } else if (w > 0 && h > 0) {
    areaDisplay = `<span style="color:#aaa;">${w}"×${h}" = <strong style="color:#c19a6b;">${area} sq.ft</strong></span>`;
  } else {
    areaDisplay = `<span style="color:#888;font-style:italic;">Enter dimensions or Qty for area</span>`;
  }
  div.innerHTML =
    `<i class="fas fa-calculator" style="color:#888;"></i>`
    + areaDisplay
    + (rate > 0 && area > 0
        ? ` <span style="color:#888;">× ₹${rate}/sq.ft</span> <span style="color:#4CAF50;font-weight:700;">= ₹${total.toLocaleString('en-IN')}</span>`
        : rate > 0
          ? ` <span style="color:#888;">Rate: ₹${rate}/sq.ft</span>`
          : `<span style="color:#555;"> — rate not set</span>`)
    + (isCustom  ? ` <span style="background:#2196F322;color:#2196F3;padding:2px 6px;border-radius:4px;font-size:10px;">Custom Rate</span>` : '')
    + (isOverride? ` <span style="background:#FF980022;color:#FF9800;padding:2px 6px;border-radius:4px;font-size:10px;">Override</span>` : '');
}

// Update state AND visually refresh chip selection without a full re-render
function _wizItemChipSel(key, idx, prop, val) {
  _wiz.roomConfig[key].items[idx][prop] = val;
  document.querySelectorAll('.wiz-chip').forEach(el => {
    const onc = el.getAttribute('onclick') || '';
    const re = new RegExp(`_wizItemChipSel\\s*\\(\\s*'${key}'\\s*,\\s*${idx}\\s*,\\s*'${prop}'\\s*,\\s*'([^']*)'`);
    const m = onc.match(re);
    if (m) el.classList.toggle('sel', m[1] === val);
  });
  // Refresh cost display when rate-affecting material changes
  if (['plywood','laminate','hingeGrade','channelGrade'].includes(prop)) {
    _wizUpdateItemCostDisplay(key, idx);
  }
}

function _wizToggleHandle(key, idx, val) {
  const handles = _wiz.roomConfig[key].items[idx].handles || [];
  const i = handles.indexOf(val);
  if (i === -1) handles.push(val);
  else handles.splice(i, 1);
  _wiz.roomConfig[key].items[idx].handles = handles;
  // Update chip visually
  document.querySelectorAll(`[onclick*="_wizToggleHandle('${key}',${idx},'${val}')"]`).forEach(el => {
    el.classList.toggle('sel', handles.includes(val));
  });
}

function _wizAddCustomItem(key) {
  const inp = document.getElementById(`wiz_custItem_${key}`);
  const val = (inp?.value||'').trim();
  if (!val) return;
  const rm = (_wiz.roomMaterials || {})[key] || WIZ_ROOM_DEFAULTS[key] || _wiz.globalMaterials;
  _wiz.roomConfig[key].items.push({
    productType: val, checked: true, isAccessory: false, isManualRate: false,
    plywood: rm.plywood, laminate: rm.laminate,
    hingeGrade: rm.hingeGrade, channelGrade: rm.channelGrade,
    handles: [], notes: '', width:'', height:'', depth:'', manualQty:'', manualRate:'',
    customRate:'', customQty:'', expanded: false, lumpSumMode: false
  });
  _wizRender();
}

function _wizStep4Next() {
  _wiz.step = 5;
  _wizRender();
}

function _wizToggleItemExpand(key, idx) {
  _wiz.roomConfig[key].items[idx].expanded = !_wiz.roomConfig[key].items[idx].expanded;
  _wizRender();
}

function _wizAccessoryMode(key, idx, mode) {
  _wiz.roomConfig[key].items[idx].lumpSumMode = (mode === 'lumpsum');
  _wizRender();
}

function _wizAddonDataProp(a, prop, val) {
  if (!_wiz.addonData) _wiz.addonData = {};
  if (!_wiz.addonData[a]) _wiz.addonData[a] = { type:'qtyrate', amount:'', qty:'', rate:'' };
  _wiz.addonData[a][prop] = val;
}

function _wizAddonDataType(a, type) {
  if (!_wiz.addonData) _wiz.addonData = {};
  if (!_wiz.addonData[a]) _wiz.addonData[a] = { type, amount:'', qty:'', rate:'' };
  else _wiz.addonData[a].type = type;
  _wizRender();
}

// ── Step 5: Global Add-ons ────────────────────────────────────
function _wizStep5() {
  const tileHTML = WIZ_ADDONS.map(a => {
    const sel = _wiz.addons.includes(a);
    const d = (_wiz.addonData||{})[a] || { type:'qtyrate', amount:'', qty:'', rate:'' };
    const panel = sel ? `
      <div style="background:#111;border:1px solid #c19a6b33;border-top:none;border-radius:0 0 8px 8px;padding:10px;">
        <div style="display:flex;gap:6px;margin-bottom:8px;">
          <button onclick="event.stopPropagation();_wizAddonDataType('${a}','lumpsum')" style="padding:3px 10px;border-radius:4px;border:1px solid ${d.type==='lumpsum'?'#c19a6b':'#333'};background:${d.type==='lumpsum'?'#c19a6b22':'transparent'};color:${d.type==='lumpsum'?'#c19a6b':'#888'};font-size:11px;cursor:pointer;">Lump Sum</button>
          <button onclick="event.stopPropagation();_wizAddonDataType('${a}','qtyrate')" style="padding:3px 10px;border-radius:4px;border:1px solid ${d.type==='qtyrate'?'#c19a6b':'#333'};background:${d.type==='qtyrate'?'#c19a6b22':'transparent'};color:${d.type==='qtyrate'?'#c19a6b':'#888'};font-size:11px;cursor:pointer;">Qty &times; Rate</button>
        </div>
        ${d.type==='lumpsum' ? `
          <div><label style="font-size:11px;color:#888;display:block;margin-bottom:4px;">Total Amount (&#x20B9;)</label>
          <input class="wiz-input" type="number" min="0" step="any" placeholder="e.g. 25000" value="${d.amount||''}" onclick="event.stopPropagation()" oninput="_wizAddonDataProp('${a}','amount',this.value)" style="width:100%;"></div>
        ` : `
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <div><label style="font-size:11px;color:#888;display:block;margin-bottom:4px;">Qty</label><input class="wiz-input" type="number" step="any" min="0" placeholder="Qty" value="${d.qty||''}" onclick="event.stopPropagation()" oninput="_wizAddonDataProp('${a}','qty',this.value)"></div>
            <div><label style="font-size:11px;color:#888;display:block;margin-bottom:4px;">Rate (&#x20B9;)</label><input class="wiz-input" type="number" min="0" step="any" placeholder="Rate" value="${d.rate||''}" onclick="event.stopPropagation()" oninput="_wizAddonDataProp('${a}','rate',this.value)"></div>
          </div>
        `}
      </div>` : '';
    return `<div style="margin-bottom:8px;">
      <div class="wiz-addon-tile${sel?' sel':''}" style="${sel?'border-radius:8px 8px 0 0;border-bottom-color:transparent;':''}" onclick="_wizToggleAddon('${a}')">${a}</div>
      ${panel}
    </div>`;
  }).join('');

  return `
  <div class="wiz-card">
    <p class="wiz-title"><i class="fas fa-plus-circle"></i> Global Add-ons</p>
    <p class="wiz-sub">Select any additional services for the entire project</p>
    <div class="wiz-addon-grid">${tileHTML}</div>
    <div style="margin-top:12px;">
      <label class="wiz-label">+ Custom add-on</label>
      <div class="wiz-custom-input">
        <input id="wiz_custAddonInput" placeholder="e.g. Landscaping, Water Proofing..." style="flex:1;padding:8px;background:#1a1a1a;border:1px solid #444;color:#fff;border-radius:6px;font-size:12px;">
        <button onclick="_wizAddCustomAddon()" style="padding:8px 14px;background:#c19a6b;color:#000;border:none;border-radius:6px;font-size:12px;font-weight:700;cursor:pointer;">Add</button>
      </div>
      <div id="wiz_custAddons" style="margin-top:10px;display:flex;flex-direction:column;gap:8px;">
        ${(_wiz.customAddons||[]).map(a => {
          const d = (_wiz.addonData||{})[a] || { type:'qtyrate', amount:'', qty:'', rate:'' };
          return `<div style="background:#111;border:1.5px solid #c19a6b55;border-radius:8px;padding:10px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
              <span style="font-size:13px;font-weight:700;color:#c19a6b;">${a}</span>
              <span onclick="_wizRemoveCustomAddon('${a}')" style="cursor:pointer;color:#f44336;font-size:12px;padding:2px 8px;border:1px solid #f44336;border-radius:4px;">✕ Remove</span>
            </div>
            <div style="display:flex;gap:6px;margin-bottom:8px;">
              <button onclick="event.stopPropagation();_wizAddonDataType('${a}','lumpsum')" style="padding:3px 10px;border-radius:4px;border:1px solid ${d.type==='lumpsum'?'#c19a6b':'#333'};background:${d.type==='lumpsum'?'#c19a6b22':'transparent'};color:${d.type==='lumpsum'?'#c19a6b':'#888'};font-size:11px;cursor:pointer;">Lump Sum</button>
              <button onclick="event.stopPropagation();_wizAddonDataType('${a}','qtyrate')" style="padding:3px 10px;border-radius:4px;border:1px solid ${d.type==='qtyrate'?'#c19a6b':'#333'};background:${d.type==='qtyrate'?'#c19a6b22':'transparent'};color:${d.type==='qtyrate'?'#c19a6b':'#888'};font-size:11px;cursor:pointer;">Qty &times; Rate</button>
            </div>
            ${d.type==='lumpsum' ? `
              <div><label style="font-size:11px;color:#888;display:block;margin-bottom:4px;">Total Amount (&#x20B9;)</label>
              <input class="wiz-input" type="number" min="0" step="any" placeholder="e.g. 25000" value="${d.amount||''}" onclick="event.stopPropagation()" oninput="_wizAddonDataProp('${a}','amount',this.value)" style="width:100%;"></div>
            ` : `
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                <div><label style="font-size:11px;color:#888;display:block;margin-bottom:4px;">Qty</label><input class="wiz-input" type="number" step="any" min="0" placeholder="Qty" value="${d.qty||''}" onclick="event.stopPropagation()" oninput="_wizAddonDataProp('${a}','qty',this.value)"></div>
                <div><label style="font-size:11px;color:#888;display:block;margin-bottom:4px;">Rate (&#x20B9;)</label><input class="wiz-input" type="number" min="0" step="any" placeholder="Rate" value="${d.rate||''}" onclick="event.stopPropagation()" oninput="_wizAddonDataProp('${a}','rate',this.value)"></div>
              </div>
            `}
          </div>`;
        }).join('')}
      </div>
    </div>
  </div>
  <div class="wiz-btn-row">
    <button class="wiz-btn wiz-btn-ghost" onclick="_wizBack()"><i class="fas fa-arrow-left"></i> Back</button>
    <button class="wiz-btn wiz-btn-primary" onclick="_wizStep5Next()">Review Summary <i class="fas fa-arrow-right"></i></button>
  </div>`;
}

function _wizToggleAddon(a) {
  const idx = _wiz.addons.indexOf(a);
  if (idx===-1) _wiz.addons.push(a);
  else _wiz.addons.splice(idx, 1);
  _wizRender();
}

function _wizAddCustomAddon() {
  const inp = document.getElementById('wiz_custAddonInput');
  const val = (inp?.value||'').trim();
  if (!val) return;
  if (!_wiz.customAddons) _wiz.customAddons = [];
  if (!_wiz.customAddons.includes(val)) { _wiz.customAddons.push(val); _wiz.addons.push(val); }
  inp.value = '';
  // Full re-render so the new custom addon shows rate/qty panel (not just a chip)
  _wizRender();
}

function _wizRemoveCustomAddon(a) {
  _wiz.customAddons = (_wiz.customAddons||[]).filter(x=>x!==a);
  _wiz.addons = _wiz.addons.filter(x=>x!==a);
  _wizRender();
}

function _wizStep5Next() {
  _wizard_buildProducts();
  _wiz._editSummaryIdx = null;
  _wiz.step = 6;
  _wizRender();
}

// ── Build estimationProducts from wizard state ────────────────
function _wizard_buildProducts() {
  // Snapshot of previous products (keyed by their config ref) for id/order preservation and rate fallback
  const existingProductData = {};
  estimationProducts.forEach((p, order) => {
    const k = p._wizRef || `${p.productType}|||${p.roomName}`;
    existingProductData[k] = {
      id:          p.id,
      order,
      ratePerSqFt: p.ratePerSqFt || 0,
      area:        p.area        || 0,
      costs:       { ...p.costs }
    };
  });

  // NOTE: We no longer sync existingProductData back into _wiz.roomConfig here.
  // _wiz.roomConfig is already kept current by:
  //   • editEstimate() on load
  //   • _wizItemProp() on Step-4 user input
  //   • _wizSaveSummaryItem() on Step-6 inline-edit saves
  // Doing a sync-back here would overwrite Step-4 changes the user just made.

  estimationProducts = [];
  const allRooms = [..._wiz.rooms, ...(_wiz.customRooms||[])];
  const PLYWOOD_MAP = WIZ_PLY_TO_KEY;
  const LAM_MAP     = WIZ_LAM_TO_KEY;
  const getRate = _estAutoRate;
  const nextId = ref => existingProductData[ref]?.id ?? estimationProductCounter++;

  const roomLabel = key => WIZ_ROOMS.find(r=>r.key===key)?.label || key;

  allRooms.forEach(key => {
    const cfg = _wiz.roomConfig[key];
    if (!cfg) return;
    cfg.items.forEach((it, cfgIdx) => {
      if (!it.checked) return;
      const ref = `${key}::${cfgIdx}`;
      const w = parseFloat(it.width)||0, h = parseFloat(it.height)||0, d = parseFloat(it.depth)||0;
      const isLumpSum = !!(it.isAccessory && it.lumpSumMode);
      const mq = isLumpSum ? 1 : (parseFloat(it.manualQty)||0), mr = parseFloat(it.manualRate)||0;
      const cr = parseFloat(it.customRate)||0, cq = parseFloat(it.customQty)||0;
      let area=0, combinationRate=0, hardwareAddOn=0, channelAddOn=0, ratePerSqFt=0, materialCost=0, total=0;
      if (mr > 0) {
        // Manual rate mode (Granite/Tiles/accessories)
        ratePerSqFt=mr; area=Math.ceil(mq||0); materialCost=area*mr; total=materialCost;
      } else if (cr > 0) {
        // Customer-specific custom rate override
        ratePerSqFt = cr; combinationRate = cr;
        area = Math.ceil(cq > 0 ? cq : (w*h)/144);
        materialCost = area * cr; total = materialCost;
      } else {
        area = Math.ceil(cq > 0 ? cq : (w*h)/144);
        const r = getRate(it.plywood, it.laminate, it.hingeGrade, it.channelGrade, roomLabel(key), it.productType);
        combinationRate=r.combinationRate; hardwareAddOn=r.hardwareAddOn; channelAddOn=r.channelAddOn; ratePerSqFt=r.total;
        materialCost=area*ratePerSqFt; total=materialCost;
      }
      const handles = (it.handles||[]).join(', ');
      const notesStr = [handles?`Handles: ${handles}`:'', _wizStripHandlesNote(it.notes)].filter(Boolean).join(' | ');
      estimationProducts.push({
        id: nextId(ref),
        _wizRef: ref,
        productType: it.productType,
        roomName: roomLabel(key),
        dimensions: { width:w, height:h, depth:d },
        materials: {
          plywood: PLYWOOD_MAP[it.plywood]||it.plywood,
          laminate: LAM_MAP[it.laminate]||it.laminate,
          hardware: it.hingeGrade || 'Standard',
          hardwareCompany: '',
          plywoodCompany: '',
          channelGrade: it.channelGrade,
          handles: [...(it.handles||[])]
        },
        manualRate: mr, manualQty: mr > 0 ? mq : 0, area, ratePerSqFt,
        customRate: cr > 0 ? cr : 0,
        customQty:  cq > 0 ? cq : 0,
        ...(isLumpSum ? { lumpSum: true } : {}),
        costs: { combinationRate, hardwareAddOn, channelAddOn, materialCost, total },
        notes: notesStr
      });
    });
  });

  // Add global add-ons as products, using addonData for rate/qty if available
  const allAddons = [..._wiz.addons, ...(_wiz.customAddons||[])];
  const uniqueAddons = [...new Set(allAddons)];
  uniqueAddons.forEach(addon => {
    // A room item with the same name (e.g. Living Room 'Wall Panels') must not suppress the General add-on
    if (!estimationProducts.find(p=>p.productType===addon && p.roomName==='General')) {
      const ref = `addon::${addon}`;
      const d = (_wiz.addonData||{})[addon] || { type:'qtyrate', amount:'', qty:'', rate:'' };
      let mRate = 0, mQty = 0, mTotal = 0;
      if (d.type === 'lumpsum' && parseFloat(d.amount) > 0) {
        mRate = parseFloat(d.amount); mQty = 1; mTotal = mRate;
      } else if (parseFloat(d.qty) > 0 || parseFloat(d.rate) > 0) {
        mRate = parseFloat(d.rate)||0; mQty = parseFloat(d.qty)||0; mTotal = mRate * mQty;
      }
      estimationProducts.push({
        id: nextId(ref),
        _wizRef: ref,
        productType: addon, roomName: 'General',
        dimensions:{width:0,height:0,depth:0},
        materials:{plywood:'',laminate:'',hardware:'',hardwareCompany:'',plywoodCompany:'',handles:[]},
        manualRate:mRate, manualQty:mQty, area:mQty, ratePerSqFt:mRate,
        costs:{combinationRate:0,hardwareAddOn:0,materialCost:mTotal,total:mTotal},
        notes: mTotal > 0
          ? (d.type==='lumpsum' ? `Lump sum: \u20B9${mTotal.toLocaleString('en-IN')}` : `${mQty} \u00D7 \u20B9${mRate}`)
          : 'Dimensions/rate to be updated by admin'
      });
    }
  });

  // _wiz.roomConfig / addonData are the single source of truth for user input (dims, rates, materials).
  // Only fall back to the previous rate when the auto lookup failed (legacy/unknown material combos).
  estimationProducts.forEach(p => {
    const saved = existingProductData[p._wizRef] || existingProductData[`${p.productType}|||${p.roomName}`];
    if (!saved) return;
    if (p.manualRate === 0 && p.customRate === 0 && p.ratePerSqFt === 0 && saved.ratePerSqFt > 0) {
      p.area        = p.area > 0 ? p.area : (saved.area || 0);
      p.ratePerSqFt = saved.ratePerSqFt;
      p.costs.combinationRate = saved.costs?.combinationRate || saved.ratePerSqFt;
      p.costs.hardwareAddOn   = saved.costs?.hardwareAddOn   || 0;
      p.costs.materialCost    = p.area * saved.ratePerSqFt;
      p.costs.total           = p.costs.materialCost;
    }
  });

  // Keep the order the user arranged in Step 6; new items go to the end
  const orderOf = p => existingProductData[p._wizRef]?.order ?? Number.MAX_SAFE_INTEGER;
  estimationProducts = estimationProducts
    .map((p, i) => ({ p, i }))
    .sort((a, b) => (orderOf(a.p) - orderOf(b.p)) || (a.i - b.i))
    .map(x => x.p);
}

// ── Step 6: Summary ───────────────────────────────────────────
function _wizStep6() {
  const user      = getCurrentUser();
  const managers  = getFromStorage(STORAGE_KEYS.managers);
  const managerOpts = managers.map(m=>`<option value="${m.id}">${m.name}</option>`).join('');

  // Customer info display
  let custHTML = '';
  if (_wiz.isNewCustomer) {
    const d = _wiz.newCustomerData;
    custHTML = `<p style="color:#aaa;font-size:13px;line-height:2;">
      <strong>New Customer</strong> &mdash; ${d.name} | ${d.phone} | ${d.project}
    </p>`;
  } else {
    const c = getFromStorage(STORAGE_KEYS.customers).find(x=>x.id===_wiz.customerId);
    custHTML = c ? `<p style="color:#aaa;font-size:13px;line-height:2;">${c.name} | ${c.phone||''} | ${c.projectName||''}</p>` : '';
  }

  // Products table
  const grandTotal = estimationProducts.reduce((s,p)=>s+p.costs.total,0);

  const _PLY_S = ['MR Grade','HDHMR','BWR Grade','BWP Grade','Marine Grade','WPC'];
  const _LAM_S = ['Matte Finish','Gloss Finish','Textured Laminate','High Gloss','Acrylic','Veneer Finish'];
  const _HW_S  = ['Basic','Standard','Premium','Luxury'];
  const _CH_S  = ['Basic','Standard','Premium','Luxury'];
  const _HANDLE_S = ['Knobs','Pull Handles','Profile Handles','Concealed Handles','Recessed/Flush','Handle-less (Push)'];
  // Include the stored value so the select never silently falls back to its first option
  const _withCur = (list, v) => (v && !list.includes(v)) ? [...list, v] : list;

  const productsHTML = estimationProducts.length === 0
    ? '<p style="color:#666;font-size:13px;">No items selected. Go back to configure rooms.</p>'
    : estimationProducts.map((p,i) => {
        // ── Inline edit form for this item ──
        if (_wiz._editSummaryIdx === i) {
          const isManualMode = p.manualRate > 0;
          const hasMaterials = !!p.materials.plywood && !isManualMode;
          const curHandles   = p.materials.handles || [];
          return `<div class="wiz-summary-product" id="wiz-edit-card-${i}" style="display:block;background:#0a1a0a;border:1px solid #4CAF50;">
            <p style="color:#c19a6b;font-weight:700;margin:0 0 10px 0;font-size:13px;">&#9999; Editing: ${i+1}. ${p.productType} <span style="color:#666;">&#8212; ${p.roomName}</span></p>
            <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-bottom:10px;">
              <div><label class="wiz-label">Width (in)</label><input id="wzSumW" class="wiz-input" type="number" step="0.5" min="0" value="${p.dimensions.width||''}" placeholder="e.g. 96"></div>
              <div><label class="wiz-label">Height (in)</label><input id="wzSumH" class="wiz-input" type="number" step="0.5" min="0" value="${p.dimensions.height||''}" placeholder="e.g. 84"></div>
              <div><label class="wiz-label">Depth (in)</label><input id="wzSumD" class="wiz-input" type="number" step="0.5" min="0" value="${p.dimensions.depth||''}" placeholder="e.g. 24"></div>
            </div>
            ${isManualMode ? `
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px;">
              <div><label class="wiz-label">Qty / Measurement</label><input id="wzSumMQ" class="wiz-input" type="number" step="any" min="0" value="${p.manualQty||''}"></div>
              <div><label class="wiz-label">Rate per unit (&#x20B9;)</label><input id="wzSumMR" class="wiz-input" type="number" min="0" step="any" value="${p.manualRate||''}"></div>
            </div>` : `
            <input type="hidden" id="wzSumMQ" value=""><input type="hidden" id="wzSumMR" value="0">
            ${hasMaterials ? `
            <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-bottom:10px;">
              <div><label class="wiz-label">Plywood</label><select id="wzSumPly" class="wiz-input">${_withCur(_PLY_S, p.materials.plywood).map(v=>`<option value="${v}"${p.materials.plywood===v?' selected':''}>${v}</option>`).join('')}</select></div>
              <div><label class="wiz-label">Laminate</label><select id="wzSumLam" class="wiz-input">${_withCur(_LAM_S, p.materials.laminate).map(v=>`<option value="${v}"${p.materials.laminate===v?' selected':''}>${v}</option>`).join('')}</select></div>
              <div><label class="wiz-label">Hinge Grade</label><select id="wzSumHw" class="wiz-input">${_withCur(_HW_S, p.materials.hardware || 'Standard').map(v=>`<option value="${v}"${(p.materials.hardware || 'Standard')===v?' selected':''}>${v}</option>`).join('')}</select></div>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px;">
              <div><label class="wiz-label">Channel Grade</label><select id="wzSumCh" class="wiz-input">${_withCur(_CH_S, p.materials.channelGrade || 'Standard').map(v=>`<option value="${v}"${(p.materials.channelGrade||'Standard')===v?' selected':''}>${v}</option>`).join('')}</select></div>
              <div><label class="wiz-label">Handle Type</label><select id="wzSumHandle" class="wiz-input"><option value="">-- No change --</option>${_HANDLE_S.map(v=>`<option value="${v}"${curHandles.includes(v)?' selected':''}>${v}</option>`).join('')}</select></div>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px;">
              <div><label class="wiz-label">Custom Rate &#x20B9;/sq.ft <span style="color:#555;font-size:10px;">(blank = auto)</span></label><input id="wzSumCR" class="wiz-input" type="number" min="0" step="any" value="${p.customRate||''}" placeholder="Override rate"></div>
              <div><label class="wiz-label">Custom Qty <span style="color:#555;font-size:10px;">(blank = auto)</span></label><input id="wzSumCQ" class="wiz-input" type="number" min="0" step="any" value="${p.customQty||''}" placeholder="Override qty"></div>
            </div>` : ''}`}
            <div style="margin-bottom:10px;">
              <label class="wiz-label">Notes</label>
              <input id="wzSumNotes" class="wiz-input" placeholder="Special notes for this product..." value="${(p.notes||'').replace(/"/g,'&quot;')}">
            </div>
            <div style="display:flex;gap:6px;margin-top:8px;">
              <button onclick="_wizSaveSummaryItem(${i})" style="flex:1;background:#4CAF50;color:#fff;border:none;padding:9px;border-radius:6px;cursor:pointer;font-size:12px;font-weight:700;"><i class="fas fa-save"></i> Save Changes</button>
              <button onclick="_wizCancelSummaryEdit(${i})" style="background:#444;color:#aaa;border:none;padding:9px 16px;border-radius:6px;cursor:pointer;font-size:12px;">Cancel</button>
            </div>
          </div>`;
        }
        // ── Regular read-only card ──
        const dimStr  = (p.dimensions.width||p.dimensions.height) ? `${p.dimensions.width}"×${p.dimensions.height}"×${p.dimensions.depth}"` : '—';
        const areaStr = p.manualRate>0 ? `Qty: ${p.manualQty}` : `${p.area.toFixed(2)} sq.ft`;
        const matStr  = p.materials.plywood ? `${p.materials.plywood} + ${p.materials.laminate}` : '—';
        return `
        <div class="wiz-summary-product" id="wiz-summary-card-${i}">
          <div style="flex:1;">
            <p style="color:#c19a6b;font-weight:700;margin:0 0 4px 0;font-size:13px;">${i+1}. ${p.productType} <span style="color:#666;font-weight:400;">— ${p.roomName}</span></p>
            <p style="color:#888;font-size:11px;margin:0;">
              ${dimStr} | ${areaStr}
              ${p.ratePerSqFt>0?` | ₹${p.ratePerSqFt}/sq.ft`:''}
              ${p.customRate>0?` <span style="color:#2196F3;">[Custom Rate]</span>`:''}
              ${matStr!=='—'?` | ${matStr}`:''}
              ${p.materials.hardware?' | Hinges: '+p.materials.hardware:''}
              ${p.materials.channelGrade?' | Ch: '+p.materials.channelGrade:''}
              ${p.notes?` | ${p.notes}`:''}
            </p>
          </div>
          <div style="text-align:right;margin-left:12px;">
            <p style="color:${p.costs.total>0?'#4CAF50':'#888'};font-weight:700;font-size:14px;margin:0;">${p.costs.total>0?'₹'+p.costs.total.toLocaleString('en-IN'):'TBD'}</p>
            <div style="display:flex;gap:3px;justify-content:flex-end;margin-top:4px;">
              <button onclick="_wizMoveProduct(${i}, -1)" ${i===0?'disabled':''} title="Move Up" style="background:${i===0?'#333':'#607D8B'};color:#fff;border:none;padding:4px 7px;border-radius:4px;cursor:${i===0?'default':'pointer'};font-size:10px;">▲</button>
              <button onclick="_wizMoveProduct(${i}, 1)" ${i===estimationProducts.length-1?'disabled':''} title="Move Down" style="background:${i===estimationProducts.length-1?'#333':'#607D8B'};color:#fff;border:none;padding:4px 7px;border-radius:4px;cursor:${i===estimationProducts.length-1?'default':'pointer'};font-size:10px;">▼</button>
              <button onclick="_wizEditSummaryItem(${i})" style="background:#2196F3;color:#fff;border:none;padding:4px 9px;border-radius:4px;cursor:pointer;font-size:10px;"><i class="fas fa-pencil-alt"></i> Edit</button>
              <button onclick="_wizRemoveSummaryItem(${i})" style="background:#f44336;color:#fff;border:none;padding:4px 8px;border-radius:4px;cursor:pointer;font-size:10px;"><i class="fas fa-trash"></i></button>
            </div>
          </div>
        </div>`;
      }).join('');

  return `
  <div class="wiz-card">
    <p class="wiz-title"><i class="fas fa-clipboard-check"></i> Summary</p>
    <p class="wiz-sub">Review all items, set dimensions, then save the estimate</p>

    <div style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:14px;">
      <div style="flex:1;background:#111;border-radius:8px;padding:10px;">
        <p style="font-size:11px;color:#666;margin:0;">Customer</p>
        ${custHTML}
      </div>
      <div style="background:#111;border-radius:8px;padding:10px;text-align:center;">
        <p style="font-size:11px;color:#666;margin:0;">Property</p>
        <p style="font-size:16px;font-weight:700;color:#c19a6b;margin:4px 0 0 0;">${_wiz.property==='Custom'?_wiz.customPropertyText:_wiz.property}</p>
      </div>
      <div style="background:#111;border-radius:8px;padding:10px;text-align:center;">
        <p style="font-size:11px;color:#666;margin:0;">Items</p>
        <p style="font-size:16px;font-weight:700;color:#fff;margin:4px 0 0 0;">${estimationProducts.length}</p>
      </div>
    </div>

    <div id="wiz-summary-scroll" style="max-height:340px;overflow-y:auto;margin-bottom:14px;">${productsHTML}</div>

    <div style="background:#1a1209;border:1px solid #c19a6b44;border-radius:8px;padding:12px;display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
      <span style="color:#c19a6b;font-size:15px;font-weight:700;"><i class="fas fa-receipt"></i> Grand Total</span>
      <span style="color:#fff;font-size:22px;font-weight:800;">${grandTotal>0?'₹'+grandTotal.toLocaleString('en-IN'):'TBD (update dimensions)'}</span>
    </div>

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px;">
      <div>
        <label class="wiz-label">Status</label>
        <select id="wiz_status" class="wiz-input">
          ${['Draft','Pending','Follow Up','Approved','Rejected','NA', ...(_wiz.savedStatus === 'Completed' ? ['Completed'] : [])].map(s=>'<option value="'+s+'"'+((_wiz.savedStatus||'Draft')===s?' selected':'')+'>'+s+'</option>').join('')}
        </select>
      </div>
      ${_wiz.isNewCustomer && user.role==='admin' ? `
      <div>
        <label class="wiz-label">Assign Manager</label>
        <select id="wiz_mgr_final" class="wiz-input"><option value="">-- None --</option>${managerOpts}</select>
      </div>` : '<div></div>'}
    </div>
    <div>
      <label class="wiz-label">Notes (optional)</label>
      <textarea id="wiz_notes" class="wiz-notes-area" placeholder="Additional notes for this estimate...">${_wiz.savedNotes||''}</textarea>
    </div>
  </div>
  <div class="wiz-btn-row">
    <button class="wiz-btn wiz-btn-ghost" onclick="_wizBack()"><i class="fas fa-arrow-left"></i> Back</button>
    <button class="wiz-btn wiz-btn-primary" onclick="_wizSave()"><i class="fas fa-save"></i> Save Estimate</button>
  </div>`;
}

// Enter inline edit mode for a summary item (replaces prompt-based approach)
function _wizEditSummaryItem(idx) {
  _wiz.savedStatus = document.getElementById('wiz_status')?.value || _wiz.savedStatus || 'Draft';
  _wiz.savedNotes  = document.getElementById('wiz_notes')?.value  || _wiz.savedNotes  || '';
  _wiz._editSummaryIdx = idx;
  _wizRender();
  requestAnimationFrame(() => {
    const card = document.getElementById('wiz-edit-card-' + idx);
    if (card) card.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  });
}

function _wizCancelSummaryEdit(idx) {
  _wiz.savedStatus = document.getElementById('wiz_status')?.value || _wiz.savedStatus || 'Draft';
  _wiz.savedNotes  = document.getElementById('wiz_notes')?.value  || _wiz.savedNotes  || '';
  const restoreIdx = (idx !== undefined) ? idx : _wiz._editSummaryIdx;
  _wiz._editSummaryIdx = null;
  _wizRender();
  _wizScrollToSummaryItem(restoreIdx);
}

function _wizSaveSummaryItem(idx) {
  _wiz.savedStatus = document.getElementById('wiz_status')?.value || _wiz.savedStatus || 'Draft';
  _wiz.savedNotes  = document.getElementById('wiz_notes')?.value  || _wiz.savedNotes  || '';
  const p = estimationProducts[idx];
  if (!p) return;
  const w = parseFloat(document.getElementById('wzSumW')?.value) || 0;
  const h = parseFloat(document.getElementById('wzSumH')?.value) || 0;
  const d = parseFloat(document.getElementById('wzSumD')?.value) || 0;
  p.dimensions = { width: w, height: h, depth: d };
  const mr  = parseFloat(document.getElementById('wzSumMR')?.value)  || 0;
  const mq  = parseFloat(document.getElementById('wzSumMQ')?.value)  || 0;
  const cr  = parseFloat(document.getElementById('wzSumCR')?.value)  || 0;
  const cq  = parseFloat(document.getElementById('wzSumCQ')?.value)  || 0;
  const notesVal = document.getElementById('wzSumNotes')?.value || '';
  p.notes = notesVal;
  if (mr > 0) {
    p.manualRate = mr; p.manualQty = mq; p.ratePerSqFt = mr;
    p.costs.materialCost = mq * mr; p.costs.total = p.costs.materialCost; p.area = mq;
  } else {
    const plywood     = document.getElementById('wzSumPly')?.value    || p.materials.plywood;
    const laminate    = document.getElementById('wzSumLam')?.value    || p.materials.laminate;
    const hardware    = document.getElementById('wzSumHw')?.value     || p.materials.hardware || 'Standard';
    const channelGr   = document.getElementById('wzSumCh')?.value     || p.materials.channelGrade || 'Standard';
    const handleSel   = document.getElementById('wzSumHandle')?.value || '';
    if (cr > 0) {
      // Custom rate override
      const area = Math.ceil(cq > 0 ? cq : (w * h) / 144);
      p.customRate = cr;
      p.customQty  = cq;
      p.ratePerSqFt = cr;
      p.area = area;
      p.costs.combinationRate = cr; p.costs.hardwareAddOn = 0; p.costs.channelAddOn = 0;
      p.costs.materialCost = area * cr; p.costs.total = p.costs.materialCost;
    } else {
      const r = _estAutoRate(plywood, laminate, hardware, channelGr, p.roomName, p.productType);
      let cRate = r.combinationRate;
      // Unknown plywood/laminate combo: keep the previously saved combination rate instead of zeroing the cost
      if (!r.found && p.costs.combinationRate > 0) cRate = p.costs.combinationRate;
      p.ratePerSqFt = cRate + r.hardwareAddOn + r.channelAddOn;
      p.costs.combinationRate = cRate; p.costs.hardwareAddOn = r.hardwareAddOn; p.costs.channelAddOn = r.channelAddOn;
      p.area = Math.ceil((cq > 0) ? cq : (w * h) / 144);
      p.costs.materialCost = p.area * p.ratePerSqFt;
      p.costs.total = p.costs.materialCost;
      p.customRate = 0;
      p.customQty  = cq > 0 ? cq : 0;
    }
    const newHandles = handleSel ? [handleSel] : (p.materials.handles || []);
    p.materials = { ...p.materials, plywood, laminate, hardware, channelGrade: channelGr, handles: newHandles };
    p.manualRate = 0; p.manualQty = 0;
  }

  // ── Sync changes back into _wiz state so Back navigation / rebuild preserves them ──
  const ref = _wizCfgRef(p);
  if (ref?.addon) {
    if (!_wiz.addonData) _wiz.addonData = {};
    const prevType = _wiz.addonData[ref.addon]?.type;
    _wiz.addonData[ref.addon] = (prevType === 'lumpsum' && p.manualQty === 1)
      ? { type: 'lumpsum', amount: String(p.manualRate || ''), qty: '', rate: '' }
      : { type: 'qtyrate', amount: '', qty: String(p.manualQty || ''), rate: String(p.manualRate || '') };
  } else if (ref?.item) {
    const cfgItem = ref.item;
    cfgItem.width  = p.dimensions.width  || '';
    cfgItem.height = p.dimensions.height || '';
    cfgItem.depth  = p.dimensions.depth  || '';
    cfgItem.notes  = _wizStripHandlesNote(p.notes);
    if (p.manualRate > 0) {
      cfgItem.manualRate   = String(p.manualRate);
      cfgItem.manualQty    = cfgItem.lumpSumMode ? '' : String(p.manualQty || '');
      if (!cfgItem.isAccessory) cfgItem.isManualRate = true;
      cfgItem.customRate   = '';
      cfgItem.customQty    = '';
    } else {
      cfgItem.manualRate   = '';
      cfgItem.manualQty    = '';
      cfgItem.customRate   = p.customRate > 0 ? String(p.customRate) : '';
      cfgItem.customQty    = p.customQty  > 0 ? String(p.customQty)  : '';
      if (p.materials.plywood) {
        cfgItem.plywood  = WIZ_KEY_TO_PLY[p.materials.plywood]  || p.materials.plywood;
        cfgItem.laminate = WIZ_KEY_TO_LAM[p.materials.laminate] || p.materials.laminate;
      }
      cfgItem.hingeGrade   = p.materials.hardware     || cfgItem.hingeGrade;
      cfgItem.channelGrade = p.materials.channelGrade || cfgItem.channelGrade;
      cfgItem.handles      = [...(p.materials.handles || [])];
    }
  }

  _wiz._editSummaryIdx = null;
  _wizRender();
  _wizScrollToSummaryItem(idx);
}

function _wizScrollToSummaryItem(idx) {
  if (idx == null) return;
  requestAnimationFrame(() => {
    const container = document.getElementById('wiz-summary-scroll');
    if (!container) return;
    const cards = container.querySelectorAll('.wiz-summary-product');
    const card = cards[idx] || cards[Math.min(Math.max(idx, 0), cards.length - 1)];
    if (card) container.scrollTop = card.offsetTop;
  });
}

function _wizRemoveSummaryItem(idx) {
  if (confirm(`Remove "${estimationProducts[idx]?.productType}"?`)) {
    _wiz.savedStatus = document.getElementById('wiz_status')?.value || _wiz.savedStatus || 'Draft';
    _wiz.savedNotes  = document.getElementById('wiz_notes')?.value  || _wiz.savedNotes  || '';
    _wiz._editSummaryIdx = null;
    // Also drop it from wizard state, otherwise Back → Next would re-add the removed item
    const ref = _wizCfgRef(estimationProducts[idx]);
    if (ref?.addon) {
      _wiz.addons = _wiz.addons.filter(x => x !== ref.addon);
      _wiz.customAddons = (_wiz.customAddons || []).filter(x => x !== ref.addon);
    } else if (ref?.item) {
      ref.item.checked = false;
    }
    estimationProducts.splice(idx, 1);
    _wizRender();
  }
}

function _wizMoveProduct(idx, dir) {
  const newIdx = idx + dir;
  if (newIdx < 0 || newIdx >= estimationProducts.length) return;
  _wiz.savedStatus = document.getElementById('wiz_status')?.value || _wiz.savedStatus || 'Draft';
  _wiz.savedNotes  = document.getElementById('wiz_notes')?.value  || _wiz.savedNotes  || '';
  [estimationProducts[idx], estimationProducts[newIdx]] = [estimationProducts[newIdx], estimationProducts[idx]];
  _wizRender();
  _wizScrollToSummaryItem(newIdx);
}

// ── Save the estimate ─────────────────────────────────────────
function _wizSave() {
  // Auto-commit any open inline product edit before saving the estimate
  if (_wiz._editSummaryIdx !== null) {
    _wizSaveSummaryItem(_wiz._editSummaryIdx);
    // _wizSaveSummaryItem updates estimationProducts, clears _editSummaryIdx, and re-renders.
    // Continue below — _wiz state is preserved and DOM is refreshed.
  }

  // Route to update flow when editing an existing estimate
  if (_wiz.isEditMode) { _wizUpdate(); return; }

  const user = getCurrentUser();
  _wiz.savedNotes = (document.getElementById('wiz_notes')?.value||'').trim();
  const status    = document.getElementById('wiz_status')?.value || 'Draft';

  if (estimationProducts.length === 0) { alert('Please configure at least one room item.'); return; }

  let customerId;

  if (_wiz.isNewCustomer) {
    const d = _wiz.newCustomerData;
    const managerId = document.getElementById('wiz_mgr_final')?.value || d.managerId || '';
    const managers  = getFromStorage(STORAGE_KEYS.managers);
    const manager   = managers.find(m=>m.id==managerId);
    const newCust   = {
      id: Date.now(),
      name: d.name, email:'NA', password:'NA', phone: d.phone,
      projectName: d.project, flatNumber: d.flat||'NA',
      projectStatus: d.status||'Draft',
      startedDate:'', endDate:'',
      managerId, managerName: manager?.name||''
    };
    const customers = getFromStorage(STORAGE_KEYS.customers);
    customers.push(newCust);
    saveToStorage(STORAGE_KEYS.customers, customers);
    customerId = newCust.id;
  } else {
    customerId = _wiz.customerId;
  }

  const grandTotal   = estimationProducts.reduce((s,p)=>s+p.costs.total,0);
  const allEstimates = getFromStorage(STORAGE_KEYS.estimates);
  const revisionNumber = _nextEstimateRevision(allEstimates, { customerId });

  const estimate = {
    id: Date.now(),
    customerId,
    revisionNumber,
    property: _wiz.property === 'Custom' ? (_wiz.customPropertyText||'Custom') : _wiz.property,
    date: new Date().toLocaleDateString('en-IN'),
    total: grandTotal.toFixed(2),
    status,
    notes: _wiz.savedNotes,
    lastModified: new Date().toISOString(),
    roomMaterials: JSON.parse(JSON.stringify(_wiz.roomMaterials || {})),
    products: _wizProductsForSave()
  };

  allEstimates.push(estimate);
  saveToStorage(STORAGE_KEYS.estimates, allEstimates);
  _syncCustomerStatusFromEstimates(estimate, allEstimates);

  window._modalUnsavedChanges = false;
  closeModal();
  loadEstimates();
  if (typeof loadCustomers === 'function') loadCustomers();
  if (typeof loadDashboardData === 'function') loadDashboardData();

  alert(`✅ Estimate saved!\n\nCustomer: ${customerId}\nRevision: #${revisionNumber}\nItems: ${estimationProducts.length}\nTotal: ₹${grandTotal.toLocaleString('en-IN')}\n\nNote: Items marked "TBD" need dimensions updated.`);

  estimationProducts = [];
  estimationProductCounter = 1;
  editingProductId = null;
  _wizReset();
}

// ── Back navigation ───────────────────────────────────────────
function _wizBack() {
  if (_wiz.step === 6) {
    _wiz.savedNotes      = document.getElementById('wiz_notes')?.value  || _wiz.savedNotes  || '';
    _wiz.savedStatus     = document.getElementById('wiz_status')?.value || _wiz.savedStatus || 'Draft';
    _wiz._editSummaryIdx = null;  // cancel any inline edit before navigating away
  }
  if (_wiz.step > 1) { _wiz.step--; _wizRender(); }
}

// Handle Room Name select change (kept for backward compat)
function handleCalcRoomNameChange() {
  const sel = document.getElementById('calcRoomNameSelect');
  const custom = document.getElementById('calcRoomNameCustom');
  const hidden = document.getElementById('calcRoomName');
  if (!sel || !custom || !hidden) return;
  if (sel.value === '__custom__') {
    custom.style.display = 'block';
    custom.focus();
    hidden.value = custom.value || '';
  } else {
    custom.style.display = 'none';
    hidden.value = sel.value;
    updateCalcProductTilesForRoom(sel.value);
  }
}

// Dynamically rebuild product-type tiles when room changes in editEstimate form
function updateCalcProductTilesForRoom(roomName) {
  const container = document.getElementById('calcProductTilesContainer');
  if (!container) return;
  const products = (_EDIT_ROOM_PRODUCTS || {})[roomName] || _EDIT_ROOM_PRODUCTS_DEFAULT;
  const hidden = document.getElementById('calcProductType');
  // If current product is not in new room list, reset to first product
  if (hidden && !products.includes(hidden.value)) hidden.value = products[0];
  const currentVal = hidden ? hidden.value : products[0];
  container.innerHTML = products.map(p =>
    `<div class="calc-tile${p === currentVal ? ' selected' : ''}" data-group="calcProductType" data-value="${p}" onclick="selectCalcTile('calcProductType','${p}')">${p}</div>`
  ).join('') +
    `<input type="text" id="calcProductTypeManual" placeholder="Or enter custom product type" style="padding:8px; border:1px solid #333; background:#1a1a1a; color:#fff; border-radius:4px; flex:1; min-width:200px; font-size:13px;" oninput="document.getElementById('calcProductType').value = this.value; document.querySelectorAll('[data-group=calcProductType]').forEach(t => t.classList.remove('selected'));">`;
  if (hidden) hidden.value = currentVal;
  calculateProductCost();
}

// Re-populate vpCalcProductType options based on current vpCalcRoomName
function _vpUpdateProductTypeOptions() {
  const roomName = (document.getElementById('vpCalcRoomName')?.value || '').trim();
  const sel = document.getElementById('vpCalcProductType');
  if (!sel) return;
  const products = (_EDIT_ROOM_PRODUCTS || {})[roomName] || _EDIT_ROOM_PRODUCTS_DEFAULT;
  const currentVal = sel.value;
  const allOpts = [...new Set([...products, ...(currentVal && !products.includes(currentVal) ? [currentVal] : [])])];
  sel.innerHTML = allOpts.map(v =>
    `<option value="${v}" ${v === currentVal ? 'selected' : ''}>${v}</option>`
  ).join('');
  vpRecalc();
}

// Safe cancel for editProductFromView — warns if unsaved changes exist
function _vpSafeCancel(estimateIndex) {
  if (window._modalUnsavedChanges) {
    if (!confirm('Discard changes and go back?')) return;
    window._modalUnsavedChanges = false;
  }
  viewEstimate(estimateIndex);
}

// Select a Room Name tile (tile-based approach)
function selectRoomTile(value) {
  document.querySelectorAll('.calc-tile[data-group="calcRoomName"]').forEach(t => t.classList.remove('selected'));
  const tile = document.querySelector('.calc-tile[data-group="calcRoomName"][data-value="' + value + '"]');
  if (tile) tile.classList.add('selected');
  const hidden = document.getElementById('calcRoomName');
  const customInput = document.getElementById('calcRoomNameCustom');
  if (value === '__custom__') {
    if (customInput) { customInput.style.display = 'block'; customInput.focus(); }
    if (hidden) hidden.value = customInput ? customInput.value : '';
  } else {
    if (customInput) customInput.style.display = 'none';
    if (hidden) hidden.value = value;
  }
}

// Handle Product Type select change (show/hide custom input)
function handleCalcProductTypeChange() {
  const sel = document.getElementById('calcProductTypeSelect');
  const custom = document.getElementById('calcProductTypeCustom');
  const hidden = document.getElementById('calcProductType');
  if (!sel || !custom || !hidden) return;
  if (sel.value === '__custom__') {
    custom.style.display = 'block';
    custom.focus();
    hidden.value = custom.value || '';
  } else {
    custom.style.display = 'none';
    hidden.value = sel.value;
  }
}

// Select a clickable tile and update hidden input
function selectCalcTile(group, value) {
  document.querySelectorAll('.calc-tile[data-group="' + group + '"]').forEach(t => t.classList.remove('selected'));
  const tile = document.querySelector('.calc-tile[data-group="' + group + '"][data-value="' + value + '"]');
  if (tile) tile.classList.add('selected');
  const input = document.getElementById(group);
  if (input) input.value = value;
  calculateProductCost();
}

// Calculate product cost in real-time
function calculateProductCost() {
  const width = parseFloat(document.getElementById('calcWidth').value) || 0;
  const height = parseFloat(document.getElementById('calcHeight').value) || 0;
  const plywood = document.getElementById('calcPlywood').value;
  const laminate = document.getElementById('calcLaminate').value;
  const hardware = document.getElementById('calcHardware').value;
  const manualRateEl = document.getElementById('calcManualRate');
  const manualRate = manualRateEl ? (parseFloat(manualRateEl.value) || 0) : 0;
  const manualQtyEl = document.getElementById('calcManualQty');
  const manualQty = manualQtyEl ? (parseFloat(manualQtyEl.value) || 0) : 0;

  // Calculate area (convert inches to square feet: width_in * height_in / 144)
  const area = (width * height) / 144;

  let totalRatePerSqFt, materialCost, totalCost, areaLabel;

  if (manualRate > 0) {
    // Manual mode: cost = Qty * Rate
    totalRatePerSqFt = manualRate;
    materialCost = manualQty * manualRate;
    totalCost = materialCost;
    areaLabel = 'Qty: ' + manualQty;
  } else {
    // Get custom pricing configuration
    const pricingConfig = (typeof getPricingConfiguration === 'function') ? getPricingConfiguration() : null;
    const roomName   = document.getElementById('calcRoomName')?.value || '';
    const productType = document.getElementById('calcProductType')?.value || '';

    // Check item override first
    let combinationRate = 0;
    const overrideRate = pricingConfig?.itemOverrides?.[`${roomName}||${productType}`];
    if (overrideRate !== undefined && overrideRate > 0) {
      combinationRate = overrideRate;
      totalRatePerSqFt = combinationRate;
    } else {
      if (pricingConfig && pricingConfig.combinationRates[plywood] && pricingConfig.combinationRates[plywood][laminate] !== undefined) {
        combinationRate = pricingConfig.combinationRates[plywood][laminate];
      } else if (COMBINATION_RATES[plywood] && COMBINATION_RATES[plywood][laminate]) {
        combinationRate = COMBINATION_RATES[plywood][laminate];
      }
      // Get hardware add-on per sq.ft - check custom config first
      let hardwareAddOn = 0;
      if (pricingConfig && pricingConfig.hardwareRates[hardware] !== undefined) {
        hardwareAddOn = pricingConfig.hardwareRates[hardware];
      } else {
        hardwareAddOn = HARDWARE_RATES[hardware] || 0;
      }
      totalRatePerSqFt = combinationRate + hardwareAddOn;
    }
    materialCost = area * totalRatePerSqFt;
    totalCost = materialCost;
    areaLabel = area.toFixed(2) + ' sq.ft';
  }

  // Update display
  document.getElementById('calcDisplayArea').textContent = areaLabel;
  document.getElementById('calcDisplayRate').textContent = '₹' + totalRatePerSqFt.toLocaleString('en-IN') + (manualRate > 0 ? '/unit' : '/sq.ft');
  document.getElementById('calcDisplayMaterialCost').textContent = '₹' + materialCost.toLocaleString('en-IN');
  document.getElementById('calcDisplayTotal').textContent = '₹' + totalCost.toLocaleString('en-IN');
}

// Add product to estimation list
function addProductToEstimate() {
  const productType = document.getElementById('calcProductType').value;
  const roomName = document.getElementById('calcRoomName').value || 'Not specified';
  const width = parseFloat(document.getElementById('calcWidth').value) || 0;
  const height = parseFloat(document.getElementById('calcHeight').value) || 0;
  const depth = parseFloat(document.getElementById('calcDepth').value) || 0;
  const plywood = document.getElementById('calcPlywood').value;
  const laminate = document.getElementById('calcLaminate').value;
  const hardware = document.getElementById('calcHardware').value;
  const hardwareCompanyEl = document.getElementById('calcHardwareCompany');
  const hardwareCompany = hardwareCompanyEl ? hardwareCompanyEl.value.trim() : '';
  const plywoodCompanyEl = document.getElementById('calcPlywoodCompany');
  const plywoodCompany = plywoodCompanyEl ? plywoodCompanyEl.value.trim() : '';
  
  const manualRateEl = document.getElementById('calcManualRate');
  const manualRate = manualRateEl ? (parseFloat(manualRateEl.value) || 0) : 0;
  const manualQtyEl = document.getElementById('calcManualQty');
  const manualQty = manualQtyEl ? (parseFloat(manualQtyEl.value) || 0) : 0;

  if (manualRate > 0) {
    if (manualQty === 0) {
      alert('Please enter Manual Qty!');
      return;
    }
  } else {
    if (width === 0 || height === 0) {
      alert('Please enter width and height!');
      return;
    }
  }

  // Calculate area and costs (convert inches to square feet)
  const area = (width * height) / 144;

  let totalRatePerSqFt, materialCost, combinationRate, hardwareAddOn;

  if (manualRate > 0) {
    // Manual mode: cost = Qty * Rate
    totalRatePerSqFt = manualRate;
    materialCost = manualQty * manualRate;
    combinationRate = 0;
    hardwareAddOn = 0;
  } else {
    // Get custom pricing configuration
    const pricingConfig = (typeof getPricingConfiguration === 'function') ? getPricingConfiguration() : null;
    
    // Get combination rate - check custom config first
    combinationRate = 0;
    if (pricingConfig && pricingConfig.combinationRates[plywood] && pricingConfig.combinationRates[plywood][laminate] !== undefined) {
      combinationRate = pricingConfig.combinationRates[plywood][laminate];
    } else if (COMBINATION_RATES[plywood] && COMBINATION_RATES[plywood][laminate]) {
      combinationRate = COMBINATION_RATES[plywood][laminate];
    }
    
    // Get hardware add-on - check custom config first
    if (pricingConfig && pricingConfig.hardwareRates[hardware] !== undefined) {
      hardwareAddOn = pricingConfig.hardwareRates[hardware];
    } else {
      hardwareAddOn = HARDWARE_RATES[hardware] || 0;
    }
    
    totalRatePerSqFt = combinationRate + hardwareAddOn;
    materialCost = area * totalRatePerSqFt;
  }
  const totalCost = materialCost;
  
  // Check if editing existing product or adding new
  if (editingProductId !== null) {
    // Update existing product
    const productIndex = estimationProducts.findIndex(p => p.id === editingProductId);
    if (productIndex !== -1) {
      estimationProducts[productIndex] = {
        id: editingProductId, // Keep the same ID
        productType,
        roomName,
        dimensions: { width, height, depth },
        materials: { plywood, laminate, hardware, hardwareCompany, plywoodCompany },
        manualRate,
        manualQty,
        area,
        ratePerSqFt: totalRatePerSqFt,
        costs: {
          combinationRate: combinationRate,
          hardwareAddOn: hardwareAddOn,
          materialCost: materialCost,
          total: totalCost
        }
      };
      console.log(`[addProductToEstimate] Updated product #${editingProductId}`);
    }
    editingProductId = null; // Reset after updating
  } else {
    // Add new product
    const product = {
      id: estimationProductCounter++,
      productType,
      roomName,
      dimensions: { width, height, depth },
      materials: { plywood, laminate, hardware, hardwareCompany, plywoodCompany },
      manualRate,
      manualQty,
      area,
      ratePerSqFt: totalRatePerSqFt,
      costs: {
        combinationRate: combinationRate,
        hardwareAddOn: hardwareAddOn,
        materialCost: materialCost,
        total: totalCost
      }
    };
    estimationProducts.push(product);
    console.log(`[addProductToEstimate] Added new product #${product.id}`);
  }
  
  // Update UI
  renderEstimationProducts();
  
  // Update button text back to "Add"
  updateAddProductButton();
  
  // Clear form
  const rnSel = document.getElementById('calcRoomNameSelect');
  if (rnSel) rnSel.value = 'Kitchen';
  const rnCust = document.getElementById('calcRoomNameCustom');
  if (rnCust) { rnCust.style.display = 'none'; rnCust.value = ''; }
  const rnHid = document.getElementById('calcRoomName');
  if (rnHid) rnHid.value = 'Kitchen';
  document.getElementById('calcWidth').value = '';
  document.getElementById('calcHeight').value = '';
  document.getElementById('calcDepth').value = '';
  const mqEl = document.getElementById('calcManualQty');
  if (mqEl) mqEl.value = '';
  const mrEl = document.getElementById('calcManualRate');
  if (mrEl) mrEl.value = '';
  const hcEl = document.getElementById('calcHardwareCompany');
  if (hcEl) hcEl.value = '';
  const pcEl = document.getElementById('calcPlywoodCompany');
  if (pcEl) pcEl.value = '';
  
  // Reset displays
  document.getElementById('calcDisplayArea').textContent = '0 sq.ft';
  document.getElementById('calcDisplayRate').textContent = '₹0/sq.ft';
  document.getElementById('calcDisplayMaterialCost').textContent = '₹0';
  document.getElementById('calcDisplayTotal').textContent = '₹0';
}

// Render all added products
function renderEstimationProducts() {
  console.log('[renderEstimationProducts] Called with', estimationProducts.length, 'products');
  
  const container = document.getElementById('estimationProductsContainer');
  const listDiv = document.getElementById('estimationProductsList');
  
  if (!container) {
    console.error('[renderEstimationProducts] Container not found!');
    return;
  }
  if (!listDiv) {
    console.error('[renderEstimationProducts] List div not found!');
    return;
  }
  
  if (estimationProducts.length === 0) {
    listDiv.style.display = 'none';
    console.log('[renderEstimationProducts] No products to display');
    return;
  }
  
  listDiv.style.display = 'block';
  console.log('[renderEstimationProducts] Rendering', estimationProducts.length, 'products');
  
  container.innerHTML = estimationProducts.map((p, idx) => {
    const displayAreaOrQty = (p.manualQty && p.manualQty > 0)
      ? `Qty: ${p.manualQty}`
      : `${p.area.toFixed(2)} sq.ft`;
    const displayRate = (p.manualRate && p.manualRate > 0)
      ? `₹${p.ratePerSqFt}/unit`
      : `₹${p.ratePerSqFt}/sq.ft`;
    const isFirst = idx === 0;
    const isLast  = idx === estimationProducts.length - 1;
    return `
    <div style="background:#1a1a1a; padding:12px; border-radius:6px; margin-bottom:10px; border-left:4px solid #c19a6b;">
      <div style="display:flex; justify-content:space-between; align-items:start;">
        <div style="flex:1;">
          <p style="color:#c19a6b; font-weight:600; margin:0 0 5px 0; font-size:14px;">
            ${idx + 1}. ${p.productType} - ${p.roomName}
          </p>
          <p style="color:#888; font-size:12px; margin:0; line-height:1.5;">
            <strong>Size:</strong> ${p.dimensions.width}" × ${p.dimensions.height}" × ${p.dimensions.depth}" |
            <strong>Area/Qty:</strong> ${displayAreaOrQty} |
            <strong>Rate:</strong> ${displayRate}<br>
            <strong>Materials:</strong> ${p.materials.plywood}${p.materials.plywoodCompany ? ' (' + p.materials.plywoodCompany + ')' : ''} + ${p.materials.laminate} + ${p.materials.hardware} Hardware${p.materials.hardwareCompany ? ' (' + p.materials.hardwareCompany + ')' : ''}
          </p>
        </div>
        <div style="text-align:right; margin-left:15px;">
          <p style="color:#4CAF50; font-size:16px; font-weight:600; margin:0;">₹${p.costs.total.toLocaleString('en-IN')}</p>
          <div style="display:flex; gap:4px; margin-top:5px; flex-wrap:wrap; justify-content:flex-end;">
            <button type="button" onclick="moveProductUp(${p.id})" ${isFirst ? 'disabled' : ''}
              style="background:${isFirst ? '#444' : '#7B1FA2'}; color:#fff; border:none; padding:4px 7px; border-radius:4px; cursor:${isFirst ? 'default' : 'pointer'}; font-size:11px; opacity:${isFirst ? '0.4' : '1'};"
              title="Move Up"><i class="fas fa-arrow-up"></i></button>
            <button type="button" onclick="moveProductDown(${p.id})" ${isLast ? 'disabled' : ''}
              style="background:${isLast ? '#444' : '#7B1FA2'}; color:#fff; border:none; padding:4px 7px; border-radius:4px; cursor:${isLast ? 'default' : 'pointer'}; font-size:11px; opacity:${isLast ? '0.4' : '1'};"
              title="Move Down"><i class="fas fa-arrow-down"></i></button>
            <button type="button" onclick="editProductInEstimate(${p.id})" style="background:#2196F3; color:#fff; border:none; padding:4px 8px; border-radius:4px; cursor:pointer; font-size:11px;" title="Edit Product">
              <i class="fas fa-edit"></i> Edit
            </button>
            <button type="button" onclick="removeProductFromEstimate(${p.id})" style="background:#f44336; color:#fff; border:none; padding:4px 8px; border-radius:4px; cursor:pointer; font-size:11px;" title="Remove Product">
              <i class="fas fa-trash"></i> Remove
            </button>
          </div>
        </div>
      </div>
    </div>
  `;
  }).join('');
  
  // Update grand total
  const grandTotal = estimationProducts.reduce((sum, p) => sum + p.costs.total, 0);
  const grandTotalElem = document.getElementById('estimationGrandTotal');
  if (grandTotalElem) {
    grandTotalElem.textContent = '₹' + grandTotal.toLocaleString('en-IN');
    console.log('[renderEstimationProducts] Updated grand total:', grandTotal);
  } else {
    console.error('[renderEstimationProducts] Grand total element not found!');
  }
}

// Edit product in estimation
function editProductInEstimate(productId) {
  const product = estimationProducts.find(p => p.id === productId);
  if (!product) {
    console.error('[editProductInEstimate] Product not found:', productId);
    return;
  }
  
  console.log('[editProductInEstimate] Loading product for edit:', product);
  
  // Set editing mode
  editingProductId = productId;
  
  // Load product data into form
  // ---- Product Type ----
  const ptSelect = document.getElementById('calcProductTypeSelect');
  const ptCustom = document.getElementById('calcProductTypeCustom');
  const ptHidden = document.getElementById('calcProductType');
  if (ptSelect) {
    const ptOption = Array.from(ptSelect.options).find(o => o.value === product.productType);
    if (ptOption) {
      ptSelect.value = product.productType;
      if (ptCustom) ptCustom.style.display = 'none';
    } else {
      ptSelect.value = '__custom__';
      if (ptCustom) { ptCustom.style.display = 'block'; ptCustom.value = product.productType; }
    }
  }
  if (ptHidden) ptHidden.value = product.productType;

  // ---- Room Name (tile selection) ----
  const knownRooms = ['Bathroom','Bedroom-1 (Master)','Bedroom-2 (Kids)','Bedroom-3 (Guest)','Bedroom-4','Dining Room','Electricals','Entrance/Foyer','False Ceiling','Home','Kitchen','Living Room','Painting','Pooja Room','Study Room','Utility/Balcony'];
  if (knownRooms.includes(product.roomName)) {
    selectRoomTile(product.roomName);
  } else {
    selectRoomTile('__custom__');
    const rnCust = document.getElementById('calcRoomNameCustom');
    if (rnCust) { rnCust.value = product.roomName; }
    const rnHidden = document.getElementById('calcRoomName');
    if (rnHidden) rnHidden.value = product.roomName;
  }

  document.getElementById('calcWidth').value = product.dimensions.width;
  document.getElementById('calcHeight').value = product.dimensions.height;
  document.getElementById('calcDepth').value = product.dimensions.depth;

  // ---- Tile selections ----
  selectCalcTile('calcProductType', product.productType);
  selectCalcTile('calcPlywood', product.materials.plywood);
  selectCalcTile('calcLaminate', product.materials.laminate);
  selectCalcTile('calcHardware', product.materials.hardware);
  const hcEdit = document.getElementById('calcHardwareCompany');
  if (hcEdit) hcEdit.value = product.materials.hardwareCompany || '';
  const pcEdit = document.getElementById('calcPlywoodCompany');
  if (pcEdit) pcEdit.value = product.materials.plywoodCompany || '';

  // ---- Manual Qty & Rate ----
  const mqEl = document.getElementById('calcManualQty');
  if (mqEl) mqEl.value = product.manualQty || '';
  const mrEl = document.getElementById('calcManualRate');
  if (mrEl) mrEl.value = product.manualRate || '';

  // Recalculate to update display
  calculateProductCost();

  // Update button text
  updateAddProductButton();

  // Scroll to form
  const scrollTarget = document.getElementById('productInputForm') || document.getElementById('calcRoomNameSelect');
  if (scrollTarget) scrollTarget.scrollIntoView({ behavior: 'smooth', block: 'start' });
  
  // Visual feedback
  const productForm = document.getElementById('calcProductType').closest('div[style*="background:#0a0a0a"]');
  if (productForm) {
    productForm.style.border = '2px solid #2196F3';
    productForm.style.boxShadow = '0 0 10px rgba(33, 150, 243, 0.5)';
    setTimeout(() => {
      productForm.style.border = '';
      productForm.style.boxShadow = '';
    }, 3000);
  }
  
  alert('?? Product loaded for editing!\n\nModify the values and click "Update Product" to save changes.');
}

// Update the add/update product button text
function updateAddProductButton() {
  const buttons = document.querySelectorAll('button[onclick="addProductToEstimate()"]');
  console.log(`[updateAddProductButton] Found ${buttons.length} button(s), editingProductId: ${editingProductId}`);
  buttons.forEach(button => {
    if (editingProductId !== null) {
      button.innerHTML = '<i class="fas fa-save"></i> Update Product';
      button.style.background = '#2196F3';
    } else {
      button.innerHTML = '<i class="fas fa-plus-circle"></i> Add Product to List';
      button.style.background = '#c19a6b';
    }
  });
}

// Remove product from estimation
function removeProductFromEstimate(productId) {
  if (confirm('Are you sure you want to remove this product?')) {
    estimationProducts = estimationProducts.filter(p => p.id !== productId);
    console.log('[removeProductFromEstimate] Removed product #' + productId);
    
    // Clear editing mode if this product was being edited
    if (editingProductId === productId) {
      editingProductId = null;
    }
    
    renderEstimationProducts();
  }
}

// Move a product one position up in the estimation list
function moveProductUp(productId) {
  const idx = estimationProducts.findIndex(p => p.id === productId);
  if (idx <= 0) return;
  const tmp = estimationProducts[idx - 1];
  estimationProducts[idx - 1] = estimationProducts[idx];
  estimationProducts[idx] = tmp;
  renderEstimationProducts();
}

// Move a product one position down in the estimation list
function moveProductDown(productId) {
  const idx = estimationProducts.findIndex(p => p.id === productId);
  if (idx < 0 || idx >= estimationProducts.length - 1) return;
  const tmp = estimationProducts[idx + 1];
  estimationProducts[idx + 1] = estimationProducts[idx];
  estimationProducts[idx] = tmp;
  renderEstimationProducts();
}

function fillCustomerDetails() {
  const selectValue = document.getElementById('estCustomerSelect').value;
  const newCustomerFields = document.getElementById('newCustomerFields');
  const existingCustomerInfo = document.getElementById('existingCustomerInfo');
  const selectedCustomerInfo = document.getElementById('selectedCustomerInfo');
  
  if (selectValue === 'new') {
    newCustomerFields.style.display = 'block';
    existingCustomerInfo.style.display = 'none';
    // Make new customer fields required
    document.getElementById('estCustomerName').required = true;
    document.getElementById('estCustomerPhone').required = true;
    document.getElementById('estCustomerProjectName').required = true;
  } else if (selectValue !== '' && selectValue !== 'new') {
    newCustomerFields.style.display = 'none';
    existingCustomerInfo.style.display = 'block';
    
    const customers = getFromStorage(STORAGE_KEYS.customers);
    const customer = customers.find(c => c.id == selectValue);
    
    if (customer) {
      selectedCustomerInfo.innerHTML = `
        <strong>Name:</strong> ${customer.name}<br>
        <strong>Email:</strong> ${customer.email}<br>
        <strong>Phone:</strong> ${customer.phone}<br>
        <strong>Project:</strong> ${customer.projectName || 'N/A'}<br>
        <strong>Manager:</strong> ${customer.managerName || 'N/A'}
      `;
      
      // Store customer info for later use
      selectedCustomerForEstimate = {
        customerId: customer.id
      };
      
      // Check if customer has existing estimates
      checkExistingEstimates(customer.id);
    }
    
    // Remove required from new customer fields
    document.getElementById('estCustomerName').required = false;
    document.getElementById('estCustomerPhone').required = false;
    document.getElementById('estCustomerProjectName').required = false;
  } else {
    newCustomerFields.style.display = 'none';
    existingCustomerInfo.style.display = 'none';
  }
}

// Check if customer has existing estimates and show options
function checkExistingEstimates(customerId) {
  const estimates = getFromStorage(STORAGE_KEYS.estimates);
  const customerEstimates = estimates.filter(e => e.customerId === customerId);
  
  console.log(`[checkExistingEstimates] Customer #${customerId} has ${customerEstimates.length} existing estimate(s)`);
  
  if (customerEstimates.length > 0) {
    // Customer has existing estimates - close current modal and show decision modal
    closeModal();
    setTimeout(() => {
      showEstimateDecisionModal(customerId, customerEstimates);
    }, 400);
  }
  // If no estimates, proceed normally (user can add products and save)
}

// Show modal for New vs Append decision
function showEstimateDecisionModal(customerId, existingEstimates) {
  const modalBody = document.getElementById('modalBody');
  
  // Get the most recent estimate
  const latestEstimate = existingEstimates[existingEstimates.length - 1];
  const estimateCount = existingEstimates.length;
  
  modalBody.innerHTML = `
    <div style="text-align:center; padding:20px;">
      <i class="fas fa-question-circle" style="font-size:60px; color:#FF9800; margin-bottom:20px;"></i>
      <h3 style="color:#c19a6b; margin-bottom:15px;">Customer Has Existing Estimate${estimateCount > 1 ? 's' : ''}</h3>
      <p style="color:#aaa; margin-bottom:30px; line-height:1.8;">
        This customer already has <strong>${estimateCount}</strong> estimate${estimateCount > 1 ? 's' : ''}.<br>
        Latest estimate: <strong>₹${parseFloat(latestEstimate.total).toLocaleString('en-IN')}</strong> 
        with <strong>${latestEstimate.products ? latestEstimate.products.length : 0}</strong> product(s)<br>
        Date: <strong>${latestEstimate.date}</strong>
      </p>
      
      <div style="display:grid; gap:15px; max-width:500px; margin:0 auto;">
        <button onclick="handleAppendEstimate(${customerId})" 
                style="padding:20px; background:#4CAF50; color:#fff; border:none; border-radius:8px; cursor:pointer; font-size:16px; font-weight:600; transition:all 0.3s;" 
                onmouseover="this.style.background='#45a049'" 
                onmouseout="this.style.background='#4CAF50'">
          <i class="fas fa-plus-circle" style="margin-right:10px;"></i>
          Append to Existing Estimate
          <div style="font-size:12px; font-weight:400; margin-top:5px; opacity:0.9;">
            Add products to the most recent estimate (same record)
          </div>
        </button>
        
        <button onclick="handleNewEstimate(${customerId})" 
                style="padding:20px; background:#2196F3; color:#fff; border:none; border-radius:8px; cursor:pointer; font-size:16px; font-weight:600; transition:all 0.3s;" 
                onmouseover="this.style.background='#1976D2'" 
                onmouseout="this.style.background='#2196F3'">
          <i class="fas fa-file-alt" style="margin-right:10px;"></i>
          Create New Estimate (Revision #${_nextEstimateRevision(existingEstimates, { customerId })})
          <div style="font-size:12px; font-weight:400; margin-top:5px; opacity:0.9;">
            Start a fresh estimate with revision number
          </div>
        </button>
        
        <button onclick="closeModal()" 
                style="padding:15px; background:#666; color:#fff; border:none; border-radius:8px; cursor:pointer; font-size:14px; font-weight:600;">
          <i class="fas fa-times" style="margin-right:10px;"></i>
          Cancel
        </button>
      </div>
    </div>
  `;
  
  document.getElementById('modal').style.display = 'block';
}

// Handle Append to Existing Estimate
function handleAppendEstimate(customerId) {
  const allEstimates = getFromStorage(STORAGE_KEYS.estimates);
  const customerEstimates = allEstimates.filter(e => e.customerId === customerId);
  const latestEstimate = customerEstimates[customerEstimates.length - 1];

  // editEstimate() internally re-filters estimates by manager role, so we must
  // compute the index relative to that same filtered array — not the raw array.
  const user = getCurrentUser();
  let filteredEstimates = allEstimates;
  if (user && user.role === 'manager') {
    const customers = getFromStorage(STORAGE_KEYS.customers);
    const mgrIds = customers.filter(c => c.managerId == user.managerId).map(c => c.id);
    filteredEstimates = allEstimates.filter(e => mgrIds.includes(e.customerId));
  }

  const estimateIndex = filteredEstimates.findIndex(e => e.id === latestEstimate.id);
  if (estimateIndex === -1) {
    alert('Error: Could not find estimate to append!');
    return;
  }

  closeModal();
  setTimeout(() => { editEstimate(estimateIndex); }, 300);
}

// Handle Create New Estimate with Revision

function handleNewEstimate(customerId) {
  // Skip step 1 — customer is already known, jump straight to step 2
  closeModal();
  estimationProducts = [];
  editingProductId = null;
  _wizReset();
  _wiz.customerId    = customerId;
  _wiz.isNewCustomer = false;
  _wiz.step          = 2;
  _wizRender();
}

/**
 * Saves the estimate to localStorage and refreshes the estimates list
 * CALLS: getFromStorage(), saveToStorage(), closeModal(), loadEstimates()
 * CALLED BY: Form onsubmit event in showAddEstimate()
 * FLOW: Validates ? Creates estimate object ? Saves to storage ? Closes modal ? Refreshes list
 */
function saveEstimate(event) {
  event.preventDefault();
  
  // Check if products have been added
  if (estimationProducts.length === 0) {
    alert('?? Please add at least one product to the estimate!');
    return;
  }
  
  const selectValue = document.getElementById('estCustomerSelect').value;
  let customerId;
  
  if (selectValue === 'new') {
    // New customer
    const customerName = document.getElementById('estCustomerName').value.trim();
    const customerPhone = document.getElementById('estCustomerPhone').value.trim();
    const projectName = document.getElementById('estCustomerProjectName').value.trim();
    const flatNumber = (document.getElementById('estCustomerFlatNumber').value.trim()) || 'NA';
    const projectStatus = document.getElementById('estCustomerProjectStatus').value || 'Draft';
    const managerId = document.getElementById('estCustomerManagerId').value;

    if (!customerName || !customerPhone || !projectName) {
      alert('Please fill in Name, Phone and Project Name.');
      return;
    }

    // Get manager name from managers storage
    const managers = getFromStorage(STORAGE_KEYS.managers);
    const manager = managers.find(m => m.id == managerId);
    const managerName = manager ? manager.name : '';

    const customers = getFromStorage(STORAGE_KEYS.customers);

    // Save new customer
    const newCustomerId = Date.now();
    const newCustomer = {
      id: newCustomerId,
      name: customerName,
      email: 'NA',
      password: 'NA',
      phone: customerPhone,
      projectName: projectName,
      flatNumber: flatNumber,
      projectStatus: projectStatus,
      startedDate: '',
      endDate: '',
      managerId: managerId,
      managerName: managerName
    };

    customers.push(newCustomer);
    saveToStorage(STORAGE_KEYS.customers, customers);
    customerId = newCustomerId;

    alert('Customer added successfully!\n\nLogin credentials will be auto-generated when status is set to Approved.');
  } else {
    // Existing customer - selectValue is now customer ID
    customerId = parseInt(selectValue);
  }
  
  // Calculate total from products
  const grandTotal = estimationProducts.reduce((sum, p) => sum + p.costs.total, 0);
  
  // Determine revision number if creating new estimate for existing customer
  const revisionNumber = _nextEstimateRevision(getFromStorage(STORAGE_KEYS.estimates), { customerId });
  
  const estimate = {
    id: Date.now(),
    customerId: customerId,
    revisionNumber: revisionNumber,
    date: new Date().toLocaleDateString('en-IN'),
    total: grandTotal.toFixed(2),
    status: document.getElementById('estStatus').value,
    notes: document.getElementById('estNotes').value || '',
    lastModified: new Date().toISOString(),
    products: estimationProducts // Save products array
  };
  
  console.log(`[saveEstimate] Creating estimate with revision #${revisionNumber}`);
  
  const estimates = getFromStorage(STORAGE_KEYS.estimates);
  estimates.push(estimate);
  saveToStorage(STORAGE_KEYS.estimates, estimates);
  _syncCustomerStatusFromEstimates(estimate, estimates);
  
  closeModal();
  loadEstimates();
  if (typeof loadCustomers === 'function') loadCustomers();
  loadDashboardData();
  
  alert('? Estimate created successfully!\n\n' +
        `Revision: #${estimate.revisionNumber}\n` +
        `Products: ${estimationProducts.length}\n` +
        `Total Amount: ₹${grandTotal.toLocaleString('en-IN')}`);
  
  // Reset products array and revision tracking
  estimationProducts = [];
  estimationProductCounter = 1;
  editingProductId = null; // Reset editing state
}

function viewEstimate(index, scrollToPayments = false) {
  const user = getCurrentUser();
  window._modalUnsavedChanges = false; // viewing is read-only, no unsaved check
  let estimates = getFromStorage(STORAGE_KEYS.estimates);
  const customers = getFromStorage(STORAGE_KEYS.customers);
  
  // Apply same filtering as loadEstimates
  if (user && user.role === 'customer') {
    const customerId = user.customerId || null;
    if (customerId) {
      estimates = estimates.filter(e => e.customerId === customerId);
    } else {
      estimates = estimates.filter(e => e.customerEmail === user.email);
    }
  } else if (user && user.role === 'manager') {
    const managerCustomerIds = customers
      .filter(c => c.managerId == user.managerId)
      .map(c => c.id);
    estimates = estimates.filter(e => managerCustomerIds.includes(e.customerId));
  }
  
  const estimate = estimates[index];
  
  // Get customer details by ID
  let customerName = 'Unknown';
  let customerEmail = 'N/A';
  let customerPhone = 'N/A';
  
  if (estimate.customerId) {
    const customer = customers.find(c => c.id === estimate.customerId);
    if (customer) {
      customerName = customer.name;
      customerEmail = customer.email;
      customerPhone = customer.phone;
    }
  } else {
    // Fallback for old estimates
    customerName = estimate.customerName || 'Unknown';
    customerEmail = estimate.customerEmail || 'N/A';
    customerPhone = estimate.customerPhone || 'N/A';
  }
  
  // Build products breakdown HTML if products exist
  const isCustomer = user && user.role === 'customer';
  const isAdmin = user && user.role === 'admin';
  const isManager = user && user.role === 'manager';
  const CLOSED_STATUSES = ['Approved', 'Completed', 'NA', 'Rejected'];
  const isClosed = CLOSED_STATUSES.includes(estimate.status);
  // Permission check — expired manager gets read-only view
  const _viewPermExpired = isManager &&
    (typeof checkManagerEstimatePermission === 'function' ? !checkManagerEstimatePermission() : false);
  let productsHTML = '';
  if (estimate.products && estimate.products.length > 0) {
    productsHTML = `
      <div style="margin-top:20px; padding-top:20px; border-top:1px solid #333;">
        <h4 style="color:#c19a6b; margin-bottom:15px;"><i class="fas fa-list"></i> Products Breakdown</h4>
        ${estimate.products.map((p, idx) => {
          const isManual = p.manualRate > 0;
          const isLumpsum = isManual && p.manualQty === 1 && (p.notes || '').startsWith('Lump sum:');
          const editRemoveBtns = (isAdmin || (isManager && !isClosed)) && !_viewPermExpired ? `
            <div style="display:flex; gap:5px; justify-content:flex-end; margin-top:6px;">
              <button onclick="editProductFromView(${index}, ${p.id})" style="background:#2196F3; color:#fff; border:none; padding:6px 10px; border-radius:4px; cursor:pointer; font-size:11px;" title="Edit Product"><i class="fas fa-edit"></i> Edit</button>
              <button onclick="removeProductFromView(${index}, ${p.id})" style="background:#f44336; color:#fff; border:none; padding:6px 10px; border-radius:4px; cursor:pointer; font-size:11px;" title="Remove Product"><i class="fas fa-trash"></i> Remove</button>
            </div>` : '';
          const detailsHTML = isManual ? `
            <div style="color:#aaa; font-size:12px; line-height:1.8;">
              ${isLumpsum
                ? `<p style="margin:0;"><strong style="color:#888;">Type:</strong> <span style="color:#FF9800;">Lump Sum</span></p>
                   <p style="margin:0;"><strong style="color:#888;">Amount:</strong> <span style="color:#fff; font-size:13px; font-weight:600;">₹${p.manualRate.toLocaleString('en-IN')}</span></p>`
                : `<p style="margin:0;"><strong style="color:#888;">Quantity:</strong> <span style="color:#fff; font-size:13px; font-weight:600;">${p.manualQty} units</span></p>
                   <p style="margin:0;"><strong style="color:#888;">Rate per unit:</strong> <span style="color:#fff; font-size:13px; font-weight:600;">₹${p.manualRate.toLocaleString('en-IN')}</span></p>
                   <p style="margin:0;"><strong style="color:#888;">Calculation:</strong> ${p.manualQty} units × ₹${p.manualRate.toLocaleString('en-IN')}/unit = ₹${p.costs.total.toLocaleString('en-IN')}</p>`
              }
              ${p.notes ? `<p style="margin:0;color:#c19a6b;font-size:11px;">Notes: ${p.notes}</p>` : ''}
            </div>` : `
            <div style="color:#aaa; font-size:12px; line-height:1.8;">
              <p style="margin:0;"><strong style="color:#888;">Dimensions:</strong> ${p.dimensions.width}" × ${p.dimensions.height}" × ${p.dimensions.depth}" | <strong style="color:#888;">Area:</strong> ${p.area.toFixed(2)} sq.ft</p>
              <p style="margin:0;"><strong style="color:#888;">Plywood + Laminate:</strong> ${p.materials.plywood}${p.materials.plywoodCompany ? ' (' + p.materials.plywoodCompany + ')' : ''} + ${p.materials.laminate} = ₹${p.costs.combinationRate}/sq.ft</p>
              <p style="margin:0;"><strong style="color:#888;">Hardware:</strong> ${p.materials.hardware}${p.materials.hardwareCompany ? ' (' + p.materials.hardwareCompany + ')' : ''} = +₹${p.costs.hardwareAddOn}/sq.ft</p>
              <p style="margin:0;"><strong style="color:#888;">Total Rate:</strong> ₹${p.ratePerSqFt}/sq.ft × ${p.area.toFixed(2)} sq.ft = ₹${p.costs.materialCost.toLocaleString('en-IN')}</p>
              ${p.notes ? `<p style="margin:0;color:#c19a6b;font-size:11px;">Notes: ${p.notes}</p>` : ''}
            </div>`;
          return `
          <div style="background:#0d0d0d; padding:12px; border-radius:6px; margin-bottom:10px; border-left:4px solid ${isManual ? '#FF9800' : '#c19a6b'};">
            <div style="display:flex; justify-content:space-between; align-items:start;">
              <div style="flex:1;">
                <p style="color:#c19a6b; font-weight:600; margin:0 0 8px 0; font-size:14px;">
                  ${idx + 1}. ${p.productType} <span style="color:#666; font-weight:400;">— ${p.roomName}</span>
                  ${isManual ? `<span style="background:#FF980022; color:#FF9800; font-size:10px; padding:2px 6px; border-radius:3px; margin-left:6px; font-weight:500;">${isLumpsum ? 'LUMP SUM' : 'QTY × RATE'}</span>` : ''}
                </p>
                ${detailsHTML}
              </div>
              <div style="text-align:right; margin-left:15px;">
                <p style="color:#4CAF50; font-size:16px; font-weight:600; margin:0;">₹${p.costs.total.toLocaleString('en-IN')}</p>
                ${editRemoveBtns}
              </div>
            </div>
          </div>`;
        }).join('')}
        <div style="background:#1a1a1a; padding:15px; border-radius:6px; margin-top:15px; border:2px solid #c19a6b;">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <span style="color:#c19a6b; font-size:16px; font-weight:600;"><i class="fas fa-receipt"></i> GRAND TOTAL:</span>
            <span style="color:#fff; font-size:24px; font-weight:700;">₹${parseFloat(estimate.total).toLocaleString('en-IN')}</span>
          </div>
        </div>
      </div>
    `;
  }
  
  const modalBody = document.getElementById('modalBody');
  modalBody.innerHTML = `
    <h3 style="color:#c19a6b; margin-bottom:20px;">
      <i class="fas fa-file-invoice"></i> Estimate Details
      ${estimate.revisionNumber ? `<span style="background:#2196F3; color:#fff; padding:4px 10px; border-radius:6px; font-size:14px; margin-left:10px;">Revision #${estimate.revisionNumber}</span>` : ''}
    </h3>
    <div style="line-height:2;">
      <p><strong>Customer ID:</strong> ${estimate.customerId || 'N/A'}</p>
      <p><strong>Customer:</strong> ${customerName}</p>
      <p><strong>Email:</strong> ${customerEmail}</p>
      <p><strong>Phone:</strong> ${customerPhone}</p>
      <p><strong>Date:</strong> ${estimate.date}</p>
      <p><strong>Status:</strong> <span style="color:${estimate.status === 'Approved' || estimate.status === 'Completed' ? '#4CAF50' : estimate.status === 'Rejected' ? '#f44336' : estimate.status === 'NA' ? '#888' : estimate.status === 'Pending' || estimate.status === 'Follow Up' || estimate.status === 'FollowUp' ? '#FF9800' : '#999'}">${estimate.status || 'Draft'}</span></p>
      <p><strong>Estimate Total:</strong> <span style="color:#4CAF50; font-size:18px; font-weight:600;">₹${parseFloat(estimate.total).toLocaleString('en-IN')}</span></p>
      ${estimate.status === 'Approved' ? `
      <p><strong>Approved (Contract) Value:</strong>
        <span style="color:#c19a6b; font-size:18px; font-weight:600;">
          ${estimate.approvedValue !== undefined ? '₹' + parseFloat(estimate.approvedValue).toLocaleString('en-IN') : '<span style="color:#888;font-size:14px;">Not set — same as estimate total</span>'}
        </span>
        ${isAdmin ? `<button onclick="editApprovedValue(${index})" style="margin-left:10px;background:#FF9800;color:#fff;border:none;padding:5px 12px;border-radius:5px;cursor:pointer;font-size:12px;"><i class="fas fa-pen"></i> Edit</button>` : ''}
      </p>` : ''}
      ${estimate.notes ? `<p><strong>Notes:</strong> ${estimate.notes}</p>` : ''}
    </div>
    ${productsHTML}
    ${estimate.status === 'Approved' ? _buildPaymentTrackerHTML(estimate, index, isAdmin, isManager) : ''}
  `;
  
  document.getElementById('modal').style.display = 'block';

  if (scrollToPayments) {
    setTimeout(() => {
      const tracker = document.getElementById(`paymentTracker_${index}`);
      const modalContent = document.querySelector('.modal-content');
      if (tracker && modalContent) {
        modalContent.scrollTo({ top: tracker.offsetTop - 20, behavior: 'smooth' });
      }
    }, 120);
  }
}

// Store for editing
let editEstimateIndex = null;

// ── Open Payment Tracker modal for a customer directly by customerId ──
function _estimateRoleScope(estimates, customers, user) {
  if (user?.role === 'customer') {
    return estimates.filter(e => user.customerId ? e.customerId === user.customerId : e.customerEmail === user.email);
  }
  if (user?.role === 'manager') {
    const customerIds = customers.filter(c => c.managerId == user.managerId).map(c => c.id);
    return estimates.filter(e => customerIds.includes(e.customerId));
  }
  return user?.role === 'admin' ? estimates : [];
}

function _estimateMatchesCustomer(estimate, customer) {
  if (estimate.customerId != null) return estimate.customerId === customer.id;
  if (estimate.customerEmail && estimate.customerEmail !== 'NA') return estimate.customerEmail === customer.email;
  return Boolean(estimate.customerName && estimate.customerName === customer.name);
}

function openCustomerPaymentTracker(customerId) {
  const user = getCurrentUser();
  const customers = getFromStorage(STORAGE_KEYS.customers);
  const estimates = _estimateRoleScope(getFromStorage(STORAGE_KEYS.estimates), customers, user);
  const customer = customers.find(c => c.id === customerId);
  const index = customer ? estimates.findIndex(e => _estimateMatchesCustomer(e, customer) && e.status === 'Approved') : -1;
  if (index === -1) { alert('No approved estimate found for this customer.'); return; }
  viewPaymentTrackerOnly(index);
}

// ── Open modal showing ONLY the Payment Tracker for an approved estimate ──
function viewPaymentTrackerOnly(index) {
  const user = getCurrentUser();
  window._modalUnsavedChanges = false;
  const customers = getFromStorage(STORAGE_KEYS.customers);
  const estimates = _estimateRoleScope(getFromStorage(STORAGE_KEYS.estimates), customers, user);
  const estimate = estimates[index];
  if (estimate?.status !== 'Approved') return;
  const customer = customers.find(c => _estimateMatchesCustomer(estimate, c));
  const approvedQuotes = customer ? estimates.filter(e => e.status === 'Approved' && _estimateMatchesCustomer(e, customer)) : [estimate];

  const isAdmin   = user && user.role === 'admin';
  const isManager = user && user.role === 'manager';

  let customerName = 'Unknown';
  if (estimate.customerId) {
    const cust = customers.find(c => c.id === estimate.customerId);
    if (cust) customerName = cust.name;
  } else {
    customerName = estimate.customerName || 'Unknown';
  }

  const contractVal = (estimate.approvedValue !== undefined && estimate.approvedValue !== null && estimate.approvedValue !== '')
    ? parseFloat(estimate.approvedValue) : parseFloat(estimate.total);

  const modalBody = document.getElementById('modalBody');
  modalBody.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:18px;flex-wrap:wrap;gap:10px;">
      <h3 style="color:#c19a6b;margin:0;"><i class="fas fa-money-bill-wave"></i> Payments &amp; Receipts</h3>
      <div style="color:#aaa;font-size:13px;">
        <strong style="color:#fff;">${customerName}</strong>
        &nbsp;|&nbsp; Rev #${estimate.revisionNumber || 1}
        &nbsp;|&nbsp; Contract: <strong style="color:#c19a6b;">&#x20B9;${contractVal.toLocaleString('en-IN')}</strong>
        &nbsp;
        <button onclick="viewEstimate(${index})" style="background:#333;color:#aaa;border:1px solid #555;padding:4px 10px;border-radius:5px;cursor:pointer;font-size:11px;margin-left:6px;"><i class="fas fa-file-invoice"></i> Full Estimate</button>
      </div>
    </div>
    ${approvedQuotes.length > 1 ? `<label>Approved revision
      <select aria-label="Approved revision" onchange="viewPaymentTrackerOnly(Number(this.value))">
        ${approvedQuotes.map(quote => `<option value="${estimates.indexOf(quote)}" ${quote === estimate ? 'selected' : ''}>Rev #${Number(quote.revisionNumber) || 1}</option>`).join('')}
      </select>
    </label>` : ''}
    ${_buildPaymentTrackerHTML(estimate, index, isAdmin, isManager, true)}
  `;
  document.getElementById('modal').style.display = 'block';
}

// ── Edit the approved/finalized total value of an estimate (admin only) ──────
function editApprovedValue(index) {
  const user = getCurrentUser();
  if (user.role !== 'admin') { alert('Only admin can edit the approved value.'); return; }
  let estimates = getFromStorage(STORAGE_KEYS.estimates);
  const customers = getFromStorage(STORAGE_KEYS.customers);
  // Resolve through same filtering as loadEstimates
  let filteredEstimates = estimates;
  if (user.role === 'manager') {
    const mgrIds = customers.filter(c => c.managerId == user.managerId).map(c => c.id);
    filteredEstimates = estimates.filter(e => mgrIds.includes(e.customerId));
  }
  const estimate = filteredEstimates[index];
  if (!estimate) { alert('Estimate not found.'); return; }
  // Show current approvedValue if set, else fall back to estimate total
  const currentApproved = estimate.approvedValue !== undefined
    ? parseFloat(estimate.approvedValue)
    : parseFloat(estimate.total) || 0;
  const custName = estimate.customerName || (customers.find(c => c.id === estimate.customerId)?.name || '');
  const newValStr = prompt(
    `Set Approved (Contract) Value for:\n${custName} — Rev #${estimate.revisionNumber || 1}\n\nEstimate Total: ₹${parseFloat(estimate.total).toLocaleString('en-IN')}\n\nEnter approved contract value (₹):`,
    currentApproved
  );
  if (newValStr === null) return;
  const newVal = parseFloat(newValStr);
  if (isNaN(newVal) || newVal < 0) { alert('Invalid amount. Please enter a positive number.'); return; }
  const actualIdx = estimates.indexOf(estimate); // reference equality — always correct
  if (actualIdx === -1) { alert('Could not locate estimate in storage.'); return; }
  // Store as a SEPARATE approvedValue — does NOT overwrite the auto-calculated total
  estimates[actualIdx].approvedValue = newVal.toFixed(2);
  estimates[actualIdx].lastModified = new Date().toISOString();
  saveToStorage(STORAGE_KEYS.estimates, estimates);
  alert(`✅ Approved value set to ₹${newVal.toLocaleString('en-IN')}\n(Estimate total ₹${parseFloat(estimate.total).toLocaleString('en-IN')} is unchanged)`);
  if (typeof loadEstimates === 'function') loadEstimates();
  if (typeof loadCustomers === 'function') loadCustomers();
  if (typeof loadDashboardData === 'function') loadDashboardData();
}

// ── Payment Tracker: build HTML section ──────────────────────────────────────
function _estimatePaymentKey(estimate) {
  return encodeURIComponent(JSON.stringify([estimate.id, estimate.customerId, estimate.revisionNumber, estimate.date, estimate.customerEmail, estimate.customerName])).replace(/'/g, '%27');
}

function _resolvePaymentQuote(estIndex, estimates, customers, user) {
  const tracker = document.getElementById(`paymentTracker_${estIndex}`);
  const scoped = _estimateRoleScope(estimates, customers, user);
  const matches = scoped.filter(e => e.status === 'Approved' && _estimatePaymentKey(e) === tracker?.dataset.quoteKey);
  const estimate = matches.length === 1 ? matches[0] : null;
  return { estimate, index: scoped.indexOf(estimate), paymentsOnly: tracker?.dataset.paymentsOnly === 'true' };
}

function _buildPaymentTrackerHTML(estimate, estIndex, isAdmin, isManager, paymentsOnly = false) {
  const contractVal = (estimate.approvedValue !== undefined && estimate.approvedValue !== null && estimate.approvedValue !== '')
    ? parseFloat(estimate.approvedValue) : parseFloat(estimate.total);
  const payments = estimate.payments || [];
  const totalPaid = payments.reduce((s, p) => s + parseFloat(p.amount || 0), 0);
  const balance = contractVal - totalPaid;
  // Manager can add/edit payments only if their estimate permission is still valid
  const _payHasPerm = isManager
    ? (typeof checkManagerEstimatePermission === 'function' ? checkManagerEstimatePermission() : true)
    : true;
  const canEdit = isAdmin || (isManager && _payHasPerm);

  const rowsHTML = payments.length === 0
    ? `<tr><td colspan="7" style="text-align:center;color:#666;padding:15px;font-style:italic;">No payments recorded yet</td></tr>`
    : payments.map((pay, i) => `
      <tr style="background:${i % 2 === 0 ? '#0d0d0d' : '#111'};">
        <td style="padding:8px 10px;color:#c19a6b;font-weight:600;">${pay.id}</td>
        <td style="padding:8px 10px;color:#ddd;">${pay.date}</td>
        <td style="padding:8px 10px;color:#aaa;font-size:12px;">${pay.stage}</td>
        <td style="padding:8px 10px;color:#4CAF50;font-weight:600;">&#x20B9;${parseFloat(pay.amount).toLocaleString('en-IN')}</td>
        <td style="padding:8px 10px;color:#ddd;">${pay.mode}${pay.reference ? ` <span style="color:#888;font-size:11px;">(${pay.reference})</span>` : ''}</td>
        <td style="padding:8px 10px;color:#aaa;font-size:11px;">${pay.note || '&#x2014;'}</td>
        <td style="padding:8px 6px;white-space:nowrap;">
          <button onclick="generatePaymentReceipt(${estIndex},'${pay.id}')" style="background:#2196F3;color:#fff;border:none;padding:4px 9px;border-radius:4px;cursor:pointer;font-size:11px;margin-right:3px;" title="Download Receipt"><i class="fas fa-file-pdf"></i> Receipt</button>
          ${isAdmin ? `<button onclick="deletePaymentEntry(${estIndex},'${pay.id}')" style="background:#f44336;color:#fff;border:none;padding:4px 9px;border-radius:4px;cursor:pointer;font-size:11px;" title="Delete"><i class="fas fa-trash"></i></button>` : ''}
        </td>
      </tr>`).join('');

  return `
    <div id="paymentTracker_${estIndex}" data-quote-key="${_estimatePaymentKey(estimate)}" data-payments-only="${paymentsOnly}" style="margin-top:28px;padding-top:22px;border-top:2px solid #c19a6b;">
      <h4 style="color:#c19a6b;margin-bottom:14px;"><i class="fas fa-money-bill-wave"></i> PAYMENT TRACKER</h4>
      <div style="display:flex;gap:16px;margin-bottom:18px;flex-wrap:wrap;">
        <div style="background:#0a1e12;padding:12px 18px;border-radius:8px;border:1px solid #c19a6b;flex:1;min-width:130px;">
          <div style="color:#888;font-size:10px;text-transform:uppercase;letter-spacing:1px;margin-bottom:4px;">Contract Value</div>
          <div style="color:#c19a6b;font-size:18px;font-weight:700;">&#x20B9;${contractVal.toLocaleString('en-IN')}</div>
        </div>
        <div style="background:#0a1e12;padding:12px 18px;border-radius:8px;border:1px solid #4CAF50;flex:1;min-width:130px;">
          <div style="color:#888;font-size:10px;text-transform:uppercase;letter-spacing:1px;margin-bottom:4px;">Total Received</div>
          <div style="color:#4CAF50;font-size:18px;font-weight:700;">&#x20B9;${totalPaid.toLocaleString('en-IN')}</div>
        </div>
        <div style="background:${balance > 0 ? '#1e0a0a' : '#0a1e12'};padding:12px 18px;border-radius:8px;border:1px solid ${balance > 0 ? '#f44336' : '#4CAF50'};flex:1;min-width:130px;">
          <div style="color:#888;font-size:10px;text-transform:uppercase;letter-spacing:1px;margin-bottom:4px;">Balance Pending</div>
          <div style="color:${balance > 0 ? '#f44336' : '#4CAF50'};font-size:18px;font-weight:700;">&#x20B9;${balance.toLocaleString('en-IN')}</div>
        </div>
      </div>
      <div style="overflow-x:auto;">
        <table style="width:100%;border-collapse:collapse;font-size:13px;">
          <thead>
            <tr style="background:#1a1a1a;">
              <th style="padding:9px 10px;text-align:left;color:#c19a6b;border-bottom:1px solid #333;">Receipt #</th>
              <th style="padding:9px 10px;text-align:left;color:#c19a6b;border-bottom:1px solid #333;">Date</th>
              <th style="padding:9px 10px;text-align:left;color:#c19a6b;border-bottom:1px solid #333;">Stage</th>
              <th style="padding:9px 10px;text-align:left;color:#c19a6b;border-bottom:1px solid #333;">Amount</th>
              <th style="padding:9px 10px;text-align:left;color:#c19a6b;border-bottom:1px solid #333;">Mode / Ref</th>
              <th style="padding:9px 10px;text-align:left;color:#c19a6b;border-bottom:1px solid #333;">Note</th>
              <th style="padding:9px 6px;text-align:left;color:#c19a6b;border-bottom:1px solid #333;">Actions</th>
            </tr>
          </thead>
          <tbody>${rowsHTML}</tbody>
        </table>
      </div>
      ${canEdit ? `
      <div style="margin-top:16px;">
        <button onclick="_toggleAddPaymentForm(${estIndex})" style="background:#c19a6b;color:#000;border:none;padding:9px 18px;border-radius:6px;cursor:pointer;font-weight:600;font-size:13px;">
          <i class="fas fa-plus"></i> Add Payment
        </button>
      </div>
      <div id="addPaymentForm_${estIndex}" style="display:none;margin-top:16px;background:#111;padding:18px;border-radius:8px;border:1px solid #333;">
        <h5 style="color:#c19a6b;margin:0 0 14px 0;">Record New Payment</h5>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
          <div>
            <label style="color:#888;font-size:12px;display:block;margin-bottom:4px;">Date *</label>
            <input id="payDate_${estIndex}" type="date" value="${new Date().toISOString().split('T')[0]}" style="width:100%;background:#1a1a1a;border:1px solid #555;color:#fff;padding:8px 10px;border-radius:5px;box-sizing:border-box;">
          </div>
          <div>
            <label style="color:#888;font-size:12px;display:block;margin-bottom:4px;">Amount (&#x20B9;) *</label>
            <input id="payAmount_${estIndex}" type="number" min="1" placeholder="e.g. 12000" style="width:100%;background:#1a1a1a;border:1px solid #555;color:#fff;padding:8px 10px;border-radius:5px;box-sizing:border-box;">
          </div>
          <div>
            <label style="color:#888;font-size:12px;display:block;margin-bottom:4px;">Stage</label>
            <select id="payStage_${estIndex}" style="width:100%;background:#1a1a1a;border:1px solid #555;color:#fff;padding:8px 10px;border-radius:5px;box-sizing:border-box;">
              <option value="Advance (10%)">Advance (10%)</option>
              <option value="Material Procurement (50%)">Material Procurement (50%)</option>
              <option value="Basic Structure (30%)">Basic Structure (30%)</option>
              <option value="Hardware &amp; Handles (5%)">Hardware &amp; Handles (5%)</option>
              <option value="Final Handover (5%)">Final Handover (5%)</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div>
            <label style="color:#888;font-size:12px;display:block;margin-bottom:4px;">Mode of Payment</label>
            <select id="payMode_${estIndex}" style="width:100%;background:#1a1a1a;border:1px solid #555;color:#fff;padding:8px 10px;border-radius:5px;box-sizing:border-box;">
              <option value="Cash">Cash</option>
              <option value="UPI">UPI</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Cheque">Cheque</option>
            </select>
          </div>
          <div>
            <label style="color:#888;font-size:12px;display:block;margin-bottom:4px;">Reference / UTR / Cheque No.</label>
            <input id="payRef_${estIndex}" type="text" placeholder="Optional" style="width:100%;background:#1a1a1a;border:1px solid #555;color:#fff;padding:8px 10px;border-radius:5px;box-sizing:border-box;">
          </div>
          <div>
            <label style="color:#888;font-size:12px;display:block;margin-bottom:4px;">Note</label>
            <input id="payNote_${estIndex}" type="text" placeholder="Optional" style="width:100%;background:#1a1a1a;border:1px solid #555;color:#fff;padding:8px 10px;border-radius:5px;box-sizing:border-box;">
          </div>
        </div>
        <div style="margin-top:14px;display:flex;gap:10px;">
          <button onclick="_submitPaymentEntry(${estIndex})" style="background:#4CAF50;color:#fff;border:none;padding:9px 20px;border-radius:6px;cursor:pointer;font-weight:600;"><i class="fas fa-save"></i> Save Payment</button>
          <button onclick="_toggleAddPaymentForm(${estIndex})" style="background:#555;color:#fff;border:none;padding:9px 14px;border-radius:6px;cursor:pointer;">Cancel</button>
        </div>
      </div>` : ''}
    </div>`;
}

function _toggleAddPaymentForm(estIndex) {
  const form = document.getElementById(`addPaymentForm_${estIndex}`);
  if (form) form.style.display = form.style.display === 'none' ? 'block' : 'none';
}

function _submitPaymentEntry(estIndex) {
  const user = getCurrentUser();
  if (user?.role !== 'admin' && (user?.role !== 'manager' || (typeof checkManagerEstimatePermission === 'function' && !checkManagerEstimatePermission()))) return;
  const dateEl   = document.getElementById(`payDate_${estIndex}`);
  const amountEl = document.getElementById(`payAmount_${estIndex}`);
  const stageEl  = document.getElementById(`payStage_${estIndex}`);
  const modeEl   = document.getElementById(`payMode_${estIndex}`);
  const refEl    = document.getElementById(`payRef_${estIndex}`);
  const noteEl   = document.getElementById(`payNote_${estIndex}`);
  const amount = parseFloat(amountEl.value);
  if (!dateEl.value || isNaN(amount) || amount <= 0) {
    alert('Please enter a valid date and amount.'); return;
  }
  const [yr, mo, dy] = dateEl.value.split('-');
  const formattedDate = `${dy}/${mo}/${yr}`;
  let allEstimates = getFromStorage(STORAGE_KEYS.estimates);
  const customers  = getFromStorage(STORAGE_KEYS.customers);
  const { estimate, index, paymentsOnly } = _resolvePaymentQuote(estIndex, allEstimates, customers, user);
  if (!estimate) { alert('Estimate not found.'); return; }
  const actualIdx = allEstimates.indexOf(estimate); // reference equality — always correct
  if (actualIdx === -1) { alert('Could not locate estimate in storage.'); return; }
  if (!allEstimates[actualIdx].payments) allEstimates[actualIdx].payments = [];
  const seqNum = allEstimates[actualIdx].payments.length + 1;
  const payId = `PAY-${String(seqNum).padStart(3, '0')}-${Date.now().toString(36).toUpperCase()}`;
  allEstimates[actualIdx].payments.push({
    id: payId,
    date: formattedDate,
    stage: stageEl.value,
    amount,
    mode: modeEl.value,
    reference: refEl.value.trim(),
    note: noteEl.value.trim(),
    recordedBy: user.role
  });
  allEstimates[actualIdx].lastModified = new Date().toISOString();
  saveToStorage(STORAGE_KEYS.estimates, allEstimates);
  if (typeof loadCustomers === 'function') loadCustomers();
  if (paymentsOnly) viewPaymentTrackerOnly(index);
  else viewEstimate(index, true);
}

function deletePaymentEntry(estIndex, payId) {
  const user = getCurrentUser();
  if (user.role !== 'admin') { alert('Only admin can delete payments.'); return; }
  if (!confirm(`Delete payment ${payId}? This cannot be undone.`)) return;
  let allEstimates = getFromStorage(STORAGE_KEYS.estimates);
  const customers  = getFromStorage(STORAGE_KEYS.customers);
  const { estimate, index, paymentsOnly } = _resolvePaymentQuote(estIndex, allEstimates, customers, user);
  if (!estimate) { alert('Estimate not found.'); return; }
  const actualIdx = allEstimates.indexOf(estimate); // reference equality — always correct
  if (actualIdx === -1) return;
  allEstimates[actualIdx].payments = (allEstimates[actualIdx].payments || []).filter(p => p.id !== payId);
  allEstimates[actualIdx].lastModified = new Date().toISOString();
  saveToStorage(STORAGE_KEYS.estimates, allEstimates);
  if (typeof loadCustomers === 'function') loadCustomers();
  if (paymentsOnly) viewPaymentTrackerOnly(index);
  else viewEstimate(index, true);
}

function generatePaymentReceipt(estIndex, payId) {
  if (typeof window.jspdf === 'undefined') {
    alert('PDF library not loaded. Please refresh the page and try again.'); return;
  }
  const user = getCurrentUser();
  let allEstimates = getFromStorage(STORAGE_KEYS.estimates);
  const customers  = getFromStorage(STORAGE_KEYS.customers);
  const { estimate } = _resolvePaymentQuote(estIndex, allEstimates, customers, user);
  if (!estimate) { alert('Estimate not found.'); return; }
  const payment = (estimate.payments || []).find(p => p.id === payId);
  if (!payment) { alert('Payment record not found.'); return; }

  let customerName = 'Unknown', customerEmail = 'N/A', customerPhone = 'N/A';
  if (estimate.customerId) {
    const cust = customers.find(c => c.id === estimate.customerId);
    if (cust) { customerName = cust.name; customerEmail = cust.email; customerPhone = cust.phone; }
  } else {
    customerName = estimate.customerName || 'Unknown';
    customerEmail = estimate.customerEmail || 'N/A';
    customerPhone = estimate.customerPhone || 'N/A';
  }

  const contractVal = (estimate.approvedValue !== undefined && estimate.approvedValue !== null && estimate.approvedValue !== '')
    ? parseFloat(estimate.approvedValue) : parseFloat(estimate.total);
  const payments = estimate.payments || [];
  const payIdx = payments.findIndex(p => p.id === payId);
  const totalPaidSoFar = payments.slice(0, payIdx + 1).reduce((s, p) => s + parseFloat(p.amount || 0), 0);
  const totalPaidAll = payments.reduce((s, p) => s + parseFloat(p.amount || 0), 0);
  const balance = contractVal - totalPaidAll;

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF('p', 'mm', 'a5');
  const W = 148;
  const goldC  = [193, 154, 107];
  const blackC = [0, 0, 0];
  const whiteC = [255, 255, 255];
  const greenC = [76, 175, 80];
  const redC   = [244, 67, 54];
  const grayBg = [248, 248, 248];

  // ── Header ──
  doc.setFillColor(...blackC);
  doc.rect(0, 0, W, 28, 'F');
  doc.setTextColor(...goldC);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('I N T E R I O R C R E W', W / 2, 11, { align: 'center' });
  doc.setFontSize(8);
  doc.setFont('helvetica', 'italic');
  doc.setTextColor(160, 160, 160);
  doc.text('Transforming Spaces, Enriching Lives', W / 2, 17, { align: 'center' });
  doc.setFontSize(7.5);
  doc.setTextColor(180, 180, 180);
  doc.text('interiorcrewco@gmail.com', W / 2, 22.5, { align: 'center' });

  // ── Title band ──
  doc.setFillColor(...goldC);
  doc.rect(0, 28, W, 10, 'F');
  doc.setTextColor(...blackC);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('PAYMENT RECEIPT', W / 2, 35, { align: 'center' });

  let y = 44;

  // ── Receipt No + Date ──
  doc.setFillColor(...grayBg);
  doc.rect(5, y, W - 10, 8, 'F');
  doc.setTextColor(...blackC);
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.text(`Receipt No: ${payment.id}`, 8, y + 5.5);
  doc.text(`Date: ${payment.date}`, W - 8, y + 5.5, { align: 'right' });
  y += 12;

  // ── Customer Info ──
  doc.setFillColor(25, 25, 25);
  doc.rect(5, y, W - 10, 6.5, 'F');
  doc.setTextColor(...whiteC);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.text('CUSTOMER DETAILS', 8, y + 4.5);
  y += 6.5;
  doc.setFillColor(...grayBg);
  doc.rect(5, y, W - 10, 18, 'F');
  doc.setTextColor(...blackC);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(`Name:  ${customerName}`, 8, y + 5);
  doc.text(`Email:  ${customerEmail}`, 8, y + 10.5);
  doc.text(`Phone:  ${customerPhone}`, 8, y + 16);
  y += 22;

  // ── Estimate Ref ──
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(80, 80, 80);
  doc.text(`Estimate Ref:  Rev #${estimate.revisionNumber || 1}   |   Estimate Date: ${estimate.date}`, 8, y);
  y += 8;

  // ── Payment Details ──
  doc.setFillColor(25, 25, 25);
  doc.rect(5, y, W - 10, 6.5, 'F');
  doc.setTextColor(...whiteC);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.text('PAYMENT DETAILS', 8, y + 4.5);
  y += 8;

  doc.setFillColor(232, 245, 233);
  doc.rect(5, y, W - 10, 14, 'F');
  doc.setDrawColor(...greenC);
  doc.setLineWidth(0.5);
  doc.rect(5, y, W - 10, 14);
  doc.setTextColor(27, 94, 32);
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text(`Rs. ${parseFloat(payment.amount).toLocaleString('en-IN')}`, W / 2, y + 9, { align: 'center' });
  y += 18;

  const detailRows = [
    ['Stage',       payment.stage],
    ['Mode',        payment.mode + (payment.reference ? ` — Ref: ${payment.reference}` : '')],
    ['Recorded by', payment.recordedBy || 'admin'],
    ...(payment.note ? [['Note', payment.note]] : []),
  ];
  detailRows.forEach(([lbl, val], i) => {
    doc.setFillColor(i % 2 === 0 ? 248 : 255, i % 2 === 0 ? 248 : 255, i % 2 === 0 ? 248 : 255);
    doc.rect(5, y, W - 10, 7, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(80, 80, 80);
    doc.text(lbl + ':', 8, y + 5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(...blackC);
    doc.text(String(val).length > 55 ? String(val).substring(0, 55) + '...' : String(val), 42, y + 5);
    y += 7;
  });
  y += 6;

  // ── Account Summary ──
  doc.setFillColor(25, 25, 25);
  doc.rect(5, y, W - 10, 6.5, 'F');
  doc.setTextColor(...whiteC);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.text('ACCOUNT SUMMARY', 8, y + 4.5);
  y += 8;

  const summaryRows = [
    ['Contract Value',    `Rs. ${contractVal.toLocaleString('en-IN')}`,      blackC],
    ['Total Received',    `Rs. ${totalPaidSoFar.toLocaleString('en-IN')}`,   greenC],
    ['Balance Remaining', `Rs. ${balance.toLocaleString('en-IN')}`,          balance > 0 ? redC : greenC],
  ];
  summaryRows.forEach(([lbl, val, col], i) => {
    doc.setFillColor(i % 2 === 0 ? 248 : 255, i % 2 === 0 ? 248 : 255, i % 2 === 0 ? 248 : 255);
    doc.rect(5, y, W - 10, 8, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(60, 60, 60);
    doc.text(lbl, 8, y + 5.5);
    doc.setTextColor(...col);
    doc.text(val, W - 8, y + 5.5, { align: 'right' });
    y += 8;
  });
  y += 10;

  // ── Signature line ──
  doc.setDrawColor(180, 180, 180);
  doc.setLineWidth(0.3);
  doc.line(W - 65, y, W - 8, y);
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7.5);
  doc.setTextColor(120, 120, 120);
  doc.text('Authorized Signature', W - 36, y + 4, { align: 'center' });
  y += 12;

  // ── Footer ──
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...goldC);
  doc.text('Thank you for choosing InteriorCrew!', W / 2, y, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(120, 120, 120);
  doc.text('interiorcrewco@gmail.com', W / 2, y + 5, { align: 'center' });

  doc.setDrawColor(...blackC);
  doc.setLineWidth(0.8);
  doc.rect(3, 3, 142, 204);

  doc.save(`InteriorCrew_Receipt_${payment.id}_${customerName.replace(/\s+/g,'_')}.pdf`);
}

// ── Edit Estimate: reconstruct wizard state from saved data ───
function editEstimate(index) {
  const user = getCurrentUser();
  window._modalUnsavedChanges = false;

  if (user.role === 'customer') {
    alert('Customers can only view estimates. Editing is not allowed.');
    return;
  }
  if (user.role === 'manager') {
    if (typeof checkManagerEstimatePermission === 'function' && !checkManagerEstimatePermission()) {
      alert('\u26d4 Read-Only Mode\n\nYour 30-day estimate permission has expired.\nYou can view estimates but cannot edit them.\nContact admin to renew your access.');
      return;
    }
  }
  
  editEstimateIndex = index;
  let estimates = getFromStorage(STORAGE_KEYS.estimates);
  const customers = getFromStorage(STORAGE_KEYS.customers);

  if (user.role === 'manager') {
    const mgrIds = customers.filter(c => c.managerId == user.managerId).map(c => c.id);
    estimates = estimates.filter(e => mgrIds.includes(e.customerId));
  }

  const estimate = estimates[index];
  if (!estimate) { alert('Estimate not found. Please refresh the list and try again.'); return; }
  const CLOSED_STATUSES = ['Approved', 'Completed', 'NA', 'Rejected'];
  if (user.role === 'manager' && CLOSED_STATUSES.includes(estimate.status)) {
    alert('Managers cannot edit closed estimates (Approved/NA/Rejected).');
    return;
  }
  

  // ── Init product counter ──
  const allEstimates = getFromStorage(STORAGE_KEYS.estimates);
  let maxProductId = 0;
  allEstimates.forEach(est => (est.products||[]).forEach(p => { if (p.id > maxProductId) maxProductId = p.id; }));
  estimationProductCounter = maxProductId + 1;

  // Deep copy so wizard edits never mutate the stored estimate before Save
  estimationProducts = JSON.parse(JSON.stringify(estimate.products || []));
  // Legacy estimates may contain missing/duplicate product ids — make them unique
  const _seenIds = new Set();
  estimationProducts.forEach(p => {
    if (p.id == null || _seenIds.has(p.id)) p.id = estimationProductCounter++;
    _seenIds.add(p.id);
    p.dimensions = p.dimensions || { width: 0, height: 0, depth: 0 };
    p.materials  = p.materials  || { plywood: '', laminate: '', hardware: '', handles: [] };
    p.costs      = p.costs      || { combinationRate: 0, hardwareAddOn: 0, materialCost: 0, total: 0 };
  });
  editingProductId = null;

  // ── Refresh auto-priced dimension products against the current pricing config ──
  // Manual and custom-rate products are preserved as-is; unknown material combos keep their saved rate.
  estimationProducts.forEach(p => {
    if (p.manualRate > 0) return;
    if (p.customRate > 0) return;
    if (!p.materials?.plywood || !p.materials?.laminate) return;
    if (!(p.dimensions?.width > 0) || !(p.dimensions?.height > 0)) return;
    const r = _estAutoRate(p.materials.plywood, p.materials.laminate, p.materials.hardware, p.materials.channelGrade, p.roomName, p.productType);
    if (!r.found || r.total === 0) return;
    const _cqty = p.customQty || 0;
    const _area = Math.ceil(_cqty > 0 ? _cqty : (p.dimensions.width * p.dimensions.height) / 144);
    p.ratePerSqFt = r.total;
    p.area        = _area;
    p.costs = { ...p.costs, combinationRate: r.combinationRate, hardwareAddOn: r.hardwareAddOn, channelAddOn: r.channelAddOn, materialCost: _area * r.total, total: _area * r.total };
  });

  // ── Reconstruct _wiz state from saved estimate ──
  _wizReset();
  _wiz.isEditMode        = true;
  _wiz.editEstimateId    = estimate.id;
  _wiz.editEstimateIndex = index;
  _wiz.savedStatus       = estimate.status || 'Draft';
  _wiz.savedNotes        = estimate.notes  || '';
  _wiz.isNewCustomer     = false;
  _wiz.customerId        = estimate.customerId;

  // Property
  const knownProps = ['1BHK','2BHK','3BHK','4BHK','Villa','Custom'];
  if (knownProps.includes(estimate.property)) {
    _wiz.property = estimate.property;
  } else {
    _wiz.property = 'Custom';
    _wiz.customPropertyText = estimate.property || '';
  }

  // Reverse lookup maps
  const ROOM_LABEL_TO_KEY = {};
  WIZ_ROOMS.forEach(r => { ROOM_LABEL_TO_KEY[r.label] = r.key; });

  // Stored material keys → wizard chip labels. Unknown values pass through unchanged so they are never silently remapped.
  const toWizPly = v => WIZ_KEY_TO_PLY[v] || v;
  const toWizLam = v => WIZ_KEY_TO_LAM[v] || v;

  // Group saved products by room
  const roomGroups = {};
  estimationProducts.forEach(p => {
    const rl = p.roomName || 'General';
    if (!roomGroups[rl]) roomGroups[rl] = [];
    roomGroups[rl].push(p);
  });

  // General room → addons
  (roomGroups['General'] || []).forEach(p => {
    p._wizRef = `addon::${p.productType}`;
    if (!_wiz.addons.includes(p.productType)) _wiz.addons.push(p.productType);
    // Restore addonData so navigating Back from Step 6 doesn't wipe saved rates/qty
    if (p.manualRate > 0) {
      const isLumpSum = p.manualQty === 1 && (p.notes || '').startsWith('Lump sum:');
      _wiz.addonData[p.productType] = isLumpSum
        ? { type: 'lumpsum', amount: String(p.manualRate), qty: '', rate: '' }
        : { type: 'qtyrate', amount: '', qty: String(p.manualQty || ''), rate: String(p.manualRate || '') };
    }
    // If it's a custom addon (not in WIZ_ADDONS), restore it to customAddons list
    if (!WIZ_ADDONS.includes(p.productType)) {
      if (!_wiz.customAddons) _wiz.customAddons = [];
      if (!_wiz.customAddons.includes(p.productType)) _wiz.customAddons.push(p.productType);
    }
  });

  // Per-room "Default Materials": use what was saved with the estimate, else derive from the room's own items
  const savedRoomMats = estimate.roomMaterials || {};
  function _roomMatsFor(key, products) {
    const base = WIZ_ROOM_DEFAULTS[key] || _wiz.globalMaterials;
    if (savedRoomMats[key]) return { ...base, ...savedRoomMats[key] };
    const src = products.find(p => !(p.manualRate > 0) && p.materials?.plywood);
    if (!src) return { ...base };
    return {
      plywood:      toWizPly(src.materials.plywood),
      laminate:     src.materials.laminate ? toWizLam(src.materials.laminate) : base.laminate,
      hingeGrade:   src.materials.hardware     || base.hingeGrade,
      channelGrade: src.materials.channelGrade || base.channelGrade
    };
  }

  const newCfg = (productType, rm, extra) => ({
    productType, checked: false, isAccessory: false, isManualRate: false,
    plywood: rm.plywood, laminate: rm.laminate, hingeGrade: rm.hingeGrade, channelGrade: rm.channelGrade,
    handles: [], notes: '', width: '', height: '', depth: '',
    manualQty: '', manualRate: '', customRate: '', customQty: '',
    expanded: false, lumpSumMode: false, ...extra
  });

  function _fillCfgFromProduct(cfg, p, rm) {
    cfg.checked      = true;
    cfg.width        = p.dimensions?.width  || '';
    cfg.height       = p.dimensions?.height || '';
    cfg.depth        = p.dimensions?.depth  || '';
    cfg.plywood      = p.materials?.plywood  ? toWizPly(p.materials.plywood)  : rm.plywood;
    cfg.laminate     = p.materials?.laminate ? toWizLam(p.materials.laminate) : rm.laminate;
    cfg.hingeGrade   = p.materials?.hardware     || rm.hingeGrade;
    cfg.channelGrade = p.materials?.channelGrade || rm.channelGrade;
    cfg.handles      = [...(p.materials?.handles || [])];
    cfg.notes        = _wizStripHandlesNote(p.notes);
    if (p.manualRate > 0) {
      if (!cfg.isAccessory) cfg.isManualRate = true;
      // Accessory lump sum: saved with qty 1 (new) or qty 0 (older saves that priced it at ₹0)
      cfg.lumpSumMode = !!(cfg.isAccessory && (p.lumpSum || !(p.manualQty > 0)));
      if (cfg.lumpSumMode && !(p.manualQty > 0)) {
        p.manualQty = 1; p.area = 1; p.lumpSum = true;
        p.costs.materialCost = p.manualRate; p.costs.total = p.manualRate;
      }
      cfg.manualRate = String(p.manualRate);
      cfg.manualQty  = cfg.lumpSumMode ? '' : String(p.manualQty || '');
    }
    cfg.customRate = p.customRate > 0 ? String(p.customRate) : '';
    cfg.customQty  = p.customQty  > 0 ? String(p.customQty)  : '';
  }

  Object.entries(roomGroups).forEach(([roomLabel, products]) => {
    if (roomLabel === 'General') return;
    const wizKey = ROOM_LABEL_TO_KEY[roomLabel];
    const key    = wizKey || roomLabel;
    if (wizKey) {
      if (!_wiz.rooms.includes(wizKey)) _wiz.rooms.push(wizKey);
    } else {
      if (!_wiz.customRooms) _wiz.customRooms = [];
      if (!_wiz.customRooms.includes(roomLabel)) _wiz.customRooms.push(roomLabel);
    }
    const rm = _roomMatsFor(key, products);
    _wiz.roomMaterials[key] = rm;
    const rawItems  = wizKey ? WIZ_ROOM_ITEMS[wizKey] : null;
    const tmplItems = rawItems === 'bedroom' ? WIZ_BEDROOM_ITEMS : (rawItems || []);
    const items = tmplItems.map(t => newCfg(t.productType, rm, { isAccessory: !!t.accessory, isManualRate: !!t.manualRate }));
    products.forEach(p => {
      // Duplicate product types in one room each get their own config slot instead of overwriting each other
      let cfg = items.find(ci => ci.productType === p.productType && !ci.checked);
      if (!cfg) { cfg = newCfg(p.productType, rm, { isManualRate: p.manualRate > 0 }); items.push(cfg); }
      _fillCfgFromProduct(cfg, p, rm);
      p._wizRef = `${key}::${items.indexOf(cfg)}`;
    });
    _wiz.roomConfig[key] = { items };
  });

  // Open wizard at summary — user can navigate Back to change rooms/materials
  _wiz.step = 6;
  _wiz._editSummaryIdx = null;
  _wiz.originalQuoteContent = JSON.stringify(_wizQuoteContent());
  _wizRender();
}

// ── Sync customer projectStatus based on all their estimates ──────────────────
// Rules:
//  • At least one Approved → customer stays at their current status (handled by Approved path)
//  • ALL estimates are Rejected → mark customer as Rejected
//  • ANY estimate is Approved, None Rejected (all NA/Draft/…) → no change here (Approved path above handles it)
function _syncCustomerStatusFromEstimates(quote, estimates) {
  if (quote.status !== 'Approved') return;
  const customers = getFromStorage(STORAGE_KEYS.customers);
  const customer = customers.find(candidate => _estimateMatchesCustomer(quote, candidate));
  if (!customer || customer.startedDate || customer.endDate) return;
  if (!['Draft', 'Rejected', 'InProgress'].includes(customer.projectStatus || 'Draft')) return;
  if (estimates.some(other => other !== quote && other.status === 'Approved' && _estimateMatchesCustomer(other, customer))) return;
  customer.projectStatus = 'Approved';
  saveToStorage(STORAGE_KEYS.customers, customers);
}

// ── Update existing estimate (called from _wizSave when isEditMode) ──
function _wizQuoteContent() {
  return {
    notes: (_wiz.savedNotes || '').trim(),
    products: _wizProductsForSave(),
    roomMaterials: _wiz.roomMaterials || {},
    property: _wiz.property === 'Custom' ? (_wiz.customPropertyText || 'Custom') : _wiz.property
  };
}

function _wizUpdate() {
  const user = getCurrentUser();
  _wiz.savedNotes = (document.getElementById('wiz_notes')?.value  || '').trim();
  const status    =  document.getElementById('wiz_status')?.value || 'Draft';

  const content = _wizQuoteContent();
  const contentChanged = JSON.stringify(content) !== _wiz.originalQuoteContent;
  if (contentChanged && estimationProducts.length === 0) { alert('Please add at least one product to the estimate.'); return; }

  let allEstimates = getFromStorage(STORAGE_KEYS.estimates);
  const customers  = getFromStorage(STORAGE_KEYS.customers);

  let filteredEstimates = allEstimates;
  if (user.role === 'manager') {
    const mgrIds = customers.filter(c => c.managerId == user.managerId).map(c => c.id);
    filteredEstimates = allEstimates.filter(e => mgrIds.includes(e.customerId));
  }
  // Locate by id first (index can shift if the list changed while the wizard was open)
  let actualIdx = (_wiz.editEstimateId != null) ? allEstimates.findIndex(e => e.id === _wiz.editEstimateId) : -1;
  if (actualIdx === -1) {
    const byIndex = filteredEstimates[_wiz.editEstimateIndex];
    actualIdx = byIndex ? allEstimates.indexOf(byIndex) : -1;
  }
  if (actualIdx === -1) { alert('Could not locate estimate in storage.'); return; }

  const source = allEstimates[actualIdx];
  const statusChanged = status !== (source.status || 'Draft');
  let savedQuote = source;
  let createdRevision = false;
  if (contentChanged) {
    const grandTotal = estimationProducts.reduce((sum, product) => sum + (product.costs?.total || 0), 0);
    savedQuote = _appendEstimateRevision(allEstimates, source, {
      ...content,
      total: grandTotal.toFixed(2),
      status
    });
    if (!savedQuote) return;
    createdRevision = savedQuote !== source;
  } else if (statusChanged) {
    source.status = status;
    source.lastModified = new Date().toISOString();
  }
  if (contentChanged || statusChanged) {
    saveToStorage(STORAGE_KEYS.estimates, allEstimates);
    _syncCustomerStatusFromEstimates(savedQuote, allEstimates);
  }

  window._modalUnsavedChanges = false;
  closeModal();
  loadEstimates();
  if (typeof loadCustomers === 'function') loadCustomers();
  if (typeof loadDashboardData === 'function') loadDashboardData();

  if (contentChanged) alert(`Estimate revision #${savedQuote.revisionNumber || 1} ${createdRevision ? 'created' : 'updated'}.`);
  else if (statusChanged) alert(`Status updated for revision #${source.revisionNumber || 1}.`);

  estimationProducts = [];
  estimationProductCounter = 1;
  editingProductId = null;
  editEstimateIndex = null;
  _wizReset();
}

function _nextEstimateRevision(estimates, quote) {
  const customer = quote.customerId != null
    ? getFromStorage(STORAGE_KEYS.customers).find(candidate => String(candidate.id) === String(quote.customerId))
    : null;
  return estimates.reduce((highest, estimate) => {
    const sameCustomer = quote.customerId != null
      ? (estimate.customerId != null
        ? String(estimate.customerId) === String(quote.customerId)
        : customer && _estimateMatchesCustomer(estimate, customer))
      : quote.customerEmail && estimate.customerId == null && estimate.customerEmail === quote.customerEmail;
    return sameCustomer ? Math.max(highest, Number(estimate.revisionNumber) || 1) : highest;
  }, Number(quote.revisionNumber) || 0) + 1;
}

function _appendEstimateRevision(estimates, estimate, changes) {
  const now = new Date();
  const localDate = now.toLocaleDateString('en-IN');
  const dateParts = String(estimate.date || '').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  const isoParts = String(estimate.date || '').match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  const quoteDate = dateParts ? `${Number(dateParts[1])}/${Number(dateParts[2])}/${dateParts[3]}`
    : isoParts ? `${Number(isoParts[3])}/${Number(isoParts[2])}/${isoParts[1]}` : '';
  if (quoteDate === localDate) {
    if (estimate.status === 'Approved' && !confirm('Update this approved quote? Its approved value and recorded payments will remain unchanged.')) return null;
    Object.assign(estimate, changes, { lastModified: now.toISOString() });
    return estimate;
  }
  const { payments, approvedValue, ...source } = estimate;
  const revised = {
    ...source,
    ...changes,
    status: changes.status === 'Approved' && estimate.status === 'Approved' ? 'Draft' : (changes.status || 'Draft'),
    id: now.getTime(),
    revisionNumber: _nextEstimateRevision(estimates, estimate),
    date: localDate,
    lastModified: now.toISOString()
  };
  estimates.push(revised);
  return revised;
}

function approveEstimate(index, quoteKey) {
  const user = getCurrentUser();
  const isManager = user?.role === 'manager';
  if (user?.role !== 'admin' && (!isManager || (typeof checkManagerEstimatePermission === 'function' && !checkManagerEstimatePermission()))) return;
  const estimates = getFromStorage(STORAGE_KEYS.estimates);
  const scoped = _estimateRoleScope(estimates, getFromStorage(STORAGE_KEYS.customers), user);
  const estimate = scoped[index];
  if (!estimate || _estimatePaymentKey(estimate) !== quoteKey || ['Approved', 'Completed'].includes(estimate.status)) return;
  if (isManager && ['NA', 'Rejected'].includes(estimate.status)) return;
  if (!confirm(`Approve quote revision #${Number(estimate.revisionNumber) || 1}?`)) return;
  estimate.status = 'Approved';
  estimate.lastModified = new Date().toISOString();
  saveToStorage(STORAGE_KEYS.estimates, estimates);
  _syncCustomerStatusFromEstimates(estimate, estimates);
  loadEstimates();
  if (typeof loadCustomers === 'function') loadCustomers();
  if (typeof loadDashboardData === 'function') loadDashboardData();
}

function updateEstimate(event, index) {
  event.preventDefault();
  
  // Check if products have been added
  if (estimationProducts.length === 0) {
    alert('?? Please add at least one product to the estimate!');
    return;
  }
  
  const user = getCurrentUser();
  let estimates = getFromStorage(STORAGE_KEYS.estimates);
  let customers = getFromStorage(STORAGE_KEYS.customers);
  
  // Apply same filtering as loadEstimates to get correct estimate
  let filteredEstimates = estimates;
  if (user && user.role === 'manager') {
    const managerCustomerIds = customers
      .filter(c => c.managerId == user.managerId)
      .map(c => c.id);
    filteredEstimates = estimates.filter(e => managerCustomerIds.includes(e.customerId));
  } else if (user && user.role === 'customer') {
    const customerId = user.customerId || null;
    if (customerId) {
      filteredEstimates = estimates.filter(e => e.customerId === customerId);
    } else {
      filteredEstimates = estimates.filter(e => e.customerEmail === user.email);
    }
  }
  
  // Get the estimate from filtered array using index
  const estimate = filteredEstimates[index];
  if (!estimate) {
    alert('Estimate not found!');
    return;
  }
  
  // Find the actual index in the full estimates array
  const actualIndex = estimates.findIndex(e => e.id === estimate.id || (e.customerId === estimate.customerId && e.date === estimate.date && e.revisionNumber === estimate.revisionNumber));
  if (actualIndex === -1) {
    alert('Could not locate estimate in storage!');
    return;
  }
  
  // Calculate total from products
  const grandTotal = estimationProducts.reduce((sum, p) => sum + p.costs.total, 0);
  
  const revised = _appendEstimateRevision(estimates, estimates[actualIndex], {
    total: grandTotal.toFixed(2),
    status: document.getElementById('editEstStatus').value,
    notes: document.getElementById('editEstNotes').value || '',
    products: estimationProducts
  });
  if (!revised) return;

  saveToStorage(STORAGE_KEYS.estimates, estimates);
  _syncCustomerStatusFromEstimates(revised, estimates);
  
  closeModal();
  loadEstimates();
  if (typeof loadCustomers === 'function') loadCustomers();
  loadDashboardData();
  
  alert('? Estimate updated successfully!\n\n' +
        `Products: ${estimationProducts.length}\n` +
        `Total Amount: ₹${grandTotal.toLocaleString('en-IN')}` +
        (user.role === 'customer' ? '\n\nYour changes have been saved!' : ''));
  
  // Reset products array and counter (will be recalculated on next use)
  estimationProducts = [];
  estimationProductCounter = 1;
  editEstimateIndex = null;
  editingProductId = null; // Reset editing state
}

// ── Copy Estimate to Another Customer ──────────────────────────
let _copySrcIdx = null;

function copyEstimateToCustomer(estIdx) {
  const user = getCurrentUser();
  if (!user || user.role !== 'admin') return;
  const allEstimates = getFromStorage(STORAGE_KEYS.estimates);
  const allCustomers = getFromStorage(STORAGE_KEYS.customers);
  const src = allEstimates[estIdx];
  if (!src) return;
  _copySrcIdx = estIdx;

  const srcCust   = allCustomers.find(c => c.id === src.customerId);
  const srcName   = srcCust ? srcCust.name : (src.customerName || 'Unknown');
  const itemCount = (src.products || []).length;
  const total     = parseFloat(src.total || 0).toLocaleString('en-IN');

  // All customers except the source
  const targets   = allCustomers.filter(c => c.name && c.id !== src.customerId);
  const ACT_ST    = ['Approved', 'InProgress', 'Started'];
  const active    = targets.filter(c =>  ACT_ST.includes(c.projectStatus));
  const others    = targets.filter(c => !ACT_ST.includes(c.projectStatus) && c.projectStatus !== 'Completed');
  const completed = targets.filter(c =>  c.projectStatus === 'Completed');
  const opt = c => '<option value="' + c.id + '">' + c.name +
    (c.projectName ? ' \u2013 ' + c.projectName : '') +
    (c.phone ? ' (' + c.phone + ')' : '') +
    (c.projectStatus ? ' [' + c.projectStatus + ']' : '') + '</option>';

  let optHtml = '<option value="">-- Select Customer --</option>';
  if (active.length)    optHtml += '<optgroup label="Active Projects ('+active.length+')">'+ active.map(opt).join('') +'</optgroup>';
  if (others.length)    optHtml += '<optgroup label="Other Customers ('+others.length+')">'+ others.map(opt).join('') +'</optgroup>';
  if (completed.length) optHtml += '<optgroup label="Completed Projects ('+completed.length+')">'+ completed.map(opt).join('') +'</optgroup>';
  if (!active.length && !others.length && !completed.length) optHtml += '<option value="" disabled>No other customers found</option>';

  const modalBody = document.getElementById('modalBody');
  modalBody.innerHTML = `
    <h3 style="color:#c19a6b;margin-bottom:16px;"><i class="fas fa-copy"></i> Copy Estimate to Another Customer</h3>
    <div style="background:#0d0d0d;border:1px solid #333;border-radius:8px;padding:12px;margin-bottom:20px;font-size:13px;color:#aaa;line-height:2;">
      <p style="margin:0;"><strong style="color:#888;">From:</strong> ${srcName}</p>
      <p style="margin:0;"><strong style="color:#888;">Items:</strong> ${itemCount} products &nbsp;|&nbsp; <strong style="color:#888;">Total:</strong> \u20b9${total}</p>
      <p style="margin:0;"><strong style="color:#888;">New Status:</strong> <span style="color:#FF9800;">Draft</span> (date reset to today)</p>
    </div>
    <div style="margin-bottom:12px;">
      <label style="color:#aaa;font-size:13px;display:block;margin-bottom:6px;">Search Customer</label>
      <div style="position:relative;margin-bottom:8px;">
        <i class="fas fa-search" style="position:absolute;left:10px;top:50%;transform:translateY(-50%);color:#555;font-size:12px;pointer-events:none;"></i>
        <input id="copyCustSearch" placeholder="Search by name, phone or project\u2026"
          style="width:100%;padding:10px 10px 10px 32px;background:#0a0a0a;border:1px solid #333;color:#fff;border-radius:6px;font-size:14px;box-sizing:border-box;"
          oninput="_copyEstimateFilterCustomers()">
      </div>
      <select id="copyCustSelect" size="7"
        style="width:100%;background:#0a0a0a;border:1px solid #333;color:#fff;border-radius:6px;font-size:13px;padding:4px;">
        ${optHtml}
      </select>
    </div>
    <div style="display:flex;gap:8px;margin-top:16px;">
      <button onclick="_confirmCopyEstimate()" class="btn-primary" style="flex:1;"><i class="fas fa-copy"></i> Copy Estimate</button>
      <button onclick="closeModal()" style="padding:12px 20px;background:#333;color:#aaa;border:none;border-radius:6px;cursor:pointer;font-size:14px;font-weight:600;">Cancel</button>
    </div>
  `;
  document.getElementById('modal').style.display = 'block';
}

function _copyEstimateFilterCustomers() {
  const q = (document.getElementById('copyCustSearch')?.value || '').toLowerCase().trim();
  const allCustomers = getFromStorage(STORAGE_KEYS.customers);
  const allEstimates = getFromStorage(STORAGE_KEYS.estimates);
  const src = allEstimates[_copySrcIdx];
  const targets = allCustomers.filter(c => c.name && c.id !== (src ? src.customerId : null));
  const hit = c => !q ||
    (c.name || '').toLowerCase().includes(q) ||
    (c.phone || '').includes(q) ||
    (c.projectName || '').toLowerCase().includes(q);
  const ACT_ST    = ['Approved', 'InProgress', 'Started'];
  const active    = targets.filter(c => hit(c) &&  ACT_ST.includes(c.projectStatus));
  const others    = targets.filter(c => hit(c) && !ACT_ST.includes(c.projectStatus) && c.projectStatus !== 'Completed');
  const completed = targets.filter(c => hit(c) &&  c.projectStatus === 'Completed');
  const opt = c => '<option value="' + c.id + '">' + c.name +
    (c.projectName ? ' \u2013 ' + c.projectName : '') +
    (c.phone ? ' (' + c.phone + ')' : '') +
    (c.projectStatus ? ' [' + c.projectStatus + ']' : '') + '</option>';
  let html = '<option value="">-- Select Customer --</option>';
  if (active.length)    html += '<optgroup label="Active Projects (' + active.length + ')">'+ active.map(opt).join('') +'</optgroup>';
  if (others.length)    html += '<optgroup label="Other Customers (' + others.length + ')">'+ others.map(opt).join('') +'</optgroup>';
  if (completed.length) html += '<optgroup label="Completed Projects (' + completed.length + ')">'+ completed.map(opt).join('') +'</optgroup>';
  if (!active.length && !others.length && !completed.length)
    html += q ? '<option value="" disabled>No customers match \u201c' + q + '\u201d</option>'
              : '<option value="" disabled>No other customers found</option>';
  if (sel) sel.innerHTML = html;
}

function _confirmCopyEstimate() {
  const sel      = document.getElementById('copyCustSelect');
  const newCustId = sel ? parseInt(sel.value) : 0;
  if (!newCustId) { alert('Please select a target customer.'); return; }
  const allEstimates = getFromStorage(STORAGE_KEYS.estimates);
  const allCustomers = getFromStorage(STORAGE_KEYS.customers);
  const src = allEstimates[_copySrcIdx];
  if (!src) { alert('Source estimate not found!'); return; }
  const newCust = allCustomers.find(c => c.id === newCustId);
  if (!newCust) { alert('Target customer not found!'); return; }
  const srcName = (allCustomers.find(c => c.id === src.customerId) || {}).name || src.customerName || 'unknown';
  const copy = JSON.parse(JSON.stringify(src));
  copy.id             = Date.now();
  copy.customerId     = newCustId;
  copy.customerName   = newCust.name;
  copy.customerEmail  = newCust.email || '';
  copy.customerPhone  = newCust.phone || '';
  copy.date           = new Date().toLocaleDateString('en-IN');
  copy.lastModified   = new Date().toISOString();
  copy.status         = 'Draft';
  copy.revisionNumber = _nextEstimateRevision(allEstimates, { customerId: newCustId });
  copy.approvedValue  = undefined;
  copy.payments       = [];
  copy.notes          = src.notes || '';
  allEstimates.push(copy);
  saveToStorage(STORAGE_KEYS.estimates, allEstimates);
  closeModal();
  loadEstimates();
  alert('\u2705 Estimate copied to ' + newCust.name + ' as Draft.\n\nYou can edit it from the estimates list.');
}

function deleteEstimate(index) {
  const user = getCurrentUser();
  if (user.role !== 'admin') {
    alert('Only admin can delete estimates.');
    return;
  }
  
  let estimates = getFromStorage(STORAGE_KEYS.estimates);
  const customers = getFromStorage(STORAGE_KEYS.customers);
  
  // Apply same filtering as loadEstimates (though admin sees all)
  let filteredEstimates = estimates;
  
  const estimate = filteredEstimates[index];
  
  // Admin has full delete access (no status restrictions)
  
  if (confirm('Are you sure you want to delete this estimate?')) {
    estimates.splice(index, 1);
    saveToStorage(STORAGE_KEYS.estimates, estimates);
    loadEstimates();
    loadDashboardData();
  }
}

// Edit a single product directly from the View Estimate modal
function editProductFromView(estimateIndex, productId) {
  const user = getCurrentUser();
  
  // Prevent customers from editing products
  if (user.role === 'customer') {
    alert('Customers can only view estimates. Editing is not allowed.');
    return;
  }
  
  let estimates = getFromStorage(STORAGE_KEYS.estimates);
  const customers = getFromStorage(STORAGE_KEYS.customers);
  
  // Apply same filtering as loadEstimates
  if (user && user.role === 'manager') {
    const managerCustomerIds = customers
      .filter(c => c.managerId == user.managerId)
      .map(c => c.id);
    estimates = estimates.filter(e => managerCustomerIds.includes(e.customerId));
  } else if (user && user.role === 'customer') {
    const customerId = user.customerId || null;
    if (customerId) {
      estimates = estimates.filter(e => e.customerId === customerId);
    } else {
      estimates = estimates.filter(e => e.customerEmail === user.email);
    }
  }
  
  const estimate = estimates[estimateIndex];
  if (!estimate) { alert('Estimate not found.'); return; }
  
  // Prevent managers from editing products in closed estimates (admin has full access)
  const CLOSED_STATUSES = ['Approved', 'Completed', 'NA', 'Rejected'];
  if (user.role === 'manager' && CLOSED_STATUSES.includes(estimate.status)) {
    alert('Managers cannot edit products in closed estimates (Approved/NA/Rejected).');
    return;
  }

  const product = estimate.products.find(p => p.id === productId);
  if (!product) { alert('Product not found.'); return; }

  window._modalUnsavedChanges = false; // reset; will be set true on first change

  // Build edit modal - use pricingConfiguration from getPricingConfiguration() (respects saved config)
  const _pricingConfig = (typeof getPricingConfiguration === 'function') ? getPricingConfiguration() : null;

  // Room-specific product options
  const _roomProducts = (_EDIT_ROOM_PRODUCTS || {})[product.roomName] || _EDIT_ROOM_PRODUCTS_DEFAULT || [];
  const _allProdOpts  = [...new Set([..._roomProducts, product.productType])];

  // Build dropdown options — always include the product's CURRENT value so it is pre-selected
  // even if the stored value isn't in the standard list (e.g. 'BWP Grade', 'Basic' hardware)
  const _stdPlywood  = ['MR Grade','HDHMR','BWR Grade','BWP Grade','Marine Grade','WPC'];
  const _stdLaminate = ['Matte Finish','Gloss Finish','Textured Laminate','High Gloss','Acrylic','Veneer Finish'];
  const _plyList  = [...new Set([..._stdPlywood,  product.materials.plywood ].filter(Boolean))];
  const _lamList  = [...new Set([..._stdLaminate, product.materials.laminate].filter(Boolean))];

  const _hwRates = (_pricingConfig && _pricingConfig.hardwareRates) ? _pricingConfig.hardwareRates : HARDWARE_RATES;
  // Include current hardware in options even if not in configured rates
  const _hwKeys  = [...new Set([...Object.keys(_hwRates), product.materials.hardware].filter(Boolean))];

  const plywoodOpts   = _plyList.map(v =>
    `<option value="${v}" ${product.materials.plywood  === v ? 'selected' : ''}>${v}</option>`).join('');
  const laminateOpts  = _lamList.map(v =>
    `<option value="${v}" ${product.materials.laminate === v ? 'selected' : ''}>${v}</option>`).join('');
  const hardwareOpts  = _hwKeys.map(v =>
    `<option value="${v}" ${product.materials.hardware === v ? 'selected' : ''}>${v} (+₹${(_hwRates[v]||0)}/sq.ft)</option>`).join('');
  const productTypeOpts = _allProdOpts.map(v =>
    `<option value="${v}" ${product.productType === v ? 'selected' : ''}>${v}</option>`).join('');

  const isManualProduct = product.manualRate > 0;
  const isLumpsumProduct = isManualProduct && product.manualQty === 1 && (product.notes || '').startsWith('Lump sum:');

  const modalBody = document.getElementById('modalBody');
  modalBody.innerHTML = `
    <h3 style="color:#c19a6b; margin-bottom:5px;"><i class="fas fa-edit"></i> Edit Product</h3>
    <p style="color:#888; font-size:13px; margin-bottom:20px;">Estimate #${estimateIndex + 1} &nbsp;|&nbsp; Changes save directly to this estimate</p>

    <div style="background:#0d0d0d; border:2px solid #c19a6b; border-radius:8px; padding:20px;">

      <div style="display:grid; grid-template-columns:1fr 1fr; gap:15px; margin-bottom:15px;">
        <div>
          <label style="color:#aaa; font-size:13px;"><i class="fas fa-door-open"></i> Room Name</label>
          <input id="vpCalcRoomName" type="text" value="${product.roomName}" oninput="window._modalUnsavedChanges=true; _vpUpdateProductTypeOptions();" style="width:100%; padding:10px; background:#1a1a1a; border:1px solid #333; color:#fff; border-radius:4px; margin-top:5px;">
        </div>
        <div>
          <label style="color:#aaa; font-size:13px;"><i class="fas fa-couch"></i> Product Type</label>
          <select id="vpCalcProductType" oninput="window._modalUnsavedChanges=true; vpRecalc();" style="width:100%; padding:10px; background:#1a1a1a; border:1px solid #333; color:#fff; border-radius:4px; margin-top:5px;">${productTypeOpts}</select>
        </div>
      </div>

      <!-- Manual rate section (Qty × Rate / Lump Sum) -->
      <div id="vpManualSection" style="display:${isManualProduct ? 'block' : 'none'};">
        <div style="background:#1a1209; border:1px solid #FF980055; border-radius:6px; padding:12px; margin-bottom:15px;">
          <p style="color:#FF9800; font-size:12px; font-weight:600; margin:0 0 10px 0;"><i class="fas fa-calculator"></i> ${isLumpsumProduct ? 'Lump Sum Amount' : 'Qty × Rate Pricing'}</p>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
            <div>
              <label style="color:#aaa; font-size:13px;">Quantity <span style="color:#666; font-size:11px;">(units${isLumpsumProduct ? ' — set 1 for lump sum' : ''})</span></label>
              <input id="vpCalcManualQty" type="number" min="0" step="any" value="${product.manualQty || ''}" placeholder="e.g. 5" oninput="vpRecalc(); window._modalUnsavedChanges=true;" style="width:100%; padding:10px; background:#1a1a1a; border:1px solid #FF980088; color:#fff; border-radius:4px; margin-top:5px;">
            </div>
            <div>
              <label style="color:#aaa; font-size:13px;">Rate per unit (₹) <span style="color:#666; font-size:11px;">${isLumpsumProduct ? '(total amount for lump sum)' : ''}</span></label>
              <input id="vpCalcManualRate" type="number" min="0" step="any" value="${product.manualRate || ''}" placeholder="e.g. 3500" oninput="vpRecalc(); window._modalUnsavedChanges=true;" style="width:100%; padding:10px; background:#1a1a1a; border:1px solid #FF980088; color:#fff; border-radius:4px; margin-top:5px;">
            </div>
          </div>
        </div>
      </div>

      <!-- Dimension-based section -->
      <div id="vpDimensionSection" style="display:${isManualProduct ? 'none' : 'block'};">
        <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:15px; margin-bottom:15px;">
          <div>
            <label style="color:#aaa; font-size:13px;">Width (inches)</label>
            <input id="vpCalcWidth" type="number" value="${product.dimensions.width}" step="0.5" min="0" oninput="vpRecalc(); window._modalUnsavedChanges=true;" style="width:100%; padding:10px; background:#1a1a1a; border:1px solid #333; color:#fff; border-radius:4px; margin-top:5px;">
          </div>
          <div>
            <label style="color:#aaa; font-size:13px;">Height (inches)</label>
            <input id="vpCalcHeight" type="number" value="${product.dimensions.height}" step="0.5" min="0" oninput="vpRecalc(); window._modalUnsavedChanges=true;" style="width:100%; padding:10px; background:#1a1a1a; border:1px solid #333; color:#fff; border-radius:4px; margin-top:5px;">
          </div>
          <div>
            <label style="color:#aaa; font-size:13px;">Depth (inches)</label>
            <input id="vpCalcDepth" type="number" value="${product.dimensions.depth}" step="0.5" min="0" oninput="window._modalUnsavedChanges=true;" style="width:100%; padding:10px; background:#1a1a1a; border:1px solid #333; color:#fff; border-radius:4px; margin-top:5px;">
          </div>
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:15px; margin-bottom:15px;">
          <div>
            <label style="color:#aaa; font-size:13px;">Plywood Type</label>
            <select id="vpCalcPlywood" oninput="vpRecalc(); window._modalUnsavedChanges=true;" style="width:100%; padding:10px; background:#1a1a1a; border:1px solid #333; color:#fff; border-radius:4px; margin-top:5px;">${plywoodOpts}</select>
          </div>
          <div>
            <label style="color:#aaa; font-size:13px;">Laminate Type</label>
            <select id="vpCalcLaminate" oninput="vpRecalc(); window._modalUnsavedChanges=true;" style="width:100%; padding:10px; background:#1a1a1a; border:1px solid #333; color:#fff; border-radius:4px; margin-top:5px;">${laminateOpts}</select>
          </div>
        </div>

        <div style="display:grid; grid-template-columns:1fr 1fr; gap:15px; margin-bottom:15px;">
          <div>
            <label style="color:#aaa; font-size:13px;">Hardware</label>
            <select id="vpCalcHardware" oninput="vpRecalc(); window._modalUnsavedChanges=true;" style="width:100%; padding:10px; background:#1a1a1a; border:1px solid #333; color:#fff; border-radius:4px; margin-top:5px;">${hardwareOpts}</select>
          </div>
          <div>
            <label style="color:#aaa; font-size:13px;">Custom Rate ₹/sq.ft <span style="color:#555;font-size:11px;">(overrides config)</span></label>
            <input id="vpCalcCustomRate" type="number" min="0" step="any" value="${product.customRate||''}" placeholder="e.g. 950 (leave blank for auto)" oninput="vpRecalc(); window._modalUnsavedChanges=true;" style="width:100%; padding:10px; background:#1a1a1a; border:1px solid #c19a6b44; color:#fff; border-radius:4px; margin-top:5px;">
          </div>
        </div>
      </div>

      <div style="margin-bottom:15px;">
        <label style="color:#aaa; font-size:13px;">Notes</label>
        <input id="vpCalcNotes" type="text" value="${(product.notes || '').replace(/"/g, '&quot;')}" placeholder="Special notes..." oninput="window._modalUnsavedChanges=true;" style="width:100%; padding:10px; background:#1a1a1a; border:1px solid #333; color:#fff; border-radius:4px; margin-top:5px;">
      </div>

      <!-- Live Cost Preview -->
      <input type="hidden" id="vpCalcChannel" value="${product.materials?.channelGrade || ''}">
      <div id="vpCostPreview" style="background:#111; border:1px solid #333; border-radius:6px; padding:15px; margin-bottom:20px; font-size:13px; color:#aaa; line-height:2;">
        Loading...
      </div>

      <div style="display:flex; gap:10px;">
        <button onclick="saveProductFromView(${estimateIndex}, ${productId})" style="flex:1; background:#4CAF50; color:#fff; border:none; padding:12px; border-radius:6px; cursor:pointer; font-size:14px; font-weight:600;">
          <i class="fas fa-save"></i> Save Changes
        </button>
        <button onclick="_vpSafeCancel(${estimateIndex})" style="flex:1; background:#555; color:#fff; border:none; padding:12px; border-radius:6px; cursor:pointer; font-size:14px;">
          <i class="fas fa-times"></i> Cancel
        </button>
      </div>
    </div>
  `;

  // Run initial calculation display
  vpRecalc();
  requestAnimationFrame(vpRecalc);  // ensure DOM is settled before first calc
}

// Live recalculate cost preview in edit-product-from-view modal
function vpRecalc() {
  const pricingConfig = (typeof getPricingConfiguration === 'function') ? getPricingConfiguration() : null;

  // Detect mode: manual (Qty×Rate) or dimension-based
  const manualQtyEl  = document.getElementById('vpCalcManualQty');
  const manualRateEl = document.getElementById('vpCalcManualRate');
  const isManualMode = manualQtyEl && document.getElementById('vpManualSection')?.style.display !== 'none';

  if (isManualMode) {
    const mq = parseFloat(manualQtyEl?.value) || 0;
    const mr = parseFloat(manualRateEl?.value) || 0;
    const total = mq * mr;
    const preview = document.getElementById('vpCostPreview');
    if (preview) {
      preview.innerHTML = `
        <p style="margin:0;"><strong style="color:#FF9800;">Qty:</strong> ${mq} &times; <strong style="color:#FF9800;">Rate:</strong> &#x20B9;${mr}/unit</p>
        <p style="margin:4px 0 0 0; font-size:16px; font-weight:700; color:#4CAF50;">Product Total: &#x20B9;${total.toLocaleString('en-IN')}</p>
      `;
    }
    return;
  }

  const width       = parseFloat(document.getElementById('vpCalcWidth')?.value) || 0;
  const height      = parseFloat(document.getElementById('vpCalcHeight')?.value) || 0;
  const plywood     = document.getElementById('vpCalcPlywood')?.value || '';
  const laminate    = document.getElementById('vpCalcLaminate')?.value || '';
  const hardware    = document.getElementById('vpCalcHardware')?.value || '';
  const productType = document.getElementById('vpCalcProductType')?.value || '';
  const roomName    = (document.getElementById('vpCalcRoomName')?.value || '').trim();
  const customRate  = parseFloat(document.getElementById('vpCalcCustomRate')?.value) || 0;

  const area = Math.ceil((width * height) / 144);

  // Priority: 1) custom rate field  2) item override  3) combination rate
  let isOverride = false, isCustom = false;
  let combinationRate = 0, hardwareAddOn = 0;
  if (customRate > 0) {
    combinationRate = customRate;
    hardwareAddOn   = 0;
    isCustom        = true;
  } else {
    const overrideRate = roomName && productType ? pricingConfig?.itemOverrides?.[`${roomName}||${productType}`] : undefined;
    if (overrideRate !== undefined && overrideRate > 0) {
      combinationRate = overrideRate;
      hardwareAddOn   = 0;
      isOverride      = true;
    } else {
      if (pricingConfig?.combinationRates?.[plywood]?.[laminate] !== undefined) {
        combinationRate = pricingConfig.combinationRates[plywood][laminate];
      } else if (COMBINATION_RATES[plywood]?.[laminate] !== undefined) {
        combinationRate = COMBINATION_RATES[plywood][laminate];
      }
      if (pricingConfig?.hardwareRates?.[hardware] !== undefined) {
        hardwareAddOn = pricingConfig.hardwareRates[hardware];
      } else if (HARDWARE_RATES[hardware] !== undefined) {
        hardwareAddOn = HARDWARE_RATES[hardware];
      }
      hardwareAddOn += pricingConfig?.channelRates?.[document.getElementById('vpCalcChannel')?.value || 'Standard'] ?? 0;
    }
  }

  const ratePerSqFt  = combinationRate + hardwareAddOn;
  const materialCost = area * ratePerSqFt;
  const total        = materialCost;

  const preview = document.getElementById('vpCostPreview');
  if (preview) {
    preview.innerHTML = `
      <p style="margin:0;"><strong style="color:#c19a6b;">Area:</strong> Math.ceil(${width}" &times; ${height}" / 144) = <span style="color:#fff;">${area} sq.ft</span></p>
      ${isCustom
        ? `<p style="margin:0;"><strong style="color:#2196F3;">&#x26A1; Customer Custom Rate:</strong> &#x20B9;${customRate}/sq.ft</p>`
        : isOverride
          ? `<p style="margin:0;"><strong style="color:#FF9800;">&#x26A1; Item Override Rate:</strong> &#x20B9;${combinationRate}/sq.ft <span style="color:#666;font-size:11px;">(config override for ${productType})</span></p>`
          : `<p style="margin:0;"><strong style="color:#c19a6b;">Plywood + Laminate Rate:</strong> &#x20B9;${combinationRate}/sq.ft</p>
             <p style="margin:0;"><strong style="color:#c19a6b;">Hardware Add-on:</strong> +&#x20B9;${hardwareAddOn}/sq.ft</p>`
      }
      <p style="margin:0;"><strong style="color:#c19a6b;">Total Rate:</strong> &#x20B9;${ratePerSqFt}/sq.ft &times; ${area} sq.ft = <span style="color:#fff;">&#x20B9;${materialCost.toLocaleString('en-IN')}</span></p>
      <p style="margin:4px 0 0 0; font-size:16px; font-weight:700; color:#4CAF50;">Product Total: &#x20B9;${total.toLocaleString('en-IN')}</p>
    `;
  }
}

// Save the edited product back into the estimate
function saveProductFromView(estimateIndex, productId) {
  // Use saved pricing configuration, fall back to global constants
  const pricingConfig = (typeof getPricingConfiguration === 'function') ? getPricingConfiguration() : null;

  const productType = document.getElementById('vpCalcProductType').value;
  const roomName    = document.getElementById('vpCalcRoomName').value.trim();

  if (!roomName) { alert('Please enter a Room Name.'); return; }

  // Detect mode from visible section
  const _manualSec    = document.getElementById('vpManualSection');
  const isManualMode  = _manualSec && _manualSec.style.display !== 'none';

  const manualQtyVal  = parseFloat(document.getElementById('vpCalcManualQty')?.value) || 0;
  const manualRateVal = parseFloat(document.getElementById('vpCalcManualRate')?.value) || 0;
  const notesRaw      = (document.getElementById('vpCalcNotes')?.value || '').trim();

  const width       = parseFloat(document.getElementById('vpCalcWidth')?.value) || 0;
  const height      = parseFloat(document.getElementById('vpCalcHeight')?.value) || 0;
  const depth       = parseFloat(document.getElementById('vpCalcDepth')?.value) || 0;
  const plywood     = document.getElementById('vpCalcPlywood')?.value  || '';
  const laminate    = document.getElementById('vpCalcLaminate')?.value || '';
  const hardware    = document.getElementById('vpCalcHardware')?.value || '';
  const customRate  = parseFloat(document.getElementById('vpCalcCustomRate')?.value) || 0;

  if (!isManualMode && (width <= 0 || height <= 0)) {
    alert('Please enter valid Width and Height.'); return;
  }
  if (isManualMode && (manualQtyVal <= 0 || manualRateVal <= 0)) {
    alert('Please enter valid Qty and Rate.'); return;
  }

  let area = isManualMode ? manualQtyVal : Math.ceil((width * height) / 144);

  let combinationRate = 0, hardwareAddOn = 0, channelAddOn = 0, ratePerSqFt = 0, materialCost = 0, total = 0;
  let _vpCombinationRateFound = false; // used below after existingProd is resolved
  if (isManualMode) {
    ratePerSqFt  = manualRateVal;
    materialCost = manualQtyVal * manualRateVal;
    total        = materialCost;
    combinationRate = manualRateVal;
  } else {
    // Priority: custom rate > item override > combination rate
    if (customRate > 0) {
      combinationRate = customRate;
      hardwareAddOn   = 0;
      _vpCombinationRateFound = true; // explicit custom rate is always valid
    } else {
      const overrideRate = pricingConfig?.itemOverrides?.[`${roomName}||${productType}`];
      if (overrideRate !== undefined && overrideRate > 0) {
        combinationRate = overrideRate;
        hardwareAddOn   = 0;
        _vpCombinationRateFound = true; // item override is always valid
      } else {
        // Look up combination rate; track whether a match was found
        if (pricingConfig?.combinationRates?.[plywood]?.[laminate] !== undefined) {
          combinationRate = pricingConfig.combinationRates[plywood][laminate]; _vpCombinationRateFound = true;
        } else if (COMBINATION_RATES[plywood]?.[laminate] !== undefined) {
          combinationRate = COMBINATION_RATES[plywood][laminate]; _vpCombinationRateFound = true;
        }
        if (pricingConfig?.hardwareRates?.[hardware] !== undefined) {
          hardwareAddOn = pricingConfig.hardwareRates[hardware];
        } else if (HARDWARE_RATES[hardware] !== undefined) {
          hardwareAddOn = HARDWARE_RATES[hardware];
        }
        channelAddOn = pricingConfig?.channelRates?.[document.getElementById('vpCalcChannel')?.value || 'Standard'] ?? 0;
      }
    }
    ratePerSqFt  = combinationRate + hardwareAddOn + channelAddOn;
    materialCost = area * ratePerSqFt;
    total        = materialCost;
  }

  const user = getCurrentUser();
  let estimates = getFromStorage(STORAGE_KEYS.estimates);
  const customers = getFromStorage(STORAGE_KEYS.customers);
  
  // Apply same filtering as loadEstimates
  let filteredEstimates = estimates;
  if (user && user.role === 'manager') {
    const managerCustomerIds = customers
      .filter(c => c.managerId == user.managerId)
      .map(c => c.id);
    filteredEstimates = estimates.filter(e => managerCustomerIds.includes(e.customerId));
  } else if (user && user.role === 'customer') {
    const customerId = user.customerId || null;
    if (customerId) {
      filteredEstimates = estimates.filter(e => e.customerId === customerId);
    } else {
      filteredEstimates = estimates.filter(e => e.customerEmail === user.email);
    }
  }
  
  const estimate  = filteredEstimates[estimateIndex];
  if (!estimate) { alert('Estimate not found.'); return; }
  
  const prodIdx   = estimate.products.findIndex(p => p.id === productId);
  if (prodIdx === -1) { alert('Product not found.'); return; }

  // Update the product in place - preserve all existing fields not being changed here
  const existingProd = estimate.products[prodIdx];

  // If the combination-rate lookup above found nothing (e.g. plywood type missing from constants),
  // preserve the product's existing saved rate so editing a dimension doesn't zero out the cost.
  if (!isManualMode && !_vpCombinationRateFound && existingProd.costs?.combinationRate > 0) {
    combinationRate = existingProd.costs.combinationRate;
    ratePerSqFt     = combinationRate + hardwareAddOn + channelAddOn;
    materialCost    = area * ratePerSqFt;
    total           = materialCost;
  }

  // Keep area consistent with the wizard, which prices by Custom Qty when one is set
  if (!isManualMode && existingProd.customQty > 0) {
    area         = Math.ceil(existingProd.customQty);
    materialCost = area * ratePerSqFt;
    total        = materialCost;
  }

  // Build notes: for manual mode auto-generate calc string unless user typed a custom note
  let notesVal = notesRaw;
  if (isManualMode && !notesRaw) {
    const isLumpsum = manualQtyVal === 1;
    notesVal = isLumpsum
      ? `Lump sum: ₹${manualRateVal.toLocaleString('en-IN')}`
      : `${manualQtyVal} × ₹${manualRateVal}`;
  }

  const products = [...estimate.products];
  products[prodIdx] = {
    ...existingProd,
    productType,
    roomName,
    notes: notesVal !== '' ? notesVal : (existingProd.notes || ''),
    dimensions: { width, height, depth },
    area,
    ...(isManualMode ? {
      manualRate: manualRateVal,
      manualQty:  manualQtyVal,
      ratePerSqFt: manualRateVal,
      costs: { combinationRate: 0, hardwareAddOn: 0, materialCost: total, total }
    } : {
      materials: {
        ...existingProd.materials,  // preserve channelGrade, handles, hardwareCompany, plywoodCompany
        // Fall back to existing values if dropdown read was empty (prevents accidental overwrite)
        plywood:  plywood  || existingProd.materials.plywood,
        laminate: laminate || existingProd.materials.laminate,
        hardware: hardware || existingProd.materials.hardware
      },
      ratePerSqFt,
      costs: { combinationRate, hardwareAddOn, channelAddOn, materialCost, total },
      customRate: customRate > 0 ? customRate : 0,
      customQty:  existingProd.customQty || 0,
      manualRate: 0,
      manualQty:  0
    })
  };

  _saveProductRevision(estimates, estimate, products, customers, user);
}

function _saveProductRevision(estimates, estimate, products, customers, user) {
  const total = products.reduce((sum, product) => sum + product.costs.total, 0).toFixed(2);
  const revised = _appendEstimateRevision(estimates, estimate, { products, total });
  if (!revised) return;
  saveToStorage(STORAGE_KEYS.estimates, estimates);
  window._modalUnsavedChanges = false;
  loadEstimates();
  if (typeof loadCustomers === 'function') loadCustomers();
  loadDashboardData();
  alert(`Quote revision #${revised.revisionNumber || 1} saved.`);
  viewEstimate(_estimateRoleScope(estimates, customers, user).indexOf(revised));
}

// Remove a single product directly from View Estimate modal
function removeProductFromView(estimateIndex, productId) {
  const user = getCurrentUser();
  
  // Prevent customers from removing products
  if (user.role === 'customer') {
    alert('Customers can only view estimates. Removing products is not allowed.');
    return;
  }
  
  const estimates = getFromStorage(STORAGE_KEYS.estimates);
  const customers = getFromStorage(STORAGE_KEYS.customers);
  const estimate = _estimateRoleScope(estimates, customers, user)[estimateIndex];
  if (!estimate) return;
  
  // Prevent managers from removing products from closed estimates (admin has full access)
  const CLOSED_STATUSES = ['Approved', 'Completed', 'NA', 'Rejected'];
  if (user.role === 'manager' && CLOSED_STATUSES.includes(estimate.status)) {
    alert('Managers cannot remove products from closed estimates (Approved/NA/Rejected).');
    return;
  }
  
  const product   = estimate.products.find(p => p.id === productId);

  if (!product || !confirm(`Remove "${product.productType} - ${product.roomName}" from the quote?`)) return;
  _saveProductRevision(estimates, estimate, estimate.products.filter(p => p.id !== productId), customers, user);
}

const ESTIMATE_TERMS_SECTIONS = [
  {
    title: '1. MATERIAL SPECIFICATIONS - WARDROBE & LOFT',
    bullets: [
      'Structure: ISI-marked 18mm/19mm plywood, as specified in the estimate. Termite resistance as declared by the manufacturer.',
      'Back panel: 6mm plywood.',
      'Shutters: 16mm HDHMR board.',
      'Inside finish: 0.8mm laminate.',
      'Outside finish: 1mm decorative laminate, as approved by the customer.',
      'Edges: 1mm/2mm PVC edge banding with machine finish, suitable for the component.',
      'Hardware: Hinges, channels, locks, handles, hanger rod and basic fittings as specified in the estimate. Soft-close fittings only where mentioned.',
      'Adhesive: Suitable Pidilite adhesive for the application.',
      'Brands, grades and hardware models will be mentioned in the respective item descriptions wherever required. Any substitution requires customer approval.'
    ]
  },
  {
    title: '2. PRICE ALLOWANCES & EXCLUSIONS',
    bullets: [
      'Laminate allowance: Up to ₹1,600 per sheet.',
      'Handle allowance: Up to ₹800 per piece.',
      'Knob allowance: Up to ₹300 per piece.',
      'Selections exceeding these allowances will be charged extra after customer approval.',
      'CNC work, Duco/deco painting, other painting, plumbing and electrical work are excluded unless separately mentioned in the estimate.',
      'Special organisers, pull-out accessories, wardrobe lifts, sensor lights and additional fittings are excluded unless specifically mentioned.',
      'Transport, installation, dismantling, civil work, appliance installation and debris disposal will be covered only as specified in the estimate.',
      'Final cleaning: Provided once only, where mentioned in the estimate. Additional cleaning visits will be charged separately after customer approval.'
    ]
  },
  {
    title: '3. ESTIMATE & EXECUTION TERMS',
    bullets: [
      'GST: GST, if applicable, will be charged extra at the applicable rate and shown separately in the invoice.',
      'Estimate validity: 20 days from the quotation date.',
      'Payment terms: As per the payment milestones stated in the estimate.',
      'Execution: Work will follow approved drawings, finish selections and final site measurements.',
      'Changes/additions: Changes affecting cost or completion time require written customer approval before execution.',
      'Finish selection: Physical samples will be used for approval, as colours and textures may appear different in photographs or digital designs.',
      'Site readiness: Agreed site access, electricity and a dry working area must be available.',
      'Completion period: Expected within 45-60 days from the agreed commencement date, subject to site readiness, material availability, timely payments and approvals.',
      'Manual work: Interior execution involves manual craftsmanship. Certain tasks may require additional time for fitting, finishing and quality checks. Any resulting schedule changes will be communicated to the customer.',
      'Leakage, pending civil work, restricted access or customer-requested changes may also affect the completion schedule.'
    ]
  },
  {
    title: '4. CARE, USAGE & WARRANTY',
    bullets: [
      'Avoid standing water, prolonged dampness and direct heat on furniture surfaces.',
      'Clean using a soft, lightly damp cloth and dry immediately. Avoid abrasive cleaners and harsh chemicals.',
      'Avoid excessive loading of shelves, drawers and hanger rods.',
      'Operate shutters and drawers gently; do not force or slam fittings.',
      'Report water leakage promptly to prevent damage.',
      'Workmanship warranty: 5 years from handover, covering defects arising from workmanship under normal use.',
      'Damage caused by leakage, misuse, excessive loading, external impact or unauthorised alterations is excluded from the workmanship warranty.',
      'Material and hardware warranties will follow the respective manufacturers’ written terms.'
    ]
  }
];

function _estimateExportName(customerName, estimate) {
  const name = customerName.replace(/[\s<>:"/\\|?*]+/g, '_');
  const quoteDate = String(estimate.date || 'undated').replace(/[^\dA-Za-z-]+/g, '-');
  return `InteriorCrew_Estimate_${name}_Rev-${Number(estimate.revisionNumber) || 1}_${quoteDate}`;
}

function downloadEstimateExcel(index) {
  const user = getCurrentUser();
  
  console.log('[downloadEstimateExcel] User role:', user?.role, 'Index:', index);

  // Block download when manager permission is expired
  if (user && user.role === 'manager') {
    if (typeof checkManagerEstimatePermission === 'function' && !checkManagerEstimatePermission()) {
      alert('\u26d4 Download Blocked\n\nYour 30-day estimate permission has expired.\nYou can view estimates but cannot download them.\nContact admin to renew your access.');
      return;
    }
    console.log('[downloadEstimateExcel] Routing to PDF download');
    downloadEstimatePDF(index);
    return;
  }

  // Customer gets PDF too
  if (user && user.role === 'customer') {
    console.log('[downloadEstimateExcel] Routing to PDF download');
    downloadEstimatePDF(index);
    return;
  }
  
  console.log('[downloadEstimateExcel] Generating Excel for Admin');
  let estimates = getFromStorage(STORAGE_KEYS.estimates);
  const customers = getFromStorage(STORAGE_KEYS.customers);
  
  // Apply same filtering as loadEstimates
  if (user && user.role === 'customer') {
    const customerId = user.customerId || null;
    if (customerId) {
      estimates = estimates.filter(e => e.customerId === customerId);
    } else {
      estimates = estimates.filter(e => e.customerEmail === user.email);
    }
  } else if (user && user.role === 'manager') {
    const managerCustomerIds = customers
      .filter(c => c.managerId == user.managerId)
      .map(c => c.id);
    estimates = estimates.filter(e => managerCustomerIds.includes(e.customerId));
  }
  
  const estimate = estimates[index];
  
  // Get customer details by ID
  let customerName = 'Unknown';
  let customerEmail = 'N/A';
  let customerPhone = 'N/A';
  
  if (estimate.customerId) {
    const customer = customers.find(c => c.id === estimate.customerId);
    if (customer) {
      customerName = customer.name;
      customerEmail = customer.email;
      customerPhone = customer.phone;
    }
  } else {
    // Fallback for old estimates
    customerName = estimate.customerName || 'Unknown';
    customerEmail = estimate.customerEmail || 'N/A';
    customerPhone = estimate.customerPhone || 'N/A';
  }
  
  // Create workbook with single comprehensive sheet
  const wb = XLSX.utils.book_new();
  
  // Build data array for single sheet
  const data = [];
  
  // Company Header Section (Row 1-3)
  data.push(['I N T E R I O R C R E W', '', '', '', '', '', '', '']);
  data.push(['Premium Interior Solutions', '', '', '', '', '', '', '']);
  data.push(['', '', '', '', '', '', '', '']);
  
  // Two-column layout: Company Info | Customer Info (Row 4-8) with column 3 as spacer
  data.push(['COMPANY DETAILS', '', '', '', 'CUSTOMER DETAILS', '', '', '']);
  data.push(['Contact: +91-8792926571', '', '', '', 'Name: ' + customerName, '', '', '']);
  data.push(['Email: interiorcrewco@gmail.com', '', '', '', 'Email: ' + customerEmail, '', '', '']);
  data.push(['Website: www.interiorcrew.in', '', '', '', 'Phone: ' + customerPhone, '', '', '']);
  // Format customer ID as text to prevent scientific notation
  data.push(['', '', '', '', "Customer ID: '" + (estimate.customerId || 'N/A'), '', '', '']);
  data.push(['', '', '', '', '', '', '', '']);
  
  // Estimate Details Section (Row 10-11)
  data.push(['ESTIMATE DETAILS', '', '', '', '', '', '', '']);
  data.push(['Date:', estimate.date, 'Status:', estimate.status || 'Draft', '', '', '', estimate.revisionNumber ? `Rev ${estimate.revisionNumber}` : 'Rev 1']);
  data.push(['', '', '', '', '', '', '', '']);
  
  // Product Details Table Header (Row 13)
  const tableHeaderRow = data.length;
  data.push([
    'Sr.', 
    'Product Type', 
    'W (in)', 
    'H (in)', 
    'D (in)', 
    'Area/Qty',
    'Rate (₹/sq.ft)', 
    'Amount (₹)'
  ]);
  
  // Group products by Room Name for better organization
  const roomGroups = {};
  if (estimate.products && estimate.products.length > 0) {
    estimate.products.forEach((p, i) => {
      const roomKey = p.roomName;
      if (!roomGroups[roomKey]) {
        roomGroups[roomKey] = [];
      }
      roomGroups[roomKey].push({ ...p, index: i + 1 });
    });
  }
  
  // Add products grouped by room
  let productStartRow = data.length;
  Object.keys(roomGroups).forEach((roomName, groupIndex) => {
    const products = roomGroups[roomName];
    
    // Room header row - just room name centered
    const roomHeaderRow = data.length;
    data.push([roomName, '', '', '', '', '', '', '']);
    
    // Track product type to avoid repetition
    let lastProductType = '';
    
    // Add products for this room
    products.forEach(p => {
      // Only show product type if it's different from previous
      const displayProductType = (p.productType !== lastProductType) ? p.productType : '';
      lastProductType = p.productType;
      
      // Check for manualQty first, fallback to calculated area
      const areaOrQty = (p.manualQty && p.manualQty > 0) 
        ? p.manualQty 
        : parseFloat(p.area.toFixed(2));
      
      data.push([
        p.index,
        displayProductType,
        p.dimensions.width,
        p.dimensions.height,
        p.dimensions.depth,
        areaOrQty,
        p.ratePerSqFt,
        parseFloat(p.costs.total.toFixed(2))
      ]);
      
      // Add sub-row: materials for dimension-based products, qty×rate info for manual products
      if (p.materials.plywood) {
        data.push([
          '',
          `  Materials: ${p.materials.plywood}${p.materials.plywoodCompany ? ' (' + p.materials.plywoodCompany + ')' : ''} Plywood with ${p.materials.laminate} Laminate and ${p.materials.hardware}${p.materials.hardwareCompany ? ' (' + p.materials.hardwareCompany + ')' : ''} Hardware`,
          '', '', '', '', '', ''
        ]);
      } else if (p.manualRate > 0) {
        const isLumpsum = p.manualQty === 1 && (p.notes || '').startsWith('Lump sum:');
        data.push([
          '',
          isLumpsum ? `  Lump Sum: ₹${p.manualRate.toLocaleString('en-IN')}` : `  Qty: ${p.manualQty} units × ₹${p.manualRate.toLocaleString('en-IN')}/unit`,
          '', '', '', '', '', ''
        ]);
      }
    });
    
    // Add spacing between room groups
    if (groupIndex < Object.keys(roomGroups).length - 1) {
      data.push(['', '', '', '', '', '', '', '']);
    }
  });
  
  // Spacing before totals
  data.push(['', '', '', '', '', '', '', '']);
  
  // Grand Total Section
  const totalRow = data.length;
  data.push(['', '', '', '', '', 'GRAND TOTAL:', '', '₹' + parseFloat(estimate.total).toLocaleString('en-IN')]);
  data.push(['', '', '', '', '', '', '', '']);
  
  // Store row index for notes
  const notesRowStart = data.length;
  
  // Notes Section
  if (estimate.notes) {
    data.push(['NOTES:', '', '', '', '', '', '', '']);
    data.push([estimate.notes, '', '', '', '', '', '', '']);
    data.push(['', '', '', '', '', '', '', '']);
  }

  // ── Mode of Payment ──────────────────────────────
  data.push(['', '', '', '', '', '', '', '']);
  const paymentSectionRow = data.length;
  data.push(['MODE OF PAYMENT', '', '', '', '', '', '', '']);
  data.push(['The Client agrees to release payments as per the following schedule:', '', '', '', '', '', '', '']);
  const _hasApprovedVal = estimate.approvedValue !== undefined && estimate.approvedValue !== null && estimate.approvedValue !== '';
  const _grandTotalRaw = _hasApprovedVal ? parseFloat(estimate.approvedValue) : parseFloat(estimate.total);
  data.push([(_hasApprovedVal ? 'Based on Approved Value: ₹' : 'Based on Estimated Value: ₹') + _grandTotalRaw.toLocaleString('en-IN'), '', '', '', '', '', '', '']);
  data.push(['', '', '', '', '', '', '', '']);
  const payTermTableHeaderRow = data.length;
  data.push(['Payment Terms', '', '', '', '', '', 'Percentage', 'Amount']);
  const _payTerms = [
    ['Upon finalization of design and confirmation of order', 10],
    ['Upon procurement and shifting of materials (plywood) to site / factory', 50],
    ['Upon completion of basic structure work', 30],
    ['Prior to installation of hardware and handle fittings', 5],
    ['Upon completion of entire work and prior to handover', 5],
  ];
  const payTermsStartRow = data.length;
  _payTerms.forEach(([desc, pct]) => {
    data.push([desc, '', '', '', '', '', pct + '%', '₹' + Math.round(_grandTotalRaw * pct / 100).toLocaleString('en-IN')]);
  });

  // ── Estimate terms ───────────────────────────────────
  data.push(['', '', '', '', '', '', '', '']);
  const matSpecRows = [];
  ESTIMATE_TERMS_SECTIONS.forEach(section => {
    const headingRow = data.length;
    data.push([section.title, '', '', '', '', '', '', '']);
    matSpecRows.push({ row: headingRow, isHeading: true, text: section.title });
    section.bullets.forEach(text => {
      const row = data.length;
      const bullet = '• ' + text;
      data.push([bullet, '', '', '', '', '', '', '']);
      matSpecRows.push({ row, isHeading: false, text: bullet });
    });
  });

  // Footer
  const footerRowStart = data.length;
  data.push(['', '', '', '', '', '', '', '']);
  data.push(['Thank you for choosing InteriorCrew!', '', '', '', '', '', '', '']);
  data.push(['For any queries, please contact us at interiorcrewco@gmail.com', '', '', '', '', '', '', '']);
  
  // Create worksheet
  const ws = XLSX.utils.aoa_to_sheet(data);
  
  // Set column widths for A4 format (optimized to fit A4 width ~21cm)
  ws['!cols'] = [
    { wch: 5 },   // Sr.
    { wch: 22 },  // Product Type
    { wch: 7 },   // Width
    { wch: 7 },   // Height
    { wch: 7 },   // Depth
    { wch: 10 },  // Area
    { wch: 13 },  // Rate
    { wch: 13 }   // Amount
  ];
  
  // Apply merged cells for better layout
  const merges = [
    // Company header
    { s: { r: 0, c: 0 }, e: { r: 0, c: 7 } },  // Company name
    { s: { r: 1, c: 0 }, e: { r: 1, c: 7 } },  // Tagline
    
    // Section headers (with column 3 as spacer)
    { s: { r: 3, c: 0 }, e: { r: 3, c: 2 } },  // Company Details header
    { s: { r: 3, c: 4 }, e: { r: 3, c: 7 } },  // Customer Details header
    
    // Company detail rows (merge all columns for company section)
    { s: { r: 4, c: 0 }, e: { r: 4, c: 2 } },  // Contact
    { s: { r: 5, c: 0 }, e: { r: 5, c: 2 } },  // Email
    { s: { r: 6, c: 0 }, e: { r: 6, c: 2 } },  // Website
    
    // Customer detail rows (merge all columns for customer section)
    { s: { r: 4, c: 4 }, e: { r: 4, c: 7 } },  // Name
    { s: { r: 5, c: 4 }, e: { r: 5, c: 7 } },  // Email
    { s: { r: 6, c: 4 }, e: { r: 6, c: 7 } },  // Phone
    { s: { r: 7, c: 4 }, e: { r: 7, c: 7 } },  // Customer ID
    
    { s: { r: 9, c: 0 }, e: { r: 9, c: 7 } },  // Estimate Details header
    
    // Estimate detail values row - Revision now in last column only
    { s: { r: 10, c: 1 }, e: { r: 10, c: 1 } },  // Date value
    { s: { r: 10, c: 3 }, e: { r: 10, c: 3 } },  // Status value
    { s: { r: 10, c: 7 }, e: { r: 10, c: 7 } },  // Revision value (last column)
    
    // Footer
    { s: { r: footerRowStart + 1, c: 0 }, e: { r: footerRowStart + 1, c: 7 } },
    { s: { r: footerRowStart + 2, c: 0 }, e: { r: footerRowStart + 2, c: 7 } },
  ];
  
  // Add room header merges
  let currentRow = productStartRow;
  Object.keys(roomGroups).forEach((roomKey) => {
    merges.push({ s: { r: currentRow, c: 0 }, e: { r: currentRow, c: 7 } }); // Room name (centered across all columns)
    
    const products = roomGroups[roomKey];
    currentRow++; // Skip room header
    products.forEach(() => {
      // Merge material details row
      const materialRowIdx = currentRow + 1;
      merges.push({ s: { r: materialRowIdx, c: 1 }, e: { r: materialRowIdx, c: 7 } }); // Materials (full span)
      currentRow += 2; // Product row + material row
    });
    currentRow++; // Spacing row
  });
  
  // Notes merge
  if (estimate.notes) {
    merges.push({ s: { r: notesRowStart, c: 0 }, e: { r: notesRowStart, c: 7 } });
    merges.push({ s: { r: notesRowStart + 1, c: 0 }, e: { r: notesRowStart + 1, c: 7 } });
  }
  
  // Grand Total label merge (columns F-G)
  merges.push({ s: { r: totalRow, c: 5 }, e: { r: totalRow, c: 6 } });

  // Payment Terms merges
  merges.push({ s: { r: paymentSectionRow,     c: 0 }, e: { r: paymentSectionRow,     c: 7 } });
  merges.push({ s: { r: paymentSectionRow + 1, c: 0 }, e: { r: paymentSectionRow + 1, c: 7 } });
  merges.push({ s: { r: paymentSectionRow + 2, c: 0 }, e: { r: paymentSectionRow + 2, c: 7 } });
  merges.push({ s: { r: payTermTableHeaderRow, c: 0 }, e: { r: payTermTableHeaderRow, c: 5 } });
  _payTerms.forEach(function(_, i) {
    merges.push({ s: { r: payTermsStartRow + i, c: 0 }, e: { r: payTermsStartRow + i, c: 5 } });
  });
  // Estimate terms merges
  matSpecRows.forEach(function(item) {
    merges.push({ s: { r: item.row, c: 0 }, e: { r: item.row, c: 7 } });
  });

  ws['!merges'] = merges;
  
  // Apply cell styles - xlsx-js-style library supports full styling
  
  // Helper function to get cell address
  const getCellAddress = (row, col) => {
    return XLSX.utils.encode_cell({ r: row, c: col });
  };
  
  // Company name styling (Row 1)
  const companyCell = getCellAddress(0, 0);
  if (ws[companyCell]) {
    ws[companyCell].s = {
      font: { name: 'Calibri', sz: 18, bold: true, color: { rgb: "C19A6B" } },
      alignment: { horizontal: "center", vertical: "center" },
      fill: { fgColor: { rgb: "000000" } }
    };
  }
  
  // Tagline styling (Row 2)
  const taglineCell = getCellAddress(1, 0);
  if (ws[taglineCell]) {
    ws[taglineCell].s = {
      font: { name: 'Calibri', sz: 11, italic: true, color: { rgb: "666666" } },
      alignment: { horizontal: "center", vertical: "center" }
    };
  }
  
  // Section headers styling (Company Details, Customer Details, Estimate Details)
  const sectionHeaders = [
    { cell: getCellAddress(3, 0), text: 'Company Details' },
    { cell: getCellAddress(3, 4), text: 'Customer Details' },
    { cell: getCellAddress(9, 0), text: 'Estimate Details' }
  ];
  
  sectionHeaders.forEach(header => {
    if (ws[header.cell]) {
      ws[header.cell].s = {
        font: { name: 'Calibri', sz: 11, bold: true, color: { rgb: "FFFFFF" } },
        fill: { fgColor: { rgb: "C19A6B" } },
        alignment: { horizontal: header.text === 'Estimate Details' ? "center" : "left", vertical: "center" }
      };
    }
  });
  
  // Style spacer column (column 3) for row 3 only with background color
  const spacerCell = getCellAddress(3, 3);
  if (ws[spacerCell]) {
    ws[spacerCell].s = {
      fill: { fgColor: { rgb: "C19A6B" } }
    };
  }
  
  // Apply styling to company and customer detail rows (rows 4-7)
  for (let row = 4; row <= 7; row++) {
    for (let col = 0; col < 8; col++) {
      const cell = getCellAddress(row, col);
      if (ws[cell] && ws[cell].v) {
        ws[cell].s = {
          font: { name: 'Calibri', sz: 10 },
          alignment: { horizontal: "left", vertical: "center" }
        };
      }
    }
  }
  
  // Apply styling to estimate details row (row 10)
  for (let col = 0; col < 8; col++) {
    const cell = getCellAddress(10, col);
    if (ws[cell] && ws[cell].v) {
      ws[cell].s = {
        font: { name: 'Calibri', sz: 10 },
        alignment: { horizontal: "left", vertical: "center" }
      };
    }
  }
  
  // Table header styling (Row 13)
  const headerColumns = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
  headerColumns.forEach(col => {
    const cell = col + (tableHeaderRow + 1);
    if (ws[cell]) {
      ws[cell].s = {
        font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: "FFFFFF" } },
        fill: { fgColor: { rgb: "2196F3" } },
        alignment: { horizontal: "center", vertical: "center" },
        border: {
          top: { style: "thin", color: { rgb: "000000" } },
          bottom: { style: "thin", color: { rgb: "000000" } },
          left: { style: "thin", color: { rgb: "000000" } },
          right: { style: "thin", color: { rgb: "000000" } }
        }
      };
    }
  });
  
  // Apply styling to all product rows (from productStartRow to totalRow)
  for (let row = productStartRow; row < totalRow; row++) {
    for (let col = 0; col < 8; col++) {
      const cell = getCellAddress(row, col);
      if (ws[cell] && ws[cell].v !== '') {
        // Check if this is a room header row (merged cell at column 0-4)
        const isRoomHeader = col === 0 && ws[cell].v && typeof ws[cell].v === 'string' && 
                            !ws[cell].v.includes('Materials:') && !ws[cell].v.includes('Hardware:') &&
                            !ws[cell].v.includes('Lump Sum:') && !ws[cell].v.includes('Qty:') &&
                            !ws[getCellAddress(row, 1)].v; // Column 1 is empty in room headers
        const isMaterialRow = ws[cell].v && typeof ws[cell].v === 'string' && 
                             (ws[cell].v.includes('Materials:') || ws[cell].v.includes('Hardware:') ||
                              ws[cell].v.includes('Lump Sum:') || ws[cell].v.includes('  Qty:'));
        
        if (isRoomHeader) {
          // Room header styling
          ws[cell].s = {
            font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: "FFFFFF" } },
            fill: { fgColor: { rgb: "FF9800" } },
            alignment: { horizontal: "center", vertical: "center" }
          };
        } else if (isMaterialRow) {
          // Material details styling (lighter background)
          ws[cell].s = {
            font: { name: 'Calibri', sz: 9, italic: true, color: { rgb: "666666" } },
            fill: { fgColor: { rgb: "F5F5F5" } },
            alignment: { horizontal: "left", vertical: "center" }
          };
        } else {
          // Regular product row styling
          ws[cell].s = {
            font: { name: 'Calibri', sz: 10 },
            alignment: { horizontal: col === 0 ? "center" : (col >= 5 ? "right" : "center"), vertical: "center" },
            border: {
              top: { style: "thin", color: { rgb: "DDDDDD" } },
              bottom: { style: "thin", color: { rgb: "DDDDDD" } },
              left: { style: "thin", color: { rgb: "DDDDDD" } },
              right: { style: "thin", color: { rgb: "DDDDDD" } }
            }
          };
        }
      }
    }
  }
  
  // Grand Total styling - merge label across F-G, amount in H
  const totalCellF = getCellAddress(totalRow, 5);
  const totalCellG = getCellAddress(totalRow, 6);
  const totalCellH = getCellAddress(totalRow, 7);
  
  if (ws[totalCellF]) {
    ws[totalCellF].s = {
      font: { name: 'Calibri', sz: 12, bold: true, color: { rgb: "FFFFFF" } },
      fill: { fgColor: { rgb: "4CAF50" } },
      alignment: { horizontal: "right", vertical: "center" }
    };
  }
  
  if (ws[totalCellG]) {
    ws[totalCellG].s = {
      font: { name: 'Calibri', sz: 12, bold: true, color: { rgb: "FFFFFF" } },
      fill: { fgColor: { rgb: "4CAF50" } },
      alignment: { horizontal: "right", vertical: "center" }
    };
  }
  
  if (ws[totalCellH]) {
    ws[totalCellH].s = {
      font: { name: 'Calibri', sz: 12, bold: true, color: { rgb: "FFFFFF" } },
      fill: { fgColor: { rgb: "4CAF50" } },
      alignment: { horizontal: "right", vertical: "center" }
    };
  }
  
  // Notes header styling
  if (estimate.notes) {
    const notesHeaderCell = getCellAddress(notesRowStart, 0);
    if (ws[notesHeaderCell]) {
      ws[notesHeaderCell].s = {
        font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: "FFFFFF" } },
        fill: { fgColor: { rgb: "607D8B" } },
        alignment: { horizontal: "left", vertical: "center" }
      };
    }
    
    // Notes content styling
    const notesContentCell = getCellAddress(notesRowStart + 1, 0);
    if (ws[notesContentCell]) {
      ws[notesContentCell].s = {
        font: { name: 'Calibri', sz: 9, italic: true },
        alignment: { horizontal: "left", vertical: "top", wrapText: true }
      };
    }
  }
  
  // Payment Terms styles
  const _pmHdr1 = getCellAddress(paymentSectionRow, 0);
  if (ws[_pmHdr1]) ws[_pmHdr1].s = { font: { name: 'Calibri', sz: 12, bold: true, color: { rgb: 'FFFFFF' } }, fill: { fgColor: { rgb: 'C19A6B' } }, alignment: { horizontal: 'center', vertical: 'center' } };
  const _pmIntro = getCellAddress(paymentSectionRow + 1, 0);
  if (ws[_pmIntro]) ws[_pmIntro].s = { font: { name: 'Calibri', sz: 9, italic: true, color: { rgb: '333333' } }, alignment: { horizontal: 'left', vertical: 'center', wrapText: true } };
  [getCellAddress(payTermTableHeaderRow, 0), getCellAddress(payTermTableHeaderRow, 6), getCellAddress(payTermTableHeaderRow, 7)].forEach(function(ca) {
    if (ws[ca]) ws[ca].s = { font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: 'FFFFFF' } }, fill: { fgColor: { rgb: '2196F3' } }, alignment: { horizontal: 'center', vertical: 'center' }, border: { top: { style: 'thin', color: { rgb: '000000' } }, bottom: { style: 'thin', color: { rgb: '000000' } }, left: { style: 'thin', color: { rgb: '000000' } }, right: { style: 'thin', color: { rgb: '000000' } } } };
  });
  if (!ws['!rows']) ws['!rows'] = [];
  ws['!rows'][payTermTableHeaderRow] = { hpx: 22 };
  _payTerms.forEach(function(_, i) {
    const row = payTermsStartRow + i;
    const fc = (i % 2 === 0) ? 'FFF8F0' : 'FFFFFF';
    const bd = { top: { style: 'thin', color: { rgb: 'CCCCCC' } }, bottom: { style: 'thin', color: { rgb: 'CCCCCC' } }, left: { style: 'thin', color: { rgb: 'CCCCCC' } }, right: { style: 'thin', color: { rgb: 'CCCCCC' } } };
    const cd = getCellAddress(row, 0), cp = getCellAddress(row, 6), ca = getCellAddress(row, 7);
    if (ws[cd]) ws[cd].s = { font: { name: 'Calibri', sz: 10 }, fill: { fgColor: { rgb: fc } }, border: bd, alignment: { horizontal: 'left', vertical: 'center', wrapText: true } };
    if (ws[cp]) ws[cp].s = { font: { name: 'Calibri', sz: 10 }, fill: { fgColor: { rgb: fc } }, border: bd, alignment: { horizontal: 'center', vertical: 'center' } };
    if (ws[ca]) ws[ca].s = { font: { name: 'Calibri', sz: 10 }, fill: { fgColor: { rgb: fc } }, border: bd, alignment: { horizontal: 'right', vertical: 'center' } };
    ws['!rows'][row] = { hpx: 22 };
  });
  // Estimate terms styles and wrapped row heights
  matSpecRows.forEach(function(item, i) {
    const cell = getCellAddress(item.row, 0);
    if (ws[cell]) {
      ws[cell].s = item.isHeading
        ? { font: { name: 'Calibri', sz: 11, bold: true, color: { rgb: 'FFFFFF' } }, fill: { fgColor: { rgb: 'C19A6B' } }, alignment: { horizontal: 'left', vertical: 'center', wrapText: true } }
        : { font: { name: 'Calibri', sz: 10 }, fill: { fgColor: { rgb: (i % 2 === 0) ? 'FBE9E7' : 'FFF8F0' } }, alignment: { horizontal: 'left', vertical: 'center', wrapText: true } };
    }
    ws['!rows'][item.row] = { hpx: item.isHeading ? 24 : Math.max(28, Math.ceil(item.text.length / 105) * 15 + 8) };
  });

  // Footer styling
  const footer1Cell = getCellAddress(footerRowStart + 1, 0);
  const footer2Cell = getCellAddress(footerRowStart + 2, 0);

  if (ws[footer1Cell]) {
    ws[footer1Cell].s = {
      font: { name: 'Calibri', sz: 11, bold: true, color: { rgb: 'C19A6B' } },
      alignment: { horizontal: 'center', vertical: 'center' }
    };
  }
  if (ws[footer2Cell]) {
    ws[footer2Cell].s = {
      font: { name: 'Calibri', sz: 10, color: { rgb: 'C19A6B' } },
      alignment: { horizontal: 'center', vertical: 'center' }
    };
  }

  // Border dimensions
  const lastRow = data.length - 1;
  const lastCol = 7;

  // Top border (entire first row)
  for (let col = 0; col <= lastCol; col++) {
    const cell = getCellAddress(0, col);
    if (ws[cell]) {
      if (!ws[cell].s) ws[cell].s = {};
      if (!ws[cell].s.border) ws[cell].s.border = {};
      ws[cell].s.border.top = { style: "thick", color: { rgb: "000000" } };
    }
  }
  
  // Bottom border (entire last row)
  for (let col = 0; col <= lastCol; col++) {
    const cell = getCellAddress(lastRow, col);
    if (ws[cell]) {
      if (!ws[cell].s) ws[cell].s = {};
      if (!ws[cell].s.border) ws[cell].s.border = {};
      ws[cell].s.border.bottom = { style: "thick", color: { rgb: "000000" } };
    }
  }
  
  // Left border (entire first column)
  for (let row = 0; row <= lastRow; row++) {
    const cell = getCellAddress(row, 0);
    if (ws[cell]) {
      if (!ws[cell].s) ws[cell].s = {};
      if (!ws[cell].s.border) ws[cell].s.border = {};
      ws[cell].s.border.left = { style: "thick", color: { rgb: "000000" } };
    }
  }
  
  // Right border (entire last column)
  for (let row = 0; row <= lastRow; row++) {
    const cell = getCellAddress(row, lastCol);
    if (ws[cell]) {
      if (!ws[cell].s) ws[cell].s = {};
      if (!ws[cell].s.border) ws[cell].s.border = {};
      ws[cell].s.border.right = { style: "thick", color: { rgb: "000000" } };
    }
  }
  
  // Set page setup for A4 printing
  ws['!pageSetup'] = {
    paperSize: 9, // A4
    orientation: 'portrait',
    fitToWidth: 1,
    fitToHeight: 0,
    scale: 100
  };
  
  // Set print margins (in inches)
  ws['!margins'] = {
    left: 0.5,
    right: 0.5,
    top: 0.75,
    bottom: 0.75,
    header: 0.3,
    footer: 0.3
  };
  
  // Add to workbook
  XLSX.utils.book_append_sheet(wb, ws, 'Estimate');
  
  // Write file
  XLSX.writeFile(wb, `${_estimateExportName(customerName, estimate)}.xlsx`);
}

// Generate PDF estimate for Manager and Customer roles
function downloadEstimatePDF(index) {
  console.log('[downloadEstimatePDF] Starting PDF generation for index:', index);
  
  const user = getCurrentUser();

  // Block download when manager permission is expired
  if (user && user.role === 'manager') {
    if (typeof checkManagerEstimatePermission === 'function' && !checkManagerEstimatePermission()) {
      alert('\u26d4 Download Blocked\n\nYour 30-day estimate permission has expired.\nContact admin to renew your access.');
      return;
    }
  }

  let estimates = getFromStorage(STORAGE_KEYS.estimates);
  const customers = getFromStorage(STORAGE_KEYS.customers);
  
  // Check if jsPDF is loaded
  if (typeof window.jspdf === 'undefined') {
    alert('PDF library not loaded. Please refresh the page and try again.');
    console.error('[downloadEstimatePDF] jsPDF library not found');
    return;
  }
  
  // Apply same filtering as loadEstimates
  if (user && user.role === 'customer') {
    const customerId = user.customerId || null;
    if (customerId) {
      estimates = estimates.filter(e => e.customerId === customerId);
    } else {
      estimates = estimates.filter(e => e.customerEmail === user.email);
    }
  } else if (user && user.role === 'manager') {
    const managerCustomerIds = customers
      .filter(c => c.managerId == user.managerId)
      .map(c => c.id);
    estimates = estimates.filter(e => managerCustomerIds.includes(e.customerId));
  }
  
  const estimate = estimates[index];
  
  // Get customer details by ID
  let customerName = 'Unknown';
  let customerEmail = 'N/A';
  let customerPhone = 'N/A';
  
  if (estimate.customerId) {
    const customer = customers.find(c => c.id === estimate.customerId);
    if (customer) {
      customerName = customer.name;
      customerEmail = customer.email;
      customerPhone = customer.phone;
    }
  } else {
    customerName = estimate.customerName || 'Unknown';
    customerEmail = estimate.customerEmail || 'N/A';
    customerPhone = estimate.customerPhone || 'N/A';
  }
  
  // Create PDF using jsPDF
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF('p', 'mm', 'a4');
  
  // Define colors
  const goldColor = [193, 154, 107];
  const blueColor = [33, 150, 243];
  const orangeColor = [255, 152, 0];
  const greenColor = [76, 175, 80];
  const grayColor = [245, 245, 245];
  const blackColor = [0, 0, 0];
  const whiteColor = [255, 255, 255];
  
  let yPos = 15;
  
  // Company Header - Black background with gold text
  doc.setFillColor(...blackColor);
  doc.rect(0, 0, 210, 25, 'F');
  doc.setTextColor(...goldColor);
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('I N T E R I O R C R E W', 105, 12, { align: 'center' });
  doc.setFontSize(11);
  doc.setFont('helvetica', 'italic');
  doc.setTextColor(150, 150, 150);
  doc.text('Premium Interior Solutions', 105, 19, { align: 'center' });
  
  yPos = 30;
  
  // Company and Customer Details Section
  doc.setTextColor(...whiteColor);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  
  // Company Details Header
  doc.setFillColor(...goldColor);
  doc.rect(10, yPos, 80, 7, 'F');
  doc.setTextColor(...whiteColor);
  doc.text('COMPANY DETAILS', 12, yPos + 5);
  
  // Customer Details Header
  doc.setFillColor(...goldColor);
  doc.rect(115, yPos, 85, 7, 'F');
  doc.setTextColor(...whiteColor);
  doc.text('CUSTOMER DETAILS', 117, yPos + 5);
  
  yPos += 10;
  
  // Company Details Content
  doc.setTextColor(...blackColor);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text('Contact: +91-8792926571', 12, yPos);
  doc.text(`Name: ${customerName}`, 117, yPos);
  yPos += 5;
  doc.text('Email: interiorcrewco@gmail.com', 12, yPos);
  doc.text(`Email: ${customerEmail}`, 117, yPos);
  yPos += 5;
  doc.text('Website: www.interiorcrew.in', 12, yPos);
  doc.text(`Phone: ${customerPhone}`, 117, yPos);
  yPos += 5;
  doc.text(`Customer ID: ${estimate.customerId || 'N/A'}`, 117, yPos);
  
  yPos += 10;
  
  // Estimate Details Section
  doc.setTextColor(...whiteColor);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setFillColor(...goldColor);
  doc.rect(10, yPos, 190, 7, 'F');
  doc.text('ESTIMATE DETAILS', 105, yPos + 5, { align: 'center' });
  
  yPos += 10;
  
  doc.setTextColor(...blackColor);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(`Date: ${estimate.date}`, 12, yPos);
  doc.text(`Status: ${estimate.status || 'Draft'}`, 70, yPos);
  doc.text(`${estimate.revisionNumber ? `Rev ${estimate.revisionNumber}` : 'Rev 1'}`, 195, yPos, { align: 'right' });
  
  yPos += 10;
  
  // Group products by room
  const roomGroups = {};
  if (estimate.products && estimate.products.length > 0) {
    estimate.products.forEach((p, i) => {
      const roomKey = p.roomName;
      if (!roomGroups[roomKey]) {
        roomGroups[roomKey] = [];
      }
      roomGroups[roomKey].push({ ...p, index: i + 1 });
    });
  }
  
  // Product Table
  Object.keys(roomGroups).forEach((roomName, groupIndex) => {
    const products = roomGroups[roomName];
    
    // Check if we need a new page
    if (yPos > 250) {
      doc.addPage();
      yPos = 15;
    }
    
    // Room Header
    doc.setFillColor(...orangeColor);
    doc.setTextColor(...whiteColor);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.rect(10, yPos, 190, 7, 'F');
    doc.text(roomName, 105, yPos + 5, { align: 'center' });
    
    yPos += 7;
    
    // Table Header
    if (groupIndex === 0 || yPos < 20) {
      doc.setFillColor(...blueColor);
      doc.rect(10, yPos, 190, 7, 'F');
      doc.setTextColor(...whiteColor);
      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.text('Sr.', 13, yPos + 5);
      doc.text('Product Type', 25, yPos + 5);
      doc.text('W', 85, yPos + 5);
      doc.text('H', 100, yPos + 5);
      doc.text('D', 115, yPos + 5);
      doc.text('Area/Qty', 130, yPos + 5);
      doc.text('Rate (Rs.)', 155, yPos + 5);
      doc.text('Amount (Rs.)', 175, yPos + 5);
      yPos += 7;
    }
    
    // Product rows
    let lastProductType = '';
    products.forEach(p => {
      // Check if we need a new page
      if (yPos > 270) {
        doc.addPage();
        yPos = 15;
        
        // Repeat table header on new page
        doc.setFillColor(...blueColor);
        doc.rect(10, yPos, 190, 7, 'F');
        doc.setTextColor(...whiteColor);
        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
        doc.text('Sr.', 13, yPos + 5);
        doc.text('Product Type', 25, yPos + 5);
        doc.text('W', 85, yPos + 5);
        doc.text('H', 100, yPos + 5);
        doc.text('D', 115, yPos + 5);
        doc.text('Area/Qty', 130, yPos + 5);
        doc.text('Rate (Rs.)', 155, yPos + 5);
        doc.text('Amount (Rs.)', 175, yPos + 5);
        yPos += 7;
      }
      
      const displayProductType = (p.productType !== lastProductType) ? p.productType : '';
      lastProductType = p.productType;
      
      const areaOrQty = (p.manualQty && p.manualQty > 0) 
        ? p.manualQty 
        : parseFloat(p.area.toFixed(2));
      
      // Product row
      doc.setTextColor(...blackColor);
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.text(String(p.index), 13, yPos + 4);
      const typeText = displayProductType.length > 25 ? displayProductType.substring(0, 25) + '...' : displayProductType;
      doc.text(typeText, 25, yPos + 4);
      doc.text(String(p.dimensions.width), 85, yPos + 4);
      doc.text(String(p.dimensions.height), 100, yPos + 4);
      doc.text(String(p.dimensions.depth), 115, yPos + 4);
      doc.text(String(areaOrQty), 130, yPos + 4);
      doc.text(String(p.ratePerSqFt), 155, yPos + 4);
      doc.text(String(p.costs.total.toFixed(2)), 175, yPos + 4);
      
      // Thin border for product row
      doc.setDrawColor(221, 221, 221);
      doc.setLineWidth(0.1);
      doc.rect(10, yPos, 190, 6);
      
      yPos += 6;
      
      // Sub-row: materials for dimension-based products, qty×rate for manual products
      if (p.materials.plywood || p.manualRate > 0) {
        const isLumpsum = p.manualRate > 0 && p.manualQty === 1 && (p.notes || '').startsWith('Lump sum:');
        const subText = p.materials.plywood
          ? `  Materials: ${p.materials.plywood}${p.materials.plywoodCompany ? ' (' + p.materials.plywoodCompany + ')' : ''} Plywood with ${p.materials.laminate} Laminate and ${p.materials.hardware}${p.materials.hardwareCompany ? ' (' + p.materials.hardwareCompany + ')' : ''} Hardware`
          : isLumpsum
            ? `  Lump Sum: Rs.${p.manualRate.toLocaleString('en-IN')}`
            : `  Qty: ${p.manualQty} units x Rs.${p.manualRate.toLocaleString('en-IN')}/unit`;
        doc.setFillColor(...grayColor);
        doc.rect(10, yPos, 190, 5, 'F');
        doc.setFontSize(7);
        doc.setFont('helvetica', 'italic');
        doc.setTextColor(100, 100, 100);
        const wrappedText = subText.length > 85 ? subText.substring(0, 85) + '...' : subText;
        doc.text(wrappedText, 12, yPos + 3.5);
        yPos += 5;
      }
    });
    
    yPos += 3;
  });
  
  // Check if we need a new page for total
  if (yPos > 260) {
    doc.addPage();
    yPos = 15;
  }
  
  yPos += 5;
  
  // Grand Total
  doc.setFillColor(...greenColor);
  doc.setTextColor(...whiteColor);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.rect(130, yPos, 70, 8, 'F');
  doc.text('GRAND TOTAL:', 135, yPos + 5.5);
  doc.text(`Rs. ${parseFloat(estimate.total).toLocaleString('en-IN')}`, 195, yPos + 5.5, { align: 'right' });
  
  yPos += 15;
  
  // Notes Section
  if (estimate.notes) {
    if (yPos > 250) {
      doc.addPage();
      yPos = 15;
    }
    
    doc.setFillColor(96, 125, 139);
    doc.setTextColor(...whiteColor);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.rect(10, yPos, 190, 7, 'F');
    doc.text('NOTES:', 12, yPos + 5);
    yPos += 10;
    
    doc.setTextColor(...blackColor);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'italic');
    const splitNotes = doc.splitTextToSize(estimate.notes, 180);
    doc.text(splitNotes, 12, yPos);
    yPos += splitNotes.length * 5;
  }
  
  // Border on page 1
  doc.setDrawColor(...blackColor);
  doc.setLineWidth(1);
  doc.rect(5, 5, 200, 287);

  // ── PAGE 2: Mode of Payment & Material Specifications ────────────
  doc.addPage();
  yPos = 15;

  // Payment section header
  doc.setFillColor(...goldColor);
  doc.setTextColor(...whiteColor);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.rect(10, yPos, 190, 8, 'F');
  doc.text('MODE OF PAYMENT', 105, yPos + 5.5, { align: 'center' });
  yPos += 11;

  doc.setTextColor(...blackColor);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'italic');
  doc.text('The Client agrees to release payments as per the following schedule:', 12, yPos);
  yPos += 7;

  // Payment table column headers
  doc.setFillColor(33, 150, 243);
  doc.setTextColor(...whiteColor);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.rect(10, yPos, 127, 6.5, 'F');
  doc.rect(137, yPos, 24, 6.5, 'F');
  doc.rect(161, yPos, 39, 6.5, 'F');
  doc.text('Payment Terms', 12, yPos + 4.5);
  doc.text('Percentage', 149, yPos + 4.5, { align: 'center' });
  doc.text('Amount', 180.5, yPos + 4.5, { align: 'center' });
  yPos += 6.5;

  const _pdfHasApproved = estimate.approvedValue !== undefined && estimate.approvedValue !== null && estimate.approvedValue !== '';
  const _pdfGrandTotal = _pdfHasApproved ? parseFloat(estimate.approvedValue) : parseFloat(estimate.total);
  const _pdfPayLabel = (_pdfHasApproved ? 'Based on Approved Value: Rs.' : 'Based on Estimated Value: Rs.') + _pdfGrandTotal.toLocaleString('en-IN');
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 100, 100);
  doc.text(_pdfPayLabel, 12, yPos);
  yPos += 5;
  const _pdfPayTerms = [
    ['Upon finalization of design and confirmation of order', 10],
    ['Upon procurement and shifting of materials (plywood) to site / factory', 50],
    ['Upon completion of basic structure work', 30],
    ['Prior to installation of hardware and handle fittings', 5],
    ['Upon completion of entire work and prior to handover', 5],
  ];
  _pdfPayTerms.forEach(([desc, pct], i) => {
    const rowBg = (i % 2 === 0) ? [235, 245, 255] : [248, 248, 255];
    doc.setFillColor(...rowBg);
    doc.rect(10, yPos, 127, 6, 'F');
    doc.rect(137, yPos, 24, 6, 'F');
    doc.rect(161, yPos, 39, 6, 'F');
    doc.setDrawColor(200, 200, 200); doc.setLineWidth(0.1);
    doc.rect(10, yPos, 127, 6); doc.rect(137, yPos, 24, 6); doc.rect(161, yPos, 39, 6);
    doc.setTextColor(...blackColor); doc.setFontSize(7.5);
    doc.setFont('helvetica', 'normal');
    doc.text(desc.length > 65 ? desc.substring(0, 65) + '…' : desc, 12, yPos + 4);
    doc.setFont('helvetica', 'bold');
    doc.text(pct + '%', 149, yPos + 4, { align: 'center' });
    doc.text('Rs.' + Math.round(_pdfGrandTotal * pct / 100).toLocaleString('en-IN'), 198, yPos + 4, { align: 'right' });
    yPos += 6;
  });
  yPos += 8;

  const drawPageBorder = () => {
    doc.setDrawColor(...blackColor);
    doc.setLineWidth(1);
    doc.rect(5, 5, 200, 287);
  };
  const startTermsPage = () => {
    drawPageBorder();
    doc.addPage();
    yPos = 15;
    doc.setFillColor(...goldColor);
    doc.setTextColor(...whiteColor);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.rect(10, yPos, 190, 8, 'F');
    doc.text('ESTIMATE TERMS (CONTINUED)', 105, yPos + 5.5, { align: 'center' });
    yPos += 11;
  };

  ESTIMATE_TERMS_SECTIONS.forEach((section, sectionIndex) => {
    if (yPos + 11 > 280) startTermsPage();
    doc.setFillColor(...goldColor);
    doc.setTextColor(...whiteColor);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.rect(10, yPos, 190, 8, 'F');
    doc.text(section.title, 105, yPos + 5.5, { align: 'center' });
    yPos += 10;

    section.bullets.forEach((text, bulletIndex) => {
      doc.setFontSize(7.5);
      doc.setFont('helvetica', 'normal');
      const lines = doc.splitTextToSize('- ' + text, 180);
      const rowH = Math.max(7, lines.length * 4.2 + 2);
      if (yPos + rowH > 280) startTermsPage();
      const rowBg = (bulletIndex % 2 === 0) ? [251, 233, 231] : [255, 249, 249];
      doc.setFillColor(...rowBg);
      doc.rect(10, yPos, 190, rowH, 'F');
      doc.setDrawColor(220, 220, 220);
      doc.setLineWidth(0.1);
      doc.rect(10, yPos, 190, rowH);
      doc.setTextColor(...blackColor);
      doc.text(lines, 12, yPos + 4.5, { lineHeightFactor: 1.35 });
      yPos += rowH;
    });
    if (sectionIndex < ESTIMATE_TERMS_SECTIONS.length - 1) yPos += 3;
  });

  // Footer follows the terms and moves to a fresh page if needed.
  if (yPos + 13 > 284) {
    startTermsPage();
    yPos = 272;
  } else {
    yPos = Math.max(yPos + 8, 272);
  }
  doc.setTextColor(...goldColor);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('Thank you for choosing InteriorCrew!', 105, yPos, { align: 'center' });
  yPos += 5;
  doc.setFontSize(8);
  doc.setTextColor(100, 100, 100);
  doc.text('For any queries, please contact us at interiorcrewco@gmail.com', 105, yPos, { align: 'center' });

  drawPageBorder();

  // Save PDF
  doc.save(`${_estimateExportName(customerName, estimate)}.pdf`);
}

// Download all estimates for a specific customer
function downloadCustomerEstimates(customerId) {
  const user = getCurrentUser();
  const estimates = getFromStorage(STORAGE_KEYS.estimates);
  const customers = getFromStorage(STORAGE_KEYS.customers);
  
  console.log('[downloadCustomerEstimates] User role:', user?.role, 'Customer ID:', customerId);
  
  // Get customer details
  const customer = customers.find(c => c.id === customerId);
  if (!customer) {
    alert('Customer not found.');
    return;
  }
  
  // Build the same role-filtered array that downloadEstimatePDF uses internally,
  // so the index we pass is always consistent with what that function expects.
  let roleFilteredEstimates = estimates;
  if (user && user.role === 'customer') {
    const cid = user.customerId || null;
    roleFilteredEstimates = cid
      ? estimates.filter(e => e.customerId === cid)
      : estimates.filter(e => e.customerEmail === user.email);
  } else if (user && user.role === 'manager') {
    const managerCustomerIds = customers
      .filter(c => c.managerId == user.managerId)
      .map(c => c.id);
    roleFilteredEstimates = estimates.filter(e => managerCustomerIds.includes(e.customerId));
  }

  // Filter estimates for this customer by ID (within the role-filtered set)
  let customerEstimates = roleFilteredEstimates.filter(est => 
    _estimateMatchesCustomer(est, customer)
  );
  
  if (customerEstimates.length === 0) {
    alert('No estimates found for this customer.');
    return;
  }
  
  // If there are approved estimates, only download those revisions.
  const approvedEstimates = customerEstimates.filter(est => est.status === 'Approved');
  if (approvedEstimates.length > 0) {
    customerEstimates = approvedEstimates;
    console.log('[downloadCustomerEstimates] Found approved estimates, filtering to approved only:', approvedEstimates.length);
  }
  
  // For Manager and Customer: Download individual PDFs with slight delay
  // For Admin: Download as Excel workbook with all estimates
  if (user && (user.role === 'manager' || user.role === 'customer')) {
    // Download each estimate as separate PDF
    console.log('[downloadCustomerEstimates] Downloading', customerEstimates.length, 'PDFs for', user.role);
    
    if (customerEstimates.length === 1) {
      // Single estimate - use role-filtered index so downloadEstimatePDF resolves correctly
      downloadEstimatePDF(roleFilteredEstimates.indexOf(customerEstimates[0]));
    } else {
      // Multiple estimates - stagger downloads
      alert(`Downloading ${customerEstimates.length} estimate(s) as PDF files...`);
      customerEstimates.forEach((est, idx) => {
        setTimeout(() => {
          downloadEstimatePDF(roleFilteredEstimates.indexOf(est));
        }, idx * 800); // Stagger by 800ms
      });
    }
  } else {
    // Admin gets comprehensive Excel workbook
    console.log('[downloadCustomerEstimates] Downloading Excel workbook for admin with', customerEstimates.length, 'estimates');
    downloadCustomerEstimatesExcel(customerId, customerEstimates, customer);
  }
}

// Excel workbook generator for Admin (multiple estimates in one file)
function downloadCustomerEstimatesExcel(customerId, customerEstimates, customer) {
  console.log('[downloadCustomerEstimatesExcel] Downloading', customerEstimates.length, 'estimates for', customer.name, 'using NEW FORMAT');
  
  // Create workbook
  const wb = XLSX.utils.book_new();

  // -- Sheet 1: Estimates Summary --
  const summaryHeader = ['#', 'Date', 'Revision', 'Status', 'Products Count', 'Grand Total (₹)', 'Notes'];
  const summaryRows = customerEstimates.map((est, i) => [
    i + 1,
    est.date,
    est.revisionNumber ? `Rev #${est.revisionNumber}` : '1',
    est.status || 'Draft',
    est.products ? est.products.length : 0,
    parseFloat(est.total),
    est.notes || ''
  ]);
  const wsSummary = XLSX.utils.aoa_to_sheet([
    [`InteriorCrew — All Estimates for ${customer.name}`],
    [`Customer ID: ${customerId}  |  Email: ${customer.email}  |  Phone: ${customer.phone}`],
    [],
    summaryHeader,
    ...summaryRows
  ]);
  wsSummary['!cols'] = [{ wch: 4 }, { wch: 14 }, { wch: 12 }, { wch: 12 }, { wch: 16 }, { wch: 18 }, { wch: 30 }];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Estimates Summary');

  // -- One sheet per estimate using NEW FORMAT (same as individual estimate downloads) --
  customerEstimates.forEach((est, estIdx) => {
    if (!est.products || est.products.length === 0) return;

    const sheetName = `Rev${est.revisionNumber || estIdx + 1}`;
    
    // Build data array using NEW SINGLE-SHEET FORMAT
    const data = [];
    
    // Company Header Section (Row 1-3)
    data.push(['I N T E R I O R C R E W', '', '', '', '', '', '', '']);
    data.push(['Premium Interior Solutions', '', '', '', '', '', '', '']);
    data.push(['', '', '', '', '', '', '', '']);
    
    // Two-column layout: Company Info | Customer Info (Row 4-8)
    data.push(['COMPANY DETAILS', '', '', '', 'CUSTOMER DETAILS', '', '', '']);
    data.push(['Contact: +91-8792926571', '', '', '', 'Name: ' + customer.name, '', '', '']);
    data.push(['Email: interiorcrewco@gmail.com', '', '', '', 'Email: ' + customer.email, '', '', '']);
    data.push(['Website: www.interiorcrew.in', '', '', '', 'Phone: ' + customer.phone, '', '', '']);
    data.push(['', '', '', '', "Customer ID: '" + customerId, '', '', '']);
    data.push(['', '', '', '', '', '', '', '']);
    
    // Estimate Details Section (Row 10-11)
    data.push(['ESTIMATE DETAILS', '', '', '', '', '', '', '']);
    data.push(['Date:', est.date, 'Status:', est.status || 'Draft', '', '', '', est.revisionNumber ? `Rev ${est.revisionNumber}` : 'Rev 1']);
    data.push(['', '', '', '', '', '', '', '']);
    
    // Product Details Table Header (Row 13)
    const tableHeaderRow = data.length;
    data.push([
      'Sr.', 
      'Product Type', 
      'W (in)', 
      'H (in)', 
      'D (in)', 
      'Area/Qty',
      'Rate (₹/sq.ft)', 
      'Amount (₹)'
    ]);
    
    // Group products by Room Name
    const roomGroups = {};
    est.products.forEach((p, i) => {
      const roomKey = p.roomName;
      if (!roomGroups[roomKey]) {
        roomGroups[roomKey] = [];
      }
      roomGroups[roomKey].push({ ...p, index: i + 1 });
    });
    
    // Add products grouped by room
    let productStartRow = data.length;
    Object.keys(roomGroups).forEach((roomName, groupIndex) => {
      const products = roomGroups[roomName];
      
      // Room header row
      const roomHeaderRow = data.length;
      data.push([roomName, '', '', '', '', '', '', '']);
      
      // Track product type
      let lastProductType = '';
      
      // Add products for this room
      products.forEach(p => {
        const displayProductType = (p.productType !== lastProductType) ? p.productType : '';
        lastProductType = p.productType;
        
        // Check for manualQty first, fallback to calculated area
        const areaOrQty = (p.manualQty && p.manualQty > 0) 
          ? p.manualQty 
          : parseFloat(p.area.toFixed(2));
        
        data.push([
          p.index,
          displayProductType,
          p.dimensions.width,
          p.dimensions.height,
          p.dimensions.depth,
          areaOrQty,
          p.ratePerSqFt,
          parseFloat(p.costs.total.toFixed(2))
        ]);
        
        // Add material details as sub-row
        data.push([
          '',
          `  Materials: ${p.materials.plywood}${p.materials.plywoodCompany ? ' (' + p.materials.plywoodCompany + ')' : ''} Plywood with ${p.materials.laminate} Laminate and ${p.materials.hardware}${p.materials.hardwareCompany ? ' (' + p.materials.hardwareCompany + ')' : ''} Hardware`,
          '',
          '',
          '',
          '',
          '',
          ''
        ]);
      });
      
      // Add spacing between room groups
      if (groupIndex < Object.keys(roomGroups).length - 1) {
        data.push(['', '', '', '', '', '', '', '']);
      }
    });
    
    // Spacing before totals
    data.push(['', '', '', '', '', '', '', '']);
    
    // Grand Total Section
    const totalRow = data.length;
    data.push(['', '', '', '', '', 'GRAND TOTAL:', '', '₹' + parseFloat(est.total).toLocaleString('en-IN')]);
    data.push(['', '', '', '', '', '', '', '']);
    
    // Store row index for notes
    const notesRowStart = data.length;
    
    // Notes Section
    if (est.notes) {
      data.push(['NOTES:', '', '', '', '', '', '', '']);
      data.push([est.notes, '', '', '', '', '', '', '']);
      data.push(['', '', '', '', '', '', '', '']);
    }

    // ── Mode of Payment ──────────────────────────────
    data.push(['', '', '', '', '', '', '', '']);
    const paymentSectionRow = data.length;
    data.push(['MODE OF PAYMENT', '', '', '', '', '', '', '']);
    data.push(['The Client agrees to release payments as per the following schedule:', '', '', '', '', '', '', '']);
    const _hasApprovedVal = est.approvedValue !== undefined && est.approvedValue !== null && est.approvedValue !== '';
    const _grandTotalRaw = _hasApprovedVal ? parseFloat(est.approvedValue) : parseFloat(est.total);
    data.push([(_hasApprovedVal ? 'Based on Approved Value: ₹' : 'Based on Estimated Value: ₹') + _grandTotalRaw.toLocaleString('en-IN'), '', '', '', '', '', '', '']);
    data.push(['', '', '', '', '', '', '', '']);
    const payTermTableHeaderRow = data.length;
    data.push(['Payment Terms', '', '', '', '', '', 'Percentage', 'Amount']);
    const _payTerms = [
      ['Upon finalization of design and confirmation of order', 10],
      ['Upon procurement and shifting of materials (plywood) to site / factory', 50],
      ['Upon completion of basic structure work', 30],
      ['Prior to installation of hardware and handle fittings', 5],
      ['Upon completion of entire work and prior to handover', 5],
    ];
    const payTermsStartRow = data.length;
    _payTerms.forEach(([desc, pct]) => {
      data.push([desc, '', '', '', '', '', pct + '%', '₹' + Math.round(_grandTotalRaw * pct / 100).toLocaleString('en-IN')]);
    });

    // ── Estimate terms ───────────────────────────────────
    data.push(['', '', '', '', '', '', '', '']);
    const matSpecRows = [];
    ESTIMATE_TERMS_SECTIONS.forEach(section => {
      const headingRow = data.length;
      data.push([section.title, '', '', '', '', '', '', '']);
      matSpecRows.push({ row: headingRow, isHeading: true, text: section.title });
      section.bullets.forEach(text => {
        const row = data.length;
        const bullet = '• ' + text;
        data.push([bullet, '', '', '', '', '', '', '']);
        matSpecRows.push({ row, isHeading: false, text: bullet });
      });
    });

    // Footer
    const footerRowStart = data.length;
    data.push(['', '', '', '', '', '', '', '']);
    data.push(['Thank you for choosing InteriorCrew!', '', '', '', '', '', '', '']);
    data.push(['For any queries, please contact us at interiorcrewco@gmail.com', '', '', '', '', '', '', '']);
    
    // Create worksheet
    const ws = XLSX.utils.aoa_to_sheet(data);
    
    // Set column widths
    ws['!cols'] = [
      { wch: 5 },   // Sr.
      { wch: 22 },  // Product Type
      { wch: 7 },   // Width
      { wch: 7 },   // Height
      { wch: 7 },   // Depth
      { wch: 10 },  // Area/Qty
      { wch: 13 },  // Rate
      { wch: 13 }   // Amount
    ];
    
    // Apply merged cells
    const merges = [
      // Company header
      { s: { r: 0, c: 0 }, e: { r: 0, c: 7 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: 7 } },
      
      // Section headers
      { s: { r: 3, c: 0 }, e: { r: 3, c: 2 } },
      { s: { r: 3, c: 4 }, e: { r: 3, c: 7 } },
      
      // Company detail rows
      { s: { r: 4, c: 0 }, e: { r: 4, c: 2 } },
      { s: { r: 5, c: 0 }, e: { r: 5, c: 2 } },
      { s: { r: 6, c: 0 }, e: { r: 6, c: 2 } },
      
      // Customer detail rows
      { s: { r: 4, c: 4 }, e: { r: 4, c: 7 } },
      { s: { r: 5, c: 4 }, e: { r: 5, c: 7 } },
      { s: { r: 6, c: 4 }, e: { r: 6, c: 7 } },
      { s: { r: 7, c: 4 }, e: { r: 7, c: 7 } },
      
      { s: { r: 9, c: 0 }, e: { r: 9, c: 7 } },
      
      // Footer
      { s: { r: footerRowStart + 1, c: 0 }, e: { r: footerRowStart + 1, c: 7 } },
      { s: { r: footerRowStart + 2, c: 0 }, e: { r: footerRowStart + 2, c: 7 } },
    ];
    
    // Add room header merges and material row merges
    let currentRow = productStartRow;
    Object.keys(roomGroups).forEach((roomKey) => {
      merges.push({ s: { r: currentRow, c: 0 }, e: { r: currentRow, c: 7 } });
      
      const products = roomGroups[roomKey];
      currentRow++;
      products.forEach(() => {
        const materialRowIdx = currentRow + 1;
        merges.push({ s: { r: materialRowIdx, c: 1 }, e: { r: materialRowIdx, c: 7 } });
        currentRow += 2;
      });
      currentRow++;
    });
    
    // Notes merge
    if (est.notes) {
      merges.push({ s: { r: notesRowStart, c: 0 }, e: { r: notesRowStart, c: 7 } });
      merges.push({ s: { r: notesRowStart + 1, c: 0 }, e: { r: notesRowStart + 1, c: 7 } });
    }
    
    // Grand Total label merge
    merges.push({ s: { r: totalRow, c: 5 }, e: { r: totalRow, c: 6 } });

    // Payment Terms merges
    merges.push({ s: { r: paymentSectionRow,     c: 0 }, e: { r: paymentSectionRow,     c: 7 } });
    merges.push({ s: { r: paymentSectionRow + 1, c: 0 }, e: { r: paymentSectionRow + 1, c: 7 } });
    merges.push({ s: { r: paymentSectionRow + 2, c: 0 }, e: { r: paymentSectionRow + 2, c: 7 } });
    merges.push({ s: { r: payTermTableHeaderRow, c: 0 }, e: { r: payTermTableHeaderRow, c: 5 } });
    _payTerms.forEach(function(_, i) {
      merges.push({ s: { r: payTermsStartRow + i, c: 0 }, e: { r: payTermsStartRow + i, c: 5 } });
    });
    // Estimate terms merges
    matSpecRows.forEach(function(item) {
      merges.push({ s: { r: item.row, c: 0 }, e: { r: item.row, c: 7 } });
    });

    ws['!merges'] = merges;
    
    // Helper function
    const getCellAddress = (row, col) => {
      return XLSX.utils.encode_cell({ r: row, c: col });
    };
    
    // Apply cell styles
    
    // Company name styling
    const companyCell = getCellAddress(0, 0);
    if (ws[companyCell]) {
      ws[companyCell].s = {
        font: { name: 'Calibri', sz: 18, bold: true, color: { rgb: "C19A6B" } },
        alignment: { horizontal: "center", vertical: "center" },
        fill: { fgColor: { rgb: "000000" } }
      };
    }
    
    // Tagline styling
    const taglineCell = getCellAddress(1, 0);
    if (ws[taglineCell]) {
      ws[taglineCell].s = {
        font: { name: 'Calibri', sz: 11, italic: true, color: { rgb: "666666" } },
        alignment: { horizontal: "center", vertical: "center" }
      };
    }
    
    // Section headers styling
    const sectionHeaders = [
      { cell: getCellAddress(3, 0), text: 'Company Details' },
      { cell: getCellAddress(3, 4), text: 'Customer Details' },
      { cell: getCellAddress(9, 0), text: 'Estimate Details' }
    ];
    
    sectionHeaders.forEach(header => {
      if (ws[header.cell]) {
        ws[header.cell].s = {
          font: { name: 'Calibri', sz: 11, bold: true, color: { rgb: "FFFFFF" } },
          fill: { fgColor: { rgb: "C19A6B" } },
          alignment: { horizontal: header.text === 'Estimate Details' ? "center" : "left", vertical: "center" }
        };
      }
    });
    
    // Style spacer column
    const spacerCell = getCellAddress(3, 3);
    if (ws[spacerCell]) {
      ws[spacerCell].s = {
        fill: { fgColor: { rgb: "C19A6B" } }
      };
    }
    
    // Detail rows styling
    for (let row = 4; row <= 7; row++) {
      for (let col = 0; col < 8; col++) {
        const cell = getCellAddress(row, col);
        if (ws[cell] && ws[cell].v) {
          ws[cell].s = {
            font: { name: 'Calibri', sz: 10 },
            alignment: { horizontal: "left", vertical: "center" }
          };
        }
      }
    }
    
    // Estimate details row styling
    for (let col = 0; col < 8; col++) {
      const cell = getCellAddress(10, col);
      if (ws[cell] && ws[cell].v) {
        ws[cell].s = {
          font: { name: 'Calibri', sz: 10 },
          alignment: { horizontal: "left", vertical: "center" }
        };
      }
    }
    
    // Table header styling
    const headerColumns = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
    headerColumns.forEach(col => {
      const cell = col + (tableHeaderRow + 1);
      if (ws[cell]) {
        ws[cell].s = {
          font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: "FFFFFF" } },
          fill: { fgColor: { rgb: "2196F3" } },
          alignment: { horizontal: "center", vertical: "center" },
          border: {
            top: { style: "thin", color: { rgb: "000000" } },
            bottom: { style: "thin", color: { rgb: "000000" } },
            left: { style: "thin", color: { rgb: "000000" } },
            right: { style: "thin", color: { rgb: "000000" } }
          }
        };
      }
    });
    
    // Product rows styling
    for (let row = productStartRow; row < totalRow; row++) {
      for (let col = 0; col < 8; col++) {
        const cell = getCellAddress(row, col);
        if (ws[cell] && ws[cell].v !== '') {
          const isRoomHeader = col === 0 && ws[cell].v && typeof ws[cell].v === 'string' && 
                              !ws[cell].v.includes('Materials:') && !ws[getCellAddress(row, 1)].v;
          const isMaterialRow = ws[cell].v && typeof ws[cell].v === 'string' && ws[cell].v.includes('Materials:');
          
          if (isRoomHeader) {
            ws[cell].s = {
              font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: "FFFFFF" } },
              fill: { fgColor: { rgb: "FF9800" } },
              alignment: { horizontal: "center", vertical: "center" }
            };
          } else if (isMaterialRow) {
            ws[cell].s = {
              font: { name: 'Calibri', sz: 9, italic: true, color: { rgb: "666666" } },
              fill: { fgColor: { rgb: "F5F5F5" } },
              alignment: { horizontal: "left", vertical: "center" }
            };
          } else {
            ws[cell].s = {
              font: { name: 'Calibri', sz: 10 },
              alignment: { horizontal: col === 0 ? "center" : (col >= 5 ? "right" : "center"), vertical: "center" },
              border: {
                top: { style: "thin", color: { rgb: "DDDDDD" } },
                bottom: { style: "thin", color: { rgb: "DDDDDD" } },
                left: { style: "thin", color: { rgb: "DDDDDD" } },
                right: { style: "thin", color: { rgb: "DDDDDD" } }
              }
            };
          }
        }
      }
    }
    
    // Grand Total styling
    const totalCellF = getCellAddress(totalRow, 5);
    const totalCellG = getCellAddress(totalRow, 6);
    const totalCellH = getCellAddress(totalRow, 7);
    
    [totalCellF, totalCellG, totalCellH].forEach(cell => {
      if (ws[cell]) {
        ws[cell].s = {
          font: { name: 'Calibri', sz: 12, bold: true, color: { rgb: "FFFFFF" } },
          fill: { fgColor: { rgb: "4CAF50" } },
          alignment: { horizontal: "right", vertical: "center" }
        };
      }
    });
    
    // Notes styling
    if (est.notes) {
      const notesHeaderCell = getCellAddress(notesRowStart, 0);
      if (ws[notesHeaderCell]) {
        ws[notesHeaderCell].s = {
          font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: "FFFFFF" } },
          fill: { fgColor: { rgb: "607D8B" } },
          alignment: { horizontal: "left", vertical: "center" }
        };
      }
      
      const notesContentCell = getCellAddress(notesRowStart + 1, 0);
      if (ws[notesContentCell]) {
        ws[notesContentCell].s = {
          font: { name: 'Calibri', sz: 9, italic: true },
          alignment: { horizontal: "left", vertical: "top", wrapText: true }
        };
      }
    }
    
    // Payment Terms styles
    const _pmHdr2 = getCellAddress(paymentSectionRow, 0);
    if (ws[_pmHdr2]) ws[_pmHdr2].s = { font: { name: 'Calibri', sz: 12, bold: true, color: { rgb: 'FFFFFF' } }, fill: { fgColor: { rgb: 'C19A6B' } }, alignment: { horizontal: 'center', vertical: 'center' } };
    const _pmIntro2 = getCellAddress(paymentSectionRow + 1, 0);
    if (ws[_pmIntro2]) ws[_pmIntro2].s = { font: { name: 'Calibri', sz: 9, italic: true, color: { rgb: '333333' } }, alignment: { horizontal: 'left', vertical: 'center', wrapText: true } };
    [getCellAddress(payTermTableHeaderRow, 0), getCellAddress(payTermTableHeaderRow, 6), getCellAddress(payTermTableHeaderRow, 7)].forEach(function(ca) {
      if (ws[ca]) ws[ca].s = { font: { name: 'Calibri', sz: 10, bold: true, color: { rgb: 'FFFFFF' } }, fill: { fgColor: { rgb: '2196F3' } }, alignment: { horizontal: 'center', vertical: 'center' }, border: { top: { style: 'thin', color: { rgb: '000000' } }, bottom: { style: 'thin', color: { rgb: '000000' } }, left: { style: 'thin', color: { rgb: '000000' } }, right: { style: 'thin', color: { rgb: '000000' } } } };
    });
    if (!ws['!rows']) ws['!rows'] = [];
    ws['!rows'][payTermTableHeaderRow] = { hpx: 22 };
    _payTerms.forEach(function(_, i) {
      const row = payTermsStartRow + i;
      const fc = (i % 2 === 0) ? 'FFF8F0' : 'FFFFFF';
      const bd = { top: { style: 'thin', color: { rgb: 'CCCCCC' } }, bottom: { style: 'thin', color: { rgb: 'CCCCCC' } }, left: { style: 'thin', color: { rgb: 'CCCCCC' } }, right: { style: 'thin', color: { rgb: 'CCCCCC' } } };
      const cd = getCellAddress(row, 0), cp = getCellAddress(row, 6), ca = getCellAddress(row, 7);
      if (ws[cd]) ws[cd].s = { font: { name: 'Calibri', sz: 10 }, fill: { fgColor: { rgb: fc } }, border: bd, alignment: { horizontal: 'left', vertical: 'center', wrapText: true } };
      if (ws[cp]) ws[cp].s = { font: { name: 'Calibri', sz: 10 }, fill: { fgColor: { rgb: fc } }, border: bd, alignment: { horizontal: 'center', vertical: 'center' } };
      if (ws[ca]) ws[ca].s = { font: { name: 'Calibri', sz: 10 }, fill: { fgColor: { rgb: fc } }, border: bd, alignment: { horizontal: 'right', vertical: 'center' } };
      ws['!rows'][row] = { hpx: 22 };
    });
    // Estimate terms styles and wrapped row heights
    matSpecRows.forEach(function(item, i) {
      const cell = getCellAddress(item.row, 0);
      if (ws[cell]) {
        ws[cell].s = item.isHeading
          ? { font: { name: 'Calibri', sz: 11, bold: true, color: { rgb: 'FFFFFF' } }, fill: { fgColor: { rgb: 'C19A6B' } }, alignment: { horizontal: 'left', vertical: 'center', wrapText: true } }
          : { font: { name: 'Calibri', sz: 10 }, fill: { fgColor: { rgb: (i % 2 === 0) ? 'FBE9E7' : 'FFF8F0' } }, alignment: { horizontal: 'left', vertical: 'center', wrapText: true } };
      }
      ws['!rows'][item.row] = { hpx: item.isHeading ? 24 : Math.max(28, Math.ceil(item.text.length / 105) * 15 + 8) };
    });

    // Footer styling
    const footer1Cell = getCellAddress(footerRowStart + 1, 0);
    const footer2Cell = getCellAddress(footerRowStart + 2, 0);
    
    if (ws[footer1Cell]) {
      ws[footer1Cell].s = {
        font: { name: 'Calibri', sz: 11, bold: true, color: { rgb: 'C19A6B' } },
        alignment: { horizontal: 'center', vertical: 'center' }
      };
    }
    
    if (ws[footer2Cell]) {
      ws[footer2Cell].s = {
        font: { name: 'Calibri', sz: 10, color: { rgb: 'C19A6B' } },
        alignment: { horizontal: 'center', vertical: 'center' }
      };
    }
    
    // Add thick outside borders
    const lastRow = data.length - 1;
    const lastCol = 7;
    
    // Top border
    for (let col = 0; col <= lastCol; col++) {
      const cell = getCellAddress(0, col);
      if (ws[cell]) {
        if (!ws[cell].s) ws[cell].s = {};
        if (!ws[cell].s.border) ws[cell].s.border = {};
        ws[cell].s.border.top = { style: "thick", color: { rgb: "000000" } };
      }
    }
    
    // Bottom border
    for (let col = 0; col <= lastCol; col++) {
      const cell = getCellAddress(lastRow, col);
      if (ws[cell]) {
        if (!ws[cell].s) ws[cell].s = {};
        if (!ws[cell].s.border) ws[cell].s.border = {};
        ws[cell].s.border.bottom = { style: "thick", color: { rgb: "000000" } };
      }
    }
    
    // Left border
    for (let row = 0; row <= lastRow; row++) {
      const cell = getCellAddress(row, 0);
      if (ws[cell]) {
        if (!ws[cell].s) ws[cell].s = {};
        if (!ws[cell].s.border) ws[cell].s.border = {};
        ws[cell].s.border.left = { style: "thick", color: { rgb: "000000" } };
      }
    }
    
    // Right border
    for (let row = 0; row <= lastRow; row++) {
      const cell = getCellAddress(row, lastCol);
      if (ws[cell]) {
        if (!ws[cell].s) ws[cell].s = {};
        if (!ws[cell].s.border) ws[cell].s.border = {};
        ws[cell].s.border.right = { style: "thick", color: { rgb: "000000" } };
      }
    }
    
    // Set page setup
    ws['!pageSetup'] = {
      paperSize: 9,
      orientation: 'portrait',
      fitToWidth: 1,
      fitToHeight: 0,
      scale: 100
    };
    
    ws['!margins'] = {
      left: 0.5,
      right: 0.5,
      top: 0.75,
      bottom: 0.75,
      header: 0.3,
      footer: 0.3
    };
    
    XLSX.utils.book_append_sheet(wb, ws, sheetName, true);
  });

  XLSX.writeFile(wb, `${customer.name.replace(/\s+/g,'_')}_All_Estimates_${new Date().toISOString().split('T')[0]}.xlsx`);
}



console.log('? estimates.js loaded');



