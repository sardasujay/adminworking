// ============================================
// SETTINGS MODULE
// ============================================
// Purpose: Application settings and data management
//
// Features:
// - Settings save functionality
// - Password change handling
// - Comprehensive data export (multi-sheet Excel)
// - Data import (placeholder)
// - Clear all data with confirmation
//
// Export Structure:
// - Estimates Summary sheet (estimate details)
// - Product Details sheet (all products from all estimates)
// - Customers sheet
// - Deleted Customers sheet
// - Projects sheet
//
// Dependencies: storage.js (STORAGE_KEYS, getFromStorage), SheetJS XLSX library
// ============================================

/**
 * Saves application settings (placeholder functionality)
 * Shows confirmation alert
 */
function saveSettings() {
  alert('Settings saved successfully!');
}

/**
 * Handles password change request (placeholder functionality)
 * Shows confirmation alert
 * 
 * @param {Event} event - Form submit event
 */
function changePassword(event) {
  event.preventDefault();
  alert('Password changed successfully!');
}

/**
 * Saves updated admin credentials (username, password, TOTP) to localStorage.
 * Requires current password to verify identity.
 */
function saveAdminCredentials(event) {
  event.preventDefault();
  const msgEl = document.getElementById('acMsg');
  function showMsg(text, ok) {
    msgEl.textContent = text;
    msgEl.style.background = ok ? 'rgba(76,175,80,0.15)' : 'rgba(255,68,68,0.15)';
    msgEl.style.color      = ok ? '#4CAF50' : '#ff4444';
    msgEl.style.border     = ok ? '1px solid #4CAF50' : '1px solid #ff4444';
    msgEl.style.display    = 'block';
    setTimeout(function() { msgEl.style.display = 'none'; }, 4000);
  }

  const currentPwd = (document.getElementById('acCurrentPwd') || {}).value || '';
  const newUser    = ((document.getElementById('acNewUser')    || {}).value || '').trim();
  const newPwd     = (document.getElementById('acNewPwd')     || {}).value || '';
  const confirmPwd = (document.getElementById('acConfirmPwd') || {}).value || '';
  const newTotp    = ((document.getElementById('acNewTotp')   || {}).value || '').trim();

  // Read current stored creds (fallback to defaults)
  var stored = null;
  try { stored = JSON.parse(localStorage.getItem('interiorcrew_admin_creds')); } catch(e) {}
  var curUser = (stored && stored.username) ? stored.username : atob('aW50ZXJpb3JjcmV3');
  var curPass = (stored && stored.password) ? stored.password : atob('QEljcmV3MjAyNiE=');
  var curTotp = (stored && stored.totp)     ? stored.totp     : '3201';

  if (currentPwd !== curPass) { showMsg('\u274c Current password is incorrect.', false); return; }
  if (newPwd && newPwd !== confirmPwd) { showMsg('\u274c New passwords do not match.', false); return; }

  const updated = {
    username: newUser || curUser,
    password: newPwd  || curPass,
    totp:     newTotp || curTotp
  };
  localStorage.setItem('interiorcrew_admin_creds', JSON.stringify(updated));

  // Update USERS[0] in memory for current session validity
  if (typeof USERS !== 'undefined' && USERS[0]) {
    USERS[0].username = updated.username;
    USERS[0].password = updated.password;
  }

  // Clear form fields
  ['acCurrentPwd','acNewUser','acNewPwd','acConfirmPwd','acNewTotp'].forEach(function(id) {
    var el = document.getElementById(id); if (el) el.value = '';
  });
  showMsg('\u2705 Credentials updated! Use new credentials on next login.', true);
}

/**
 * Exports all application data to a multi-sheet Excel workbook
 * 
 * Sheet structure:
 * 1. Estimates Summary - Estimate overview with customer names
 * 2. Product Details - All products from all estimates (linked by Estimate No)
 * 3. Customers - Customer records
 * 4. Deleted Customers - Archived customer records
 * 5. Projects - Project records
 * 
 * File naming: InteriorCrew-Data-Export-YYYY-MM-DD-HHMMSS.xlsx
 */
function exportData() {
  const allData = {
    estimates: getFromStorage(STORAGE_KEYS.estimates),
    customers: getFromStorage(STORAGE_KEYS.customers),
    deletedCustomers: getFromStorage(STORAGE_KEYS.deletedCustomers),
    projects: getFromStorage(STORAGE_KEYS.projects),
    settings: getFromStorage(STORAGE_KEYS.settings)
  };
  
  const wb = XLSX.utils.book_new();
  
  // Estimates sheet
  if (allData.estimates.length > 0) {
    const estData = allData.estimates.map(e => {
      // Get customer details by ID
      let customerName = 'Unknown';
      let customerEmail = 'N/A';
      let customerPhone = 'N/A';
      
      if (e.customerId) {
        const customer = allData.customers.find(c => c.id === e.customerId);
        if (customer) {
          customerName = customer.name;
          customerEmail = customer.email;
          customerPhone = customer.phone;
        }
      } else {
        // Fallback for old estimates
        customerName = e.customerName || 'Unknown';
        customerEmail = e.customerEmail || 'N/A';
        customerPhone = e.customerPhone || 'N/A';
      }
      
      return {
        'Estimate ID': e.id,
        'Revision': e.revisionNumber || 1,
        'Customer ID': e.customerId || 'N/A',
        'Customer Name': customerName,
        'Email': customerEmail,
        'Phone': customerPhone,
        'Date': e.date,
        'Total Amount': e.total,
        'Status': e.status || 'Draft',
        'Products Count': e.products ? e.products.length : 0,
        'Notes': e.notes || ''
      };
    });
    const wsEst = XLSX.utils.json_to_sheet(estData);
    XLSX.utils.book_append_sheet(wb, wsEst, 'Estimates Summary');
  }
  
  // Estimate Products Detailed Sheet
  const allProducts = [];
  console.log(`[Excel Export] Processing ${allData.estimates.length} estimates`);
  
  allData.estimates.forEach(e => {
    console.log(`[Excel Export] Estimate #${e.id} has ${e.products ? e.products.length : 0} products`);
    if (e.products && e.products.length > 0) {
      // Get customer details by ID
      let customerName = 'Unknown';
      
      if (e.customerId) {
        const customer = allData.customers.find(c => c.id === e.customerId);
        if (customer) {
          customerName = customer.name;
        }
      } else {
        customerName = e.customerName || 'Unknown';
      }
      
      e.products.forEach((p, idx) => {
        allProducts.push({
          'Estimate ID': e.id,
          'Revision': e.revisionNumber || 1,
          'Customer Name': customerName,
          'Estimate Date': e.date,
          'Product #': idx + 1,
          'Product Type': p.productType,
          'Room Name': p.roomName,
          'Width (in)': p.dimensions.width,
          'Height (in)': p.dimensions.height,
          'Depth (in)': p.dimensions.depth,
          'Area (sq.ft)': p.area.toFixed(2),
          'Plywood Type': p.materials.plywood,
          'Laminate Type': p.materials.laminate,
          'Hardware': p.materials.hardware,
          'Accessories': p.materials.accessories,
          'Rate per sq.ft': p.ratePerSqFt ? `₹${p.ratePerSqFt}` : 'N/A',
          'Material Cost': p.costs.materialCost ? `₹${p.costs.materialCost.toFixed(2)}` : 'N/A',
          'Accessories Cost': p.costs.accessories ? `₹${p.costs.accessories}` : 'N/A',
          'Product Total': `₹${p.costs.total.toFixed(2)}`
        });
      });
    }
  });
  
  console.log(`[Excel Export] Total products found: ${allProducts.length}`);
  if (allProducts.length > 0) {
    const wsProducts = XLSX.utils.json_to_sheet(allProducts);
    XLSX.utils.book_append_sheet(wb, wsProducts, 'Estimate Products');
    console.log('[Excel Export] Added "Estimate Products" sheet to workbook');
  } else {
    console.log('[Excel Export] No products found - skipping "Estimate Products" sheet');
  }
  
  // Customers sheet
  if (allData.customers.length > 0) {
    const custData = allData.customers.map(c => ({
      'Customer ID': c.id,
      'Name': c.name,
      'Email': c.email,
      'Phone': c.phone,
      'Project Name': c.projectName || 'N/A',
      'Manager Name': c.managerName || 'N/A'
    }));
    const wsCust = XLSX.utils.json_to_sheet(custData);
    XLSX.utils.book_append_sheet(wb, wsCust, 'Customers');
  }
  
  // Deleted Customers sheet (archived data)
  if (allData.deletedCustomers.length > 0) {
    const delCustData = allData.deletedCustomers.map(c => ({
      'Customer ID': c.id,
      'Name': c.name,
      'Email': c.email,
      'Phone': c.phone,
      'Project Name': c.projectName || 'N/A',
      'Manager Name': c.managerName || 'N/A',
      'Deleted At': c.deletedAt || 'N/A',
      'Deleted By': c.deletedBy || 'N/A'
    }));
    const wsDelCust = XLSX.utils.json_to_sheet(delCustData);
    XLSX.utils.book_append_sheet(wb, wsDelCust, 'Deleted Customers');
  }
  
  // Projects sheet
  if (allData.projects.length > 0) {
    const projData = allData.projects.map(p => ({
      'Project Name': p.name,
      'Customer': p.customer,
      'Location': p.location,
      'Budget': p.budget,
      'Status': p.status
    }));
    const wsProj = XLSX.utils.json_to_sheet(projData);
    XLSX.utils.book_append_sheet(wb, wsProj, 'Projects');
  }
  
  XLSX.writeFile(wb, `InteriorCrew_Interior_Data_${new Date().toISOString().split('T')[0]}.xlsx`);
}

// ============ ADVANCED ESTIMATION TEMPLATE ============
// Template generator moved to estimation-template.js for better modularity

/**
 * Imports data from file — triggers the hidden file-input in admin.html.
 * For a full JSON restore, use restoreFullBackup(event) directly.
 */
function importData() {
  var inp = document.getElementById('restoreBackupInput');
  if (inp) { inp.click(); return; }
  alert('⚠️ Please use the "Restore Backup" button to import a full JSON backup.');
}

/**
 * Full Admin Backup — exports ALL data to a single JSON file.
 *
 * Includes: estimates, customers, deletedCustomers, managers, projects,
 *           pricingConfig, artisans, artisanClicks, blogs, gallery,
 *           settings, feedback, popupImage
 * Excludes: session keys (isLoggedIn, currentUser, loginDate) and adminCreds (security)
 *
 * The resulting file can be fully restored via restoreFullBackup().
 */
function exportFullBackup() {
  var user = (typeof getCurrentUser === 'function') ? getCurrentUser() : null;
  if (user && user.role !== 'admin') {
    alert('Only admin can create a full backup.');
    return;
  }

  var backupKeys = [
    'estimates', 'customers', 'deletedCustomers', 'managers',
    'projects', 'expenses', 'settings', 'pricingConfig',
    'artisans', 'artisanClicks', 'blogs', 'gallery',
    'feedback', 'popupImage'
  ];

  var payload = {
    backupVersion: 1,
    exportedAt:    new Date().toISOString(),
    exportedBy:    user ? (user.name || user.username || 'admin') : 'admin',
    _counts:       {}
  };

  backupKeys.forEach(function(k) {
    if (!STORAGE_KEYS[k]) return;
    var val = getFromStorage(STORAGE_KEYS[k]);
    payload[k] = val;
    if (Array.isArray(val)) payload._counts[k] = val.length;
  });

  var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  var url  = URL.createObjectURL(blob);
  var a    = document.createElement('a');
  a.href   = url;
  var ts   = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  a.download = 'InteriorCrew-FullBackup-' + ts + '.json';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  var counts = Object.entries(payload._counts)
    .map(function(kv) { return kv[0] + ': ' + kv[1]; }).join('\n');
  alert('\u2705 Full backup exported!\n\n' + counts + '\n\nFile: InteriorCrew-FullBackup-' + ts + '.json\n\nStore this file safely — it contains all your data and can be fully restored on any device.');
}

/**
 * Restore Full Backup — reads a JSON file created by exportFullBackup()
 * and completely replaces all local storage with the backup contents.
 *
 * @param {Event} event - File input change event
 */
function restoreFullBackup(event) {
  var file = event.target.files && event.target.files[0];
  event.target.value = '';
  if (!file) return;

  var reader = new FileReader();
  reader.onload = function(ev) {
    try {
      var data = JSON.parse(ev.target.result);

      if (!data.backupVersion) {
        alert('\u274c This file does not appear to be a Full Backup.\n\nFor merging manager exports, use the \"Merge Import\" button below instead.');
        return;
      }

      var exportedAt = data.exportedAt ? new Date(data.exportedAt).toLocaleString('en-IN') : 'unknown';
      var counts = data._counts
        ? Object.entries(data._counts).map(function(kv) { return '  ' + kv[0] + ': ' + kv[1]; }).join('\n')
        : '  (details unavailable)';

      if (!confirm(
        '\u26a0\ufe0f RESTORE BACKUP\n\n'
        + 'This will REPLACE all current data with the backup from:\n'
        + exportedAt + '\n\n'
        + 'Records in backup:\n' + counts + '\n\n'
        + 'Your current data will be overwritten.\nThis cannot be undone.\n\n'
        + 'Continue?'
      )) return;

      if (!confirm('Final confirmation: Replace all data with this backup?')) return;

      var restoreKeys = [
        'estimates', 'customers', 'deletedCustomers', 'managers',
        'projects', 'expenses', 'settings', 'pricingConfig',
        'artisans', 'artisanClicks', 'blogs', 'gallery',
        'feedback', 'popupImage'
      ];

      restoreKeys.forEach(function(k) {
        if (!STORAGE_KEYS[k]) return;
        if (data[k] !== undefined) {
          saveToStorage(STORAGE_KEYS[k], data[k]);
        }
      });

      alert('\u2705 Backup restored successfully!\n\nThe page will now reload.');
      location.reload();

    } catch (err) {
      alert('\u274c Failed to read backup file: ' + err.message);
    }
  };
  reader.onerror = function() {
    alert('\u274c Could not read the file. Please try again.');
  };
  reader.readAsText(file);
}

/**
 * Clears all application data from localStorage
 * Requires double confirmation to prevent accidental data loss
 * Reloads page after clearing data
 */
function clearAllData() {
  if (confirm('⚠️ WARNING: This will delete ALL data including estimates, customers, and projects. This action cannot be undone. Are you absolutely sure?')) {
    if (confirm('Final confirmation: Delete everything?')) {
      localStorage.removeItem(STORAGE_KEYS.estimates);
      localStorage.removeItem(STORAGE_KEYS.customers);
      localStorage.removeItem(STORAGE_KEYS.deletedCustomers);
      localStorage.removeItem(STORAGE_KEYS.projects);
      localStorage.removeItem(STORAGE_KEYS.settings);
      alert('All data has been cleared.');
      location.reload();
    }
  }
}

// ============================================
// POPUP COUPON IMAGE MANAGEMENT
// ============================================

/**
 * Saves the popup coupon image URL to localStorage
 * @param {Event} event - Form submit event
 */
function savePopupImage(event) {
  event.preventDefault();
  var url = (document.getElementById('popupImageUrl').value || '').trim();
  var msgEl = document.getElementById('popupImgMsg');
  localStorage.setItem(STORAGE_KEYS.popupImage, url);
  msgEl.textContent = '\u2705 Popup image saved! Visitors will see it after 25 seconds.';
  msgEl.style.background = 'rgba(76,175,80,0.15)';
  msgEl.style.color = '#4CAF50';
  msgEl.style.border = '1px solid #4CAF50';
  msgEl.style.display = 'block';
  setTimeout(function() { msgEl.style.display = 'none'; }, 4000);
}

/**
 * Removes the custom popup image, reverting to the default
 */
function clearPopupImage() {
  localStorage.removeItem(STORAGE_KEYS.popupImage);
  var url = document.getElementById('popupImageUrl');
  var prev = document.getElementById('popupImgPreview');
  if (url) url.value = '';
  if (prev) prev.style.display = 'none';
  var msgEl = document.getElementById('popupImgMsg');
  msgEl.textContent = '\u2705 Removed. Default image will be used.';
  msgEl.style.background = 'rgba(76,175,80,0.15)';
  msgEl.style.color = '#4CAF50';
  msgEl.style.border = '1px solid #4CAF50';
  msgEl.style.display = 'block';
  setTimeout(function() { msgEl.style.display = 'none'; }, 3000);
}

/* Load saved popup URL into the settings field & wire live preview */
document.addEventListener('DOMContentLoaded', function() {
  var urlInput = document.getElementById('popupImageUrl');
  var prev     = document.getElementById('popupImgPreview');
  var prevImg  = document.getElementById('popupImgPreviewEl');
  if (!urlInput) return;
  var saved = localStorage.getItem(STORAGE_KEYS.popupImage) || '';
  urlInput.value = saved;
  if (saved && prev && prevImg) { prevImg.src = saved; prev.style.display = 'block'; }
  urlInput.addEventListener('input', function() {
    var val = urlInput.value.trim();
    if (prev && prevImg) {
      if (val) { prevImg.src = val; prev.style.display = 'block'; }
      else { prev.style.display = 'none'; }
    }
  });
});

// ============================================
// PRICING CONFIGURATION
// ============================================

const _PLYWOOD_TYPES   = ['MR Grade', 'BWR Grade', 'BWP Grade', 'HDHMR', 'Marine Grade', 'WPC'];
const _LAMINATE_TYPES  = ['Matte Finish', 'Gloss Finish', 'Textured Laminate', 'High Gloss', 'Acrylic', 'Veneer Finish'];
const _HARDWARE_GRADES = ['Basic', 'Standard', 'Premium', 'Luxury'];
const _CHANNEL_GRADES  = ['Basic', 'Standard', 'Premium', 'Luxury'];
const _KITCHEN_ACCESSORIES = [
  'Tandem Drawer', 'Wicker Basket', 'Bottle Pullout', 'Pantry Unit', 'Detergent Cargo',
  'Cutlery Tray', 'Plate Tray', 'Glass Tray', 'D Tray', 'Magic Corner'
];

const _DEFAULT_PRICING = {
  hardwareRates:  { 'Basic': 30,  'Standard': 70,  'Premium': 110, 'Luxury': 150 },
  channelRates:   { 'Basic': 20,  'Standard': 40,  'Premium': 70,  'Luxury': 100 },
  accessoryItemRates: {
    'Tandem Drawer':   4500, 'Wicker Basket':  2500, 'Bottle Pullout': 2000,
    'Pantry Unit':     8000, 'Detergent Cargo':1800, 'Cutlery Tray':    800,
    'Plate Tray':       900, 'Glass Tray':      850, 'D Tray':           750,
    'Magic Corner':    6500
  },
  accessoriesRates: {
    'None': 0,
    'Basic (Rod + Shelves)': 3000,
    'Premium (Tandem + Organizer)': 8000
  },
  combinationRates: {
    'MR Grade':     { 'Matte Finish':1000, 'Gloss Finish':1000, 'Textured Laminate':1100, 'High Gloss':1100, 'Acrylic':1200, 'Veneer Finish':1200 },
    'BWR Grade':    { 'Matte Finish':1100, 'Gloss Finish':1100, 'Textured Laminate':1200, 'High Gloss':1200, 'Acrylic':1300, 'Veneer Finish':1300 },
    'BWP Grade':    { 'Matte Finish':1250, 'Gloss Finish':1250, 'Textured Laminate':1350, 'High Gloss':1350, 'Acrylic':1450, 'Veneer Finish':1450 },
    'HDHMR':        { 'Matte Finish':1150, 'Gloss Finish':1150, 'Textured Laminate':1250, 'High Gloss':1250, 'Acrylic':1350, 'Veneer Finish':1350 },
    'Marine Grade': { 'Matte Finish':1300, 'Gloss Finish':1300, 'Textured Laminate':1400, 'High Gloss':1400, 'Acrylic':1500, 'Veneer Finish':1500 },
    'WPC':          { 'Matte Finish':1450, 'Gloss Finish':1450, 'Textured Laminate':1550, 'High Gloss':1550, 'Acrylic':1650, 'Veneer Finish':1650 }
  },
  // key: "Room||Product"  value: flat ₹/sqft  – overrides the combination rate for that specific item
  itemOverrides: {}
};

function getPricingConfiguration() {
  const saved = getFromStorage(STORAGE_KEYS.pricingConfig);
  if (saved && typeof saved === 'object' && saved.combinationRates) {
    if (!saved.itemOverrides)              saved.itemOverrides = {};
    // Backfill missing hardware grades using strict undefined check so saved 0 is preserved
    _HARDWARE_GRADES.forEach(g => { if (saved.hardwareRates[g] === undefined || saved.hardwareRates[g] === null) saved.hardwareRates[g] = _DEFAULT_PRICING.hardwareRates[g]; });
    // Backfill newer fields for configs saved before these were added
    if (!saved.channelRates)       saved.channelRates       = { ..._DEFAULT_PRICING.channelRates };
    if (!saved.accessoryItemRates) saved.accessoryItemRates = { ..._DEFAULT_PRICING.accessoryItemRates };
    _CHANNEL_GRADES.forEach(g => { if (saved.channelRates[g] === undefined) saved.channelRates[g] = _DEFAULT_PRICING.channelRates[g]; });
    _KITCHEN_ACCESSORIES.forEach(a => { if (saved.accessoryItemRates[a] === undefined) saved.accessoryItemRates[a] = _DEFAULT_PRICING.accessoryItemRates[a]; });
    return saved;
  }
  return JSON.parse(JSON.stringify(_DEFAULT_PRICING));
}

// ── Initialize UI ─────────────────────────────────────────────
function initializePricingConfiguration() {
  const user = (typeof getCurrentUser === 'function') ? getCurrentUser() : null;
  if (user && user.role !== 'admin') return; // admin-only

  const pricing = getPricingConfiguration();

  // Hinge rates
  _HARDWARE_GRADES.forEach(g => {
    const el = document.getElementById('priceHardware_' + g);
    if (el) el.value = pricing.hardwareRates[g] ?? 0;
  });

  // Channel rates
  _CHANNEL_GRADES.forEach(g => {
    const el = document.getElementById('priceChannel_' + g);
    if (el) el.value = (pricing.channelRates ?? {})[g] ?? _DEFAULT_PRICING.channelRates[g] ?? 0;
  });

  // Kitchen accessory rates
  _KITCHEN_ACCESSORIES.forEach(a => {
    const el = document.getElementById('priceAcc_' + a.replace(/\s+/g,'_'));
    if (el) el.value = (pricing.accessoryItemRates ?? {})[a] ?? _DEFAULT_PRICING.accessoryItemRates[a] ?? 0;
  });

  // Wardrobe accessories
  const accBasicEl = document.getElementById('priceAccessoriesBasic');
  const accPremEl  = document.getElementById('priceAccessoriesPremium');
  if (accBasicEl) accBasicEl.value = pricing.accessoriesRates['Basic (Rod + Shelves)']     ?? 3000;
  if (accPremEl)  accPremEl.value  = pricing.accessoriesRates['Premium (Tandem + Organizer)'] ?? 8000;

  // Combination rates table
  const tbody = document.getElementById('combinationRatesBody');
  if (tbody) {
    tbody.innerHTML = '';
    _PLYWOOD_TYPES.forEach(plywood => {
      const row = document.createElement('tr');
      row.style.borderBottom = '1px solid #1e1e1e';

      const nameCell = document.createElement('td');
      nameCell.style.cssText = 'padding:10px 12px;font-weight:600;color:#c19a6b;border-right:1px solid #333;white-space:nowrap;';
      nameCell.textContent = plywood;
      row.appendChild(nameCell);

      _LAMINATE_TYPES.forEach(laminate => {
        const cell = document.createElement('td');
        cell.style.cssText = 'padding:6px;text-align:center;border-right:1px solid #1e1e1e;';
        const input = document.createElement('input');
        input.type = 'number'; input.min = '0'; input.step = '10';
        input.className = 'pricing-input';
        input.style.cssText = 'width:80px;text-align:center;padding:6px;';
        input.id = `price_${plywood.replace(/\s+/g,'_')}_${laminate.replace(/\s+/g,'_')}`;
        const val = pricing.combinationRates[plywood]?.[laminate];
        input.value = val !== undefined ? val : 0;
        cell.appendChild(input);
        row.appendChild(cell);
      });
      tbody.appendChild(row);
    });
  }

  // Item overrides
  _renderItemOverridesTable(pricing.itemOverrides || {});

  // Populate room dropdown
  _populateOverrideRoomDropdown();
}

// ── Save pricing (admin only) ─────────────────────────────────
function savePricingConfiguration() {
  const user = (typeof getCurrentUser === 'function') ? getCurrentUser() : null;
  if (user && user.role !== 'admin') { alert('Only admin can change pricing.'); return; }

  const pricing = {
    hardwareRates:  {},
    channelRates:   {},
    accessoryItemRates: {},
    accessoriesRates: {
      'None': 0,
      'Basic (Rod + Shelves)': parseFloat(document.getElementById('priceAccessoriesBasic')?.value) || 3000,
      'Premium (Tandem + Organizer)': parseFloat(document.getElementById('priceAccessoriesPremium')?.value) || 8000
    },
    combinationRates: {},
    itemOverrides: {}
  };

  _HARDWARE_GRADES.forEach(g => {
    const el = document.getElementById('priceHardware_' + g);
    pricing.hardwareRates[g] = el ? (parseFloat(el.value) || 0) : (_DEFAULT_PRICING.hardwareRates[g] || 0);
  });

  _CHANNEL_GRADES.forEach(g => {
    const el = document.getElementById('priceChannel_' + g);
    pricing.channelRates[g] = el ? (parseFloat(el.value) || 0) : (_DEFAULT_PRICING.channelRates[g] || 0);
  });

  _KITCHEN_ACCESSORIES.forEach(a => {
    const el = document.getElementById('priceAcc_' + a.replace(/\s+/g,'_'));
    pricing.accessoryItemRates[a] = el ? (parseFloat(el.value) || 0) : (_DEFAULT_PRICING.accessoryItemRates[a] || 0);
  });

  _PLYWOOD_TYPES.forEach(plywood => {
    pricing.combinationRates[plywood] = {};
    _LAMINATE_TYPES.forEach(laminate => {
      const id = `price_${plywood.replace(/\s+/g,'_')}_${laminate.replace(/\s+/g,'_')}`;
      const el = document.getElementById(id);
      pricing.combinationRates[plywood][laminate] = el ? (parseFloat(el.value) || 0) : 0;
    });
  });

  // Collect item overrides from the rendered table
  document.querySelectorAll('.item-override-row').forEach(row => {
    const key  = row.dataset.key;
    const rateEl = row.querySelector('.override-rate-input');
    const rate = parseFloat(rateEl?.value) || 0;
    if (key && rate > 0) pricing.itemOverrides[key] = rate;
  });

  saveToStorage(STORAGE_KEYS.pricingConfig, pricing);
  alert('✓ Pricing saved! Changes apply to all new estimates.');
}

// ── Reset to defaults ─────────────────────────────────────────
function resetPricingToDefaults() {
  const user = (typeof getCurrentUser === 'function') ? getCurrentUser() : null;
  if (user && user.role !== 'admin') { alert('Only admin can reset pricing.'); return; }
  if (!confirm('Reset all pricing to defaults? This overwrites your current configuration.')) return;
  localStorage.removeItem(STORAGE_KEYS.pricingConfig);
  initializePricingConfiguration();
  alert('✓ Pricing reset to defaults.');
}

// ── Export pricing to Excel ───────────────────────────────────
function exportPricingExcel() {
  if (typeof XLSX === 'undefined') { alert('Excel library not loaded. Please refresh the page.'); return; }
  const pricing = getPricingConfiguration();
  const wb = XLSX.utils.book_new();

  // Sheet 1: Combination Rates
  const s1 = [['Plywood Type', ..._LAMINATE_TYPES]];
  _PLYWOOD_TYPES.forEach(p => s1.push([p, ..._LAMINATE_TYPES.map(l => pricing.combinationRates[p]?.[l] ?? 0)]));
  const ws1 = XLSX.utils.aoa_to_sheet(s1);
  ws1['!cols'] = [{wch:16}, ..._LAMINATE_TYPES.map(() => ({wch:14}))];
  _styleExcelHeader(ws1, 0, _LAMINATE_TYPES.length + 1, 'C19A6B');
  XLSX.utils.book_append_sheet(wb, ws1, 'Combination Rates');

  // Sheet 2: Hinge (Hardware) Rates
  const s2 = [['Grade', 'Hinge Add-on Rate (₹/sqft)']];
  _HARDWARE_GRADES.forEach(g => s2.push([g, pricing.hardwareRates[g] ?? 0]));
  const ws2 = XLSX.utils.aoa_to_sheet(s2);
  ws2['!cols'] = [{wch:14}, {wch:26}];
  _styleExcelHeader(ws2, 0, 2, '2196F3');
  XLSX.utils.book_append_sheet(wb, ws2, 'Hinge Rates');

  // Sheet 3: Channel Rates
  const s3ch = [['Grade', 'Channel Add-on Rate (₹/sqft)']];
  _CHANNEL_GRADES.forEach(g => s3ch.push([g, (pricing.channelRates ?? {})[g] ?? 0]));
  const ws3ch = XLSX.utils.aoa_to_sheet(s3ch);
  ws3ch['!cols'] = [{wch:14}, {wch:26}];
  _styleExcelHeader(ws3ch, 0, 2, '9C27B0');
  XLSX.utils.book_append_sheet(wb, ws3ch, 'Channel Rates');

  // Sheet 4: Kitchen Accessory Rates
  const s4acc = [['Accessory', 'Default Rate (₹ per piece)']];
  _KITCHEN_ACCESSORIES.forEach(a => s4acc.push([a, (pricing.accessoryItemRates ?? {})[a] ?? 0]));
  const ws4acc = XLSX.utils.aoa_to_sheet(s4acc);
  ws4acc['!cols'] = [{wch:22}, {wch:26}];
  _styleExcelHeader(ws4acc, 0, 2, '009688');
  XLSX.utils.book_append_sheet(wb, ws4acc, 'Accessory Rates');

  // Sheet 5: Item Overrides (filled with existing + 20 blank rows for new entries)
  const s3 = [
    ['Room / Area', 'Product Type', 'Rate (₹/sqft)', 'Notes'],
    ['Instructions: Fill Room, Product and Rate > 0 to create an override. Leave blank rows empty.', '', '', '']
  ];
  Object.entries(pricing.itemOverrides || {}).forEach(([key, rate]) => {
    const [room, prod] = key.split('||');
    s3.push([room, prod, rate, '']);
  });
  for (let i = 0; i < 30; i++) s3.push(['', '', '', '']);
  const ws3 = XLSX.utils.aoa_to_sheet(s3);
  ws3['!cols'] = [{wch:22}, {wch:26}, {wch:16}, {wch:30}];
  _styleExcelHeader(ws3, 0, 4, 'FF9800');
  XLSX.utils.book_append_sheet(wb, ws3, 'Item Overrides');

  XLSX.writeFile(wb, 'InteriorCrew_PricingConfig.xlsx');
}

function _styleExcelHeader(ws, row, cols, colorHex) {
  const C = (r, c) => XLSX.utils.encode_cell({r, c});
  for (let c = 0; c < cols; c++) {
    if (ws[C(row, c)]) ws[C(row, c)].s = {
      font: {name:'Calibri', sz:11, bold:true, color:{rgb:'FFFFFF'}},
      fill: {fgColor: {rgb: colorHex}},
      alignment: {horizontal:'center', vertical:'center'},
      border: {top:{style:'thin'}, bottom:{style:'thin'}, left:{style:'thin'}, right:{style:'thin'}}
    };
  }
}

// ── Import pricing from Excel ─────────────────────────────────
function importPricingExcel(event) {
  const user = (typeof getCurrentUser === 'function') ? getCurrentUser() : null;
  if (user && user.role !== 'admin') { alert('Only admin can import pricing.'); return; }
  if (typeof XLSX === 'undefined') { alert('Excel library not loaded.'); return; }

  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(e) {
    try {
      const wb = XLSX.read(e.target.result, {type:'binary'});
      _processPricingImport(wb);
    } catch(err) {
      alert('Error reading file: ' + err.message);
    }
  };
  reader.readAsBinaryString(file);
  event.target.value = '';
}

function _processPricingImport(wb) {
  const pricing = getPricingConfiguration();
  let changed = 0;

  // Sheet: Combination Rates
  const ws1 = wb.Sheets['Combination Rates'];
  if (ws1) {
    const rows = XLSX.utils.sheet_to_json(ws1, {header:1});
    const lams = rows[0] ? rows[0].slice(1) : [];
    for (let r = 1; r < rows.length; r++) {
      const ply = rows[r][0];
      if (!ply) continue;
      if (!pricing.combinationRates[ply]) pricing.combinationRates[ply] = {};
      lams.forEach((lam, i) => {
        const rate = parseFloat(rows[r][i + 1]);
        if (!isNaN(rate) && rate > 0) { pricing.combinationRates[ply][lam] = rate; changed++; }
      });
    }
  }

  // Sheet: Hinge Rates
  const ws2 = wb.Sheets['Hinge Rates'] || wb.Sheets['Hardware Rates'];
  if (ws2) {
    const rows = XLSX.utils.sheet_to_json(ws2, {header:1});
    for (let r = 1; r < rows.length; r++) {
      const [grade, rate] = rows[r];
      if (grade && !isNaN(parseFloat(rate))) { pricing.hardwareRates[grade] = parseFloat(rate); changed++; }
    }
  }

  // Sheet: Channel Rates
  if (!pricing.channelRates) pricing.channelRates = { ..._DEFAULT_PRICING.channelRates };
  const wsCh = wb.Sheets['Channel Rates'];
  if (wsCh) {
    const rows = XLSX.utils.sheet_to_json(wsCh, {header:1});
    for (let r = 1; r < rows.length; r++) {
      const [grade, rate] = rows[r];
      if (grade && !isNaN(parseFloat(rate))) { pricing.channelRates[grade] = parseFloat(rate); changed++; }
    }
  }

  // Sheet: Accessory Rates
  if (!pricing.accessoryItemRates) pricing.accessoryItemRates = { ..._DEFAULT_PRICING.accessoryItemRates };
  const wsAcc = wb.Sheets['Accessory Rates'];
  if (wsAcc) {
    const rows = XLSX.utils.sheet_to_json(wsAcc, {header:1});
    for (let r = 1; r < rows.length; r++) {
      const [name, rate] = rows[r];
      if (name && !isNaN(parseFloat(rate))) { pricing.accessoryItemRates[name] = parseFloat(rate); changed++; }
    }
  }

  // Sheet: Item Overrides  (row 0 = header, row 1 = instructions, rows 2+ = data)
  const ws3 = wb.Sheets['Item Overrides'];
  if (ws3) {
    const rows = XLSX.utils.sheet_to_json(ws3, {header:1});
    pricing.itemOverrides = {};
    for (let r = 2; r < rows.length; r++) {
      const [room, prod, rate] = rows[r];
      if (room && prod && !isNaN(parseFloat(rate)) && parseFloat(rate) > 0) {
        pricing.itemOverrides[`${room}||${prod}`] = parseFloat(rate);
        changed++;
      }
    }
  }

  if (changed > 0) {
    saveToStorage(STORAGE_KEYS.pricingConfig, pricing);
    initializePricingConfiguration();
    alert(`✓ Pricing imported! ${changed} values updated.`);
  } else {
    alert('No valid pricing data found in the uploaded file.\n\nMake sure you use the exported template (InteriorCrew_PricingConfig.xlsx).');
  }
}

// ── Item Overrides UI ─────────────────────────────────────────
// All room→products map used for dropdowns
const _OVERRIDE_ROOMS = (function() {
  const BEDROOM = ['Wardrobe (Swing)','Wardrobe (Sliding)','Loft Storage','Drawer Unit','Bed with Storage',
                   'Bed without Storage','Side Tables','Dressing Table','Study Table','Open Shelves','TV Unit','Wall Design'];
  return {
    'Kitchen':        ['Lower Cabinets','Upper Cabinets','Loft Storage','Tall Unit','Open Shelves',
                       'Tandem Drawer','Wicker Basket','Bottle Pullout','Pantry Unit','Detergent Cargo',
                       'Cutlery Tray','Plate Tray','Glass Tray','D Tray','Magic Corner'],
    'Master Bedroom': BEDROOM,
    'Kids Bedroom':   BEDROOM,
    'Guest Bedroom':  BEDROOM,
    'Extra Room':     BEDROOM,
    'Living Room':    ['TV Unit','Wall Panels','Wall Design','Crockery Unit','Book Shelf','False Ceiling'],
    'Pooja Room':     ['Pooja Unit','Wall Cladding','Open Shelves'],
    'Dining Room':    ['Crockery Unit','Open Shelves','Wall Design'],
    'Utility Area':   ['Utility Cabinets','Washing Area'],
    'Entrance/Foyer': ['Shoe Rack','Console Unit','Wall Design'],
    'Balcony':        ['Storage Unit','Seating'],
  };
})();

function _populateOverrideRoomDropdown() {
  const sel = document.getElementById('overrideRoom');
  if (!sel) return;
  sel.innerHTML = '<option value="">-- Select Room --</option>' +
    Object.keys(_OVERRIDE_ROOMS).map(r => `<option value="${r}">${r}</option>`).join('');
}

function populateOverrideProducts() {
  const room = document.getElementById('overrideRoom')?.value;
  const sel  = document.getElementById('overrideProduct');
  if (!sel) return;
  const prods = _OVERRIDE_ROOMS[room] || [];
  sel.innerHTML = '<option value="">-- Select Product --</option>' +
    prods.map(p => `<option value="${p}">${p}</option>`).join('');
  // Also allow custom product text
  const cust = document.getElementById('overrideProductCustom');
  if (cust) cust.value = '';
}

function addItemOverride() {
  const room    = document.getElementById('overrideRoom')?.value;
  const prodSel = document.getElementById('overrideProduct')?.value;
  const prodCst = (document.getElementById('overrideProductCustom')?.value || '').trim();
  const prod    = prodCst || prodSel;
  const rate    = parseFloat(document.getElementById('overrideRate')?.value);

  if (!room)          { alert('Please select a Room.'); return; }
  if (!prod)          { alert('Please select or type a Product.'); return; }
  if (!rate || rate <= 0) { alert('Please enter a valid Rate > 0.'); return; }

  const pricing = getPricingConfiguration();
  pricing.itemOverrides[`${room}||${prod}`] = rate;
  saveToStorage(STORAGE_KEYS.pricingConfig, pricing);
  _renderItemOverridesTable(pricing.itemOverrides);

  // Clear form
  if (document.getElementById('overrideRate')) document.getElementById('overrideRate').value = '';
  if (document.getElementById('overrideProductCustom')) document.getElementById('overrideProductCustom').value = '';
}

function removeItemOverride(encodedKey) {
  const key = decodeURIComponent(encodedKey);
  const pricing = getPricingConfiguration();
  delete pricing.itemOverrides[key];
  saveToStorage(STORAGE_KEYS.pricingConfig, pricing);
  _renderItemOverridesTable(pricing.itemOverrides);
}

function _renderItemOverridesTable(overrides) {
  const cont = document.getElementById('overridesTableContainer');
  if (!cont) return;
  const entries = Object.entries(overrides || {});
  if (entries.length === 0) {
    cont.innerHTML = '<p style="color:#555;font-size:13px;padding:10px 0;">No item overrides set. Add one above.</p>';
    return;
  }
  cont.innerHTML = `
    <table style="width:100%;border-collapse:collapse;background:#0a0a0a;border-radius:8px;overflow:hidden;">
      <thead>
        <tr style="background:#1a1a1a;">
          <th style="padding:10px 12px;text-align:left;color:#c19a6b;font-size:12px;border-bottom:1px solid #333;">Room / Area</th>
          <th style="padding:10px 12px;text-align:left;color:#c19a6b;font-size:12px;border-bottom:1px solid #333;">Product Type</th>
          <th style="padding:10px 12px;text-align:center;color:#c19a6b;font-size:12px;border-bottom:1px solid #333;">Rate (₹/sqft)</th>
          <th style="padding:10px 12px;text-align:center;color:#c19a6b;font-size:12px;border-bottom:1px solid #333;">Action</th>
        </tr>
      </thead>
      <tbody>
        ${entries.map(([key, rate], i) => {
          const [room, prod] = key.split('||');
          const bg = i % 2 === 0 ? '#0d0d0d' : '#111';
          const enc = encodeURIComponent(key);
          return `<tr class="item-override-row" data-key="${key.replace(/"/g,'&quot;')}" style="background:${bg};">
            <td style="padding:9px 12px;color:#aaa;font-size:13px;">${room}</td>
            <td style="padding:9px 12px;color:#fff;font-size:13px;font-weight:600;">${prod}</td>
            <td style="padding:9px 12px;text-align:center;">
              <input class="override-rate-input pricing-input" type="number" min="0" step="10"
                value="${rate}" style="width:90px;text-align:center;padding:5px;">
            </td>
            <td style="padding:9px 12px;text-align:center;">
              <button onclick="removeItemOverride('${enc}')"
                style="background:#f44336;color:#fff;border:none;padding:4px 10px;border-radius:4px;cursor:pointer;font-size:11px;">
                <i class="fas fa-trash"></i>
              </button>
            </td>
          </tr>`;
        }).join('')}
      </tbody>
    </table>`;
}

// ============================================
// MERGE IMPORT / JSON EXPORT
// ============================================

/**
 * Exports a scoped JSON snapshot for merge-import.
 *
 * SCOPE RULES
 * ───────────
 * Admin   → exports ALL estimates + ALL customers + ALL managers.
 * Manager → exports ONLY:
 *             • estimates whose customerId belongs to a customer assigned to this manager
 *             • those customers (new AND old, active AND completed / rejected)
 *             • the manager's own record
 *
 * WHAT EACH ESTIMATE CONTAINS (full record, nothing stripped)
 * ─────────────────────────────────────────────────────
 *   id, customerId, revisionNumber, property, date, total, status, notes,
 *   approvedValue      ← final negotiated contract value
 *   lastModified       ← timestamp of last admin/manager edit
 *   products[]         ← every room item with dimensions, materials, costs
 *   payments[]         ← every recorded payment (date, stage, amount, mode,
 *                         reference/UTR, note, receipt ID)
 *
 * Admin imports this file via "Merge Import" — records are matched by ID
 * so the same file can be imported multiple times safely (duplicates skipped).
 */

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN SYNC PACKAGE  (Admin → All Managers)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Export one "Admin Sync Package" containing every manager's segment.
 *
 * FILE STRUCTURE
 * ──────────────
 *   adminSyncVersion : 1
 *   exportedAt       : ISO timestamp
 *   exportedBy       : admin name
 *   pricingConfig    : full pricing config — shared for all managers
 *   managerSegments  : [
 *     {
 *       managerId    : <id>,
 *       managerName  : <name>,
 *       managerRecord: { id, name, username, email, phone, estimatePermission }
 *                        ↑ password intentionally excluded for security
 *       estimates    : [ full estimate records for this manager's customers ]
 *       customers    : [ customer records assigned to this manager ]
 *     }, …
 *   ]
 *
 * Admin exports ONE file and shares it with ALL managers.
 * Each manager imports the same file — the system automatically finds
 * their own segment and ignores other managers' data.
 *
 * CALLED BY: admin.html "Export Admin Sync" button
 */
function exportAdminSyncPackage() {
  var user = (typeof getCurrentUser === 'function') ? getCurrentUser() : null;
  if (!user || user.role !== 'admin') {
    alert('Only admin can export a sync package.');
    return;
  }

  var allEst      = getFromStorage(STORAGE_KEYS.estimates);
  var allCusts    = getFromStorage(STORAGE_KEYS.customers);
  var allMgrs     = getFromStorage(STORAGE_KEYS.managers);
  var pricingConf = getFromStorage(STORAGE_KEYS.pricingConfig);

  if (allMgrs.length === 0) {
    alert('No managers found. Add at least one manager before exporting a sync package.');
    return;
  }

  // Build one segment per manager
  var managerSegments = allMgrs.map(function(mgr) {
    var mgrId = mgr.id;

    // Customers assigned to this manager
    var mgrCustomers = allCusts.filter(function(c) {
      return String(c.managerId) === String(mgrId);
    });
    var mgrCustIds = mgrCustomers.map(function(c) { return c.id; });

    // All estimates belonging to those customers
    var mgrEstimates = allEst.filter(function(e) {
      return mgrCustIds.indexOf(e.customerId) !== -1;
    });

    // Manager record — password excluded for security
    var mgrRecord = {
      id:                 mgr.id,
      name:               mgr.name,
      username:           mgr.username,
      email:              mgr.email,
      phone:              mgr.phone,
      estimatePermission: mgr.estimatePermission || null
    };

    return {
      managerId:    mgrId,
      managerName:  mgr.name,
      managerRecord: mgrRecord,
      estimates:    mgrEstimates,
      customers:    mgrCustomers
    };
  });

  var payload = {
    adminSyncVersion: 1,
    exportedAt:       new Date().toISOString(),
    exportedBy:       user.name || user.username || 'admin',
    pricingConfig:    pricingConf,
    managerSegments:  managerSegments
  };

  var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  var url  = URL.createObjectURL(blob);
  var a    = document.createElement('a');
  a.href   = url;
  var ts   = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  a.download = 'InteriorCrew-AdminSync-' + ts + '.json';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  // Summary
  var totalEst  = managerSegments.reduce(function(s, seg) { return s + seg.estimates.length; }, 0);
  var totalCust = managerSegments.reduce(function(s, seg) { return s + seg.customers.length; }, 0);
  alert(
    '\u2705 Admin Sync Package exported!\n\n' +
    'Managers  : ' + managerSegments.length + '\n' +
    'Estimates : ' + totalEst + '\n' +
    'Customers : ' + totalCust + '\n\n' +
    'File: InteriorCrew-AdminSync-' + ts + '.json\n\n' +
    'Share this ONE file with all your managers.\n' +
    'Each manager imports it to get synced with admin data.'
  );
}

/**
 * Manager imports the Admin Sync Package exported by admin.
 *
 * WHAT GETS UPDATED ON THE MANAGER'S DEVICE
 * ──────────────────────────────────────────
 * 1. Estimates   — smart merge (admin wins for fields; local-only payments kept)
 * 2. Customers   — admin record overwrites local by id; new records inserted
 * 3. Manager record — estimatePermission refreshed (password never touched)
 * 4. Pricing config — replaced with admin's version
 *
 * The file may contain other managers' segments — those are silently skipped.
 *
 * CALLED BY: admin.html "Import Admin Sync" file input (manager banner)
 */
function importAdminSync(event) {
  var files = event.target.files;
  if (!files || files.length === 0) return;

  var user = (typeof getCurrentUser === 'function') ? getCurrentUser() : null;
  if (!user || user.role !== 'manager') {
    alert('Only managers can import an Admin Sync package.');
    event.target.value = '';
    return;
  }

  var reader = new FileReader();
  reader.onload = function(e) {
    var data;
    try {
      data = JSON.parse(e.target.result);
    } catch (err) {
      alert('Invalid JSON file. Please use the file exported by admin.');
      return;
    }

    // Validate it is an adminSyncVersion file
    if (!data.adminSyncVersion) {
      alert(
        'This is not an Admin Sync file.\n\n' +
        'Use the file created by admin via "Export Admin Sync Package".\n' +
        '(Manager export files are for admin Merge Import — not for manager import.)'
      );
      return;
    }

    // Find this manager's segment
    var mySegment = (data.managerSegments || []).find(function(seg) {
      return String(seg.managerId) === String(user.managerId);
    });

    if (!mySegment) {
      alert(
        'Your manager account is not included in this sync file.\n\n' +
        'Ask admin to re-export after your account is added, or verify you are \n' +
        'logged in with the correct manager account.'
      );
      return;
    }

    var inEst   = mySegment.estimates  || [];
    var inCusts = mySegment.customers  || [];
    var inMgrRec= mySegment.managerRecord;
    var inPricing = data.pricingConfig;

    // ── current local data ──
    var localEst   = getFromStorage(STORAGE_KEYS.estimates);
    var localCusts = getFromStorage(STORAGE_KEYS.customers);
    var localMgrs  = getFromStorage(STORAGE_KEYS.managers);

    // ─── ESTIMATES: smart merge (admin authoritative, local payments kept) ───
    var newEstCount      = 0;
    var updatedEstCount  = 0;
    var unchangedEstCount= 0;

    inEst.forEach(function(incomingEst) {
      var localIdx = localEst.findIndex(function(e) {
        return String(e.id) === String(incomingEst.id);
      });

      if (localIdx === -1) {
        // Brand-new estimate — insert as-is
        localEst.push(incomingEst);
        newEstCount++;
      } else {
        var localE  = localEst[localIdx];

        // Step 1 — Payments: keep any payment that exists locally but not in incoming
        //           (manager may have recorded payments not yet pushed to admin)
        var inPayIds = (incomingEst.payments || []).map(function(p) { return String(p.id); });
        var localOnlyPays = (localE.payments || []).filter(function(p) {
          return inPayIds.indexOf(String(p.id)) === -1;
        });
        // Merge: incoming payments + local-only payments
        var mergedPayments = (incomingEst.payments || []).concat(localOnlyPays);

        // Step 2 — Fields: admin wins (admin is authoritative direction here)
        var incomingTs = incomingEst.lastModified ? new Date(incomingEst.lastModified).getTime() : 0;
        var localTs    = localE.lastModified      ? new Date(localE.lastModified).getTime()      : 0;

        if (incomingTs >= localTs) {
          localEst[localIdx] = Object.assign({}, incomingEst, { payments: mergedPayments });
          updatedEstCount++;
        } else {
          // Local is newer for fields, but still absorb any new payments from admin side
          var localPayIds = (localE.payments || []).map(function(p) { return String(p.id); });
          var adminOnlyPays = (incomingEst.payments || []).filter(function(p) {
            return localPayIds.indexOf(String(p.id)) === -1;
          });
          if (adminOnlyPays.length > 0) {
            localEst[localIdx].payments = (localE.payments || []).concat(adminOnlyPays);
            updatedEstCount++;
          } else {
            unchangedEstCount++;
          }
        }
      }
    });

    saveToStorage(STORAGE_KEYS.estimates, localEst);

    // ─── CUSTOMERS: safe merge — manager-created local customers are NEVER touched ───
    // Rule 1: Customers that exist only locally (manager created them, admin doesn't know yet)
    //         → completely untouched, preserved as-is.
    // Rule 2: Customers admin has sent → merge using Object.assign(local → incoming) so
    //         admin fields win on conflict, but any extra fields the manager added locally
    //         (e.g. notes, custom data) survive rather than being wiped.
    // Rule 3: Brand-new customers from admin (not on this device yet) → inserted as-is.
    // Rule 4: Customer password is NEVER overwritten from admin sync.
    var newCustCount       = 0;
    var updatedCustCount   = 0;
    var inCustIds          = inCusts.map(function(c) { return String(c.id); });

    inCusts.forEach(function(inCust) {
      var localIdx = localCusts.findIndex(function(c) {
        return String(c.id) === String(inCust.id);
      });
      if (localIdx === -1) {
        // Brand-new customer from admin — insert
        localCusts.push(inCust);
        newCustCount++;
      } else {
        // Existing customer — merge: local base + admin overlay, password always local
        var localRec    = localCusts[localIdx];
        var existingPwd = localRec.password;
        // Start with local record so manager-added fields survive;
        // then overlay admin's fields so admin wins on every shared key.
        localCusts[localIdx] = Object.assign({}, localRec, inCust, {
          password: existingPwd || inCust.password
        });
        updatedCustCount++;
      }
    });

    // Count local-only customers (manager created, admin doesn't know yet) — untouched
    var localOnlyCustCount = localCusts.filter(function(c) {
      return inCustIds.indexOf(String(c.id)) === -1 &&
             String(c.managerId) === String(user.managerId);
    }).length;

    saveToStorage(STORAGE_KEYS.customers, localCusts);

    // ─── MANAGER RECORD: refresh estimatePermission (never touch password) ───
    var permRefreshed = false;
    if (inMgrRec) {
      var mgrIdx = localMgrs.findIndex(function(m) {
        return String(m.id) === String(user.managerId);
      });
      if (mgrIdx !== -1 && inMgrRec.estimatePermission !== undefined) {
        localMgrs[mgrIdx].estimatePermission = inMgrRec.estimatePermission;
        saveToStorage(STORAGE_KEYS.managers, localMgrs);
        permRefreshed = true;
      }
    }

    // ─── PRICING CONFIG: replace with admin version ───
    var pricingUpdated = false;
    if (inPricing && typeof inPricing === 'object' && Object.keys(inPricing).length > 0) {
      saveToStorage(STORAGE_KEYS.pricingConfig, inPricing);
      pricingUpdated = true;
    }

    // ─── BUILD RESULT MODAL ───
    var perm = localMgrs.find(function(m) { return String(m.id) === String(user.managerId); });
    var permInfo = '';
    if (perm && perm.estimatePermission && perm.estimatePermission.expiresAt) {
      var daysLeft = Math.ceil((new Date(perm.estimatePermission.expiresAt).getTime() - Date.now()) / 86400000);
      permInfo = daysLeft > 0
        ? '\u2705 Estimate permission active \u2014 ' + daysLeft + ' day' + (daysLeft !== 1 ? 's' : '') + ' remaining'
        : '\u26a0\ufe0f Estimate permission in file is expired \u2014 ask admin to renew';
    } else {
      permInfo = '\u26a0\ufe0f No estimate permission in this sync file';
    }

    var modalBody = document.getElementById('modalBody');
    if (modalBody) {
      modalBody.innerHTML =
        '<h3 style="color:#c19a6b;margin-bottom:20px;">\u2705 Admin Sync Complete</h3>' +
        '<p style="color:#888;font-size:13px;margin-bottom:18px;">Your device is now synced with admin\'s latest data.</p>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:18px;">' +
          _syncStatCard('New Estimates',      newEstCount,      '#4CAF50') +
          _syncStatCard('Updated Estimates',  updatedEstCount,  '#2196F3') +
          _syncStatCard('Unchanged',              unchangedEstCount, '#607D8B') +
          _syncStatCard('New Customers',          newCustCount,      '#9C27B0') +
          _syncStatCard('Updated Customers',      updatedCustCount,  '#FF9800') +
          _syncStatCard('Your Local Customers \uD83D\uDD12', localOnlyCustCount, '#4CAF50') +
          _syncStatCard('Pricing Config',         pricingUpdated ? '\u2713 Updated' : '\u2013', pricingUpdated ? '#4CAF50' : '#555', true) +
        '</div>' +
        '<div style="background:#0d0d0d;border:1px solid #2a2a2a;border-radius:8px;padding:14px;font-size:13px;color:#aaa;">' +
          permInfo +
        '</div>' +
        '<button onclick="closeModal()" class="btn-primary" style="margin-top:18px;width:100%;">Done</button>';
      document.getElementById('modal').style.display = 'block';
    } else {
      alert(
        '\u2705 Admin Sync Complete!\n\n' +
        'New Estimates      : ' + newEstCount + '\n' +
        'Updated Estimates  : ' + updatedEstCount + '\n' +
        'New Customers      : ' + newCustCount + '\n' +
        'Updated Customers  : ' + updatedCustCount + '\n' +
        'Your Local Customers: ' + localOnlyCustCount + ' preserved (untouched)\n' +
        'Pricing Config     : ' + (pricingUpdated ? 'Updated' : 'Skipped') + '\n\n' +
        permInfo
      );
    }

    event.target.value = ''; // reset file input
  };

  reader.readAsText(files[0]);
}

/** Helper: render a stat card for the importAdminSync result modal */
function _syncStatCard(label, value, color, isText) {
  return (
    '<div style="background:#0d0d0d;border:1px solid #1e1e1e;border-radius:8px;padding:14px;text-align:center;">' +
      '<div style="font-size:' + (isText ? '14' : '22') + 'px;font-weight:700;color:' + color + ';">' + value + '</div>' +
      '<div style="font-size:11px;color:#666;margin-top:4px;">' + label + '</div>' +
    '</div>'
  );
}

function exportDataJSON() {
  var user      = (typeof getCurrentUser === 'function') ? getCurrentUser() : null;
  var allEst    = getFromStorage(STORAGE_KEYS.estimates);
  var allCusts  = getFromStorage(STORAGE_KEYS.customers);
  var allMgrs   = getFromStorage(STORAGE_KEYS.managers);

  var exportedEstimates, exportedCustomers, exportedManagers;

  if (user && user.role === 'manager') {
    // ── Manager scope: only their assigned customers and those customers' estimates ──
    var myCustomerIds = allCusts
      .filter(function(c) { return String(c.managerId) === String(user.managerId); })
      .map(function(c) { return c.id; });

    // All estimates (any status, any revision) for those customers
    exportedEstimates = allEst.filter(function(e) {
      return myCustomerIds.indexOf(e.customerId) !== -1;
    });

    // Customers referenced by those estimates (union so no estimate is stranded)
    var estCustIds = exportedEstimates.map(function(e) { return e.customerId; });
    var allRelevantIds = myCustomerIds.concat(
      estCustIds.filter(function(id) { return myCustomerIds.indexOf(id) === -1; })
    );
    exportedCustomers = allCusts.filter(function(c) {
      return allRelevantIds.indexOf(c.id) !== -1;
    });

    // Only this manager's own record
    exportedManagers = allMgrs.filter(function(m) {
      return String(m.id) === String(user.managerId);
    });

  } else {
    // ── Admin / fallback: full export ──
    exportedEstimates = allEst;
    exportedCustomers = allCusts;
    exportedManagers  = allMgrs;
  }

  // ── Build summary counts for each estimate (informational — not used in import) ──
  var summary = exportedEstimates.map(function(e) {
    var cust = exportedCustomers.find(function(c) { return c.id === e.customerId; });
    return {
      estimateId:      e.id,
      customerName:    cust ? cust.name : (e.customerName || 'Unknown'),
      revisionNumber:  e.revisionNumber || 1,
      date:            e.date,
      status:          e.status || 'Draft',
      total:           e.total,
      approvedValue:   e.approvedValue !== undefined ? e.approvedValue : null,
      productCount:    (e.products  || []).length,
      paymentCount:    (e.payments  || []).length,
      totalPaid:       (e.payments  || []).reduce(function(s, p) {
                         return s + parseFloat(p.amount || 0);
                       }, 0)
    };
  });

  var payload = {
    version:       2,
    exportedAt:    new Date().toISOString(),
    exportedBy:    user ? (user.name || user.username || 'unknown') : 'unknown',
    exportedRole:  user ? user.role : 'unknown',
    _summary: {
      estimateCount:  exportedEstimates.length,
      customerCount:  exportedCustomers.length,
      managerCount:   exportedManagers.length,
      estimates:      summary
    },
    estimates:     exportedEstimates,   // full records — products[] + payments[] included
    customers:     exportedCustomers,   // for reference / future merge support
    managers:      exportedManagers
  };

  var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  var url  = URL.createObjectURL(blob);
  var a    = document.createElement('a');
  a.href   = url;
  var ts   = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  var role = user ? user.role : 'export';
  a.download = 'InteriorCrew-MergeExport-' + role + '-' + ts + '.json';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  // Show a brief confirmation with what was exported
  var msg = '\u2705 Export complete!\n\n'
    + 'Estimates : ' + exportedEstimates.length + '\n'
    + 'Customers : ' + exportedCustomers.length + '\n'
    + 'Managers  : ' + exportedManagers.length + '\n\n'
    + 'File: InteriorCrew-MergeExport-' + role + '-' + ts + '.json\n\n'
    + 'Share this file with admin to merge into the main system.';
  alert(msg);
}

/**
 * Smart Merge Import — absorbs one or more JSON files exported by any device.
 *
 * MERGE STRATEGY
 * ─────────────────────────────────────────────────────────────────────────
 * ESTIMATES (the most important entity):
 *
 *   • NEW record (ID not on admin side)
 *       → INSERT as-is. No questions asked.
 *
 *   • EXISTING record (ID already on admin side) → TWO-STEP smart merge:
 *
 *     Step 1 — Payments always merged (union by payment id)
 *       Every payment from the incoming file that is not already stored
 *       locally is appended. Payments are never deleted or overwritten.
 *       This means new payments recorded by a manager on their phone ALWAYS
 *       flow through, regardless of which side is "newer".
 *
 *     Step 2 — Main fields updated when incoming is newer
 *       Fields updated: status, products, total, notes, approvedValue,
 *                        property, lastModified
 *       Decision rule:
 *         • compare lastModified timestamps (ISO string → epoch ms)
 *         • incoming.lastModified > local.lastModified  → UPDATE fields
 *         • local has no lastModified (admin never explicitly edited)  → UPDATE fields
 *         • local.lastModified > incoming.lastModified  → KEEP local fields
 *           (admin already made a more-recent edit — e.g. approved value)
 *         • neither has lastModified  → UPDATE fields (no version info, trust incoming)
 *
 * CUSTOMERS:
 *   • NEW record → INSERT (needed so estimate → customer FK is resolvable)
 *   • EXISTING record → SKIP (admin manages customer records)
 *
 * MANAGERS:
 *   • NEW record → INSERT
 *   • EXISTING record → SKIP (admin manages credentials, never overwrite)
 *
 * Safe to import the same file multiple times — idempotent by design.
 *
 * @param {Event} event - File input change event (accepts multiple files)
 */
function mergeImportData(event) {
  var files = Array.from(event.target.files || []);
  event.target.value = '';
  if (!files.length) return;

  // ── Load current admin-side storage ──────────────────────────────────────
  var existingEstimates = getFromStorage(STORAGE_KEYS.estimates);
  var existingManagers  = getFromStorage(STORAGE_KEYS.managers);
  var existingCustomers = getFromStorage(STORAGE_KEYS.customers);

  // Build index maps — id (string) → array index for O(1) lookups & mutations
  var estIdxMap  = {};   // estimate id  → index in mergedEstimates
  existingEstimates.forEach(function(e, i) { estIdxMap[String(e.id)] = i; });

  var mgrIdSet  = new Set(existingManagers.map(function(m)  { return String(m.id); }));
  var custIdSet = new Set(existingCustomers.map(function(c) { return String(c.id); }));

  // Working copies — mutated in-place across all files, persisted once at the end
  var mergedEstimates = existingEstimates.slice();
  var mergedManagers  = existingManagers.slice();
  var mergedCustomers = existingCustomers.slice();

  // ── Counters (for the result modal) ──────────────────────────────────────
  var estInserted  = 0;   // brand-new estimates
  var estUpdated   = 0;   // existing estimates where at least one field changed
  var estUnchanged = 0;   // existing estimates — nothing was different
  var payAdded     = 0;   // individual payment entries merged across all estimates
  var mgrInserted  = 0;
  var mgrSkipped   = 0;
  var custInserted = 0;

  var filesProcessed = 0;
  var errors         = [];

  // ── Status rank — used to detect "more complete" for display only ─────────
  var _STATUS_RANK = { 'Draft':0, 'Pending':1, 'Follow Up':2, 'FollowUp':2,
                       'InProgress':3, 'Rejected':4, 'NA':5, 'Completed':6, 'Approved':7 };

  // ── After all FileReaders finish: persist + refresh UI + show modal ───────
  function _finalise() {
    if (filesProcessed < files.length) return;

    saveToStorage(STORAGE_KEYS.estimates, mergedEstimates);
    saveToStorage(STORAGE_KEYS.managers,  mergedManagers);
    saveToStorage(STORAGE_KEYS.customers, mergedCustomers);

    // Refresh live UI tables
    if (typeof loadEstimates  === 'function') try { loadEstimates();  } catch(ex) {}
    if (typeof loadManagers   === 'function') try { loadManagers();   } catch(ex) {}
    if (typeof loadCustomers  === 'function') try { loadCustomers();  } catch(ex) {}
    if (typeof loadDashboard  === 'function') try { loadDashboard();  } catch(ex) {}
    if (typeof loadDashboardData === 'function') try { loadDashboardData(); } catch(ex) {}

    // ── Error section HTML ────────────────────────────────────────────────
    var errHtml = errors.length
      ? '<div style="margin-top:12px;padding:10px;background:rgba(255,68,68,0.1);border:1px solid #f44336;border-radius:8px;font-size:12px;color:#ff8888;">'
          + '<strong><i class="fas fa-exclamation-triangle"></i> File Errors (' + errors.length + '):</strong><br><br>'
          + errors.map(function(e) { return '&bull;&nbsp;' + e; }).join('<br>')
          + '</div>'
      : '';

    // ── Stat cards HTML ───────────────────────────────────────────────────
    function _card(val, label, color, icon, border) {
      return '<div style="background:#0a0a0a;border:1px solid ' + border + ';border-radius:8px;padding:14px;text-align:center;">'
        +   '<div style="font-size:28px;font-weight:700;color:' + color + ';">' + val + '</div>'
        +   '<div style="color:#888;font-size:11px;margin-top:5px;"><i class="' + icon + '" style="color:' + color + ';"></i>&nbsp;' + label + '</div>'
        + '</div>';
    }

    var modalBody = document.getElementById('modalBody');
    if (!modalBody) {
      alert('Merge complete!\n'
        + 'Estimates  — new: ' + estInserted + ' | updated: ' + estUpdated + ' | unchanged: ' + estUnchanged + '\n'
        + 'Payments   — new entries merged: ' + payAdded + '\n'
        + 'Customers  — new: ' + custInserted + '\n'
        + 'Managers   — new: ' + mgrInserted  + ' | skipped: ' + mgrSkipped);
      return;
    }

    modalBody.innerHTML = ''
      + '<h3 style="color:#c19a6b;margin-bottom:8px;"><i class="fas fa-code-merge"></i> Merge Import Complete</h3>'
      + '<p style="color:#666;font-size:12px;margin:0 0 18px 0;">'
      + files.length + ' file' + (files.length > 1 ? 's' : '') + ' processed</p>'

      + '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:16px;">'
      + _card(estInserted,  'New Estimates',      '#4CAF50', 'fas fa-file-invoice',   '#1e4620')
      + _card(estUpdated,   'Estimates Updated',  '#2196F3', 'fas fa-sync-alt',       '#1e3a5f')
      + _card(estUnchanged, 'Already Up-to-date', '#666',    'fas fa-equals',         '#2a2a2a')
      + '</div>'

      + '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:16px;">'
      + _card(payAdded,    'Payments Merged',   '#FF9800', 'fas fa-money-bill-wave', '#5a3400')
      + _card(custInserted,'Customers Added',   '#9C27B0', 'fas fa-user',            '#3a0a5a')
      + _card(mgrInserted, 'Managers Added',    '#00BCD4', 'fas fa-user-tie',        '#003a44')
      + '</div>'

      // Smart merge rules info box
      + '<div style="background:#0a1a0a;border:1px solid #2d5a2d;border-radius:8px;padding:12px;margin-bottom:12px;font-size:12px;line-height:1.8;color:#888;">'
      + '<strong style="color:#81C784;"><i class="fas fa-info-circle"></i>&nbsp;What was merged:</strong><br>'
      + '&bull;&nbsp;<strong style="color:#aaa;">New estimates</strong> from manager\'s device &rarr; inserted directly.<br>'
      + '&bull;&nbsp;<strong style="color:#aaa;">Existing estimates</strong> &rarr; payments always added; status / products / approved value updated if manager\'s version is newer.<br>'
      + '&bull;&nbsp;<strong style="color:#aaa;">Customers</strong> &rarr; new records inserted so estimate links stay valid.<br>'
      + '&bull;&nbsp;<strong style="color:#aaa;">Manager accounts</strong> &rarr; new records only; existing accounts never overwritten.'
      + '</div>'

      + errHtml
      + '<button onclick="closeModal()" style="width:100%;margin-top:16px;padding:12px;background:#c19a6b;color:#000;border:none;border-radius:6px;font-weight:700;cursor:pointer;font-size:14px;">'
      +   '<i class="fas fa-check"></i>&nbsp;Done'
      + '</button>';

    document.getElementById('modal').style.display = 'flex';
  }

  // ── Process each file ─────────────────────────────────────────────────────
  files.forEach(function(file) {
    var reader = new FileReader();

    reader.onload = function(ev) {
      try {
        var data = JSON.parse(ev.target.result);

        var incomingEstimates = Array.isArray(data.estimates) ? data.estimates : [];
        var incomingManagers  = Array.isArray(data.managers)  ? data.managers  : [];
        var incomingCustomers = Array.isArray(data.customers) ? data.customers : [];

        if (!incomingEstimates.length && !incomingManagers.length && !incomingCustomers.length) {
          errors.push(file.name + ': no data found — was this exported with "Export JSON"?');
        }

        // ── 1. CUSTOMERS — insert-only ──────────────────────────────────
        incomingCustomers.forEach(function(cust) {
          if (!cust || cust.id == null) return;
          if (!custIdSet.has(String(cust.id))) {
            mergedCustomers.push(cust);
            custIdSet.add(String(cust.id));
            custInserted++;
          }
        });

        // ── 2. ESTIMATES — smart merge ──────────────────────────────────
        incomingEstimates.forEach(function(incoming) {
          if (!incoming || incoming.id == null) return;
          var key = String(incoming.id);

          // ── 2a. Brand-new estimate → insert ──
          if (!(key in estIdxMap)) {
            estIdxMap[key] = mergedEstimates.length;
            mergedEstimates.push(incoming);
            estInserted++;
            return;
          }

          // ── 2b. Existing estimate → smart merge ──────────────────────
          var localIdx = estIdxMap[key];
          var local    = mergedEstimates[localIdx];
          var changed  = false;

          // Step 1: merge payments (additive union by payment id)
          var localPays    = Array.isArray(local.payments)    ? local.payments.slice()    : [];
          var incomingPays = Array.isArray(incoming.payments) ? incoming.payments         : [];
          var localPayIds  = new Set(localPays.map(function(p) { return String(p.id); }));

          incomingPays.forEach(function(pay) {
            if (!pay || pay.id == null) return;
            if (!localPayIds.has(String(pay.id))) {
              localPays.push(pay);
              localPayIds.add(String(pay.id));
              payAdded++;
              changed = true;
            }
          });
          if (changed) local.payments = localPays;

          // Step 2: update main fields if incoming is newer (or local has no timestamp)
          var localTs    = local.lastModified    ? new Date(local.lastModified).getTime()    : 0;
          var incomingTs = incoming.lastModified ? new Date(incoming.lastModified).getTime() : 0;

          // incoming wins when: it is explicitly newer, OR local was never timestamped
          var updateFields = (incomingTs > localTs) || (localTs === 0);

          if (updateFields) {
            var watchedFields = ['status', 'products', 'total', 'notes',
                                 'approvedValue', 'property', 'lastModified'];
            watchedFields.forEach(function(field) {
              if (incoming[field] === undefined) return;
              var inVal  = JSON.stringify(incoming[field]);
              var locVal = JSON.stringify(local[field]);
              if (inVal !== locVal) {
                local[field] = incoming[field];
                changed = true;
              }
            });
          }

          if (changed) {
            mergedEstimates[localIdx] = local;
            estUpdated++;
          } else {
            estUnchanged++;
          }
        });

        // ── 3. MANAGERS — insert-only (admin owns credentials) ──────────
        incomingManagers.forEach(function(mgr) {
          if (!mgr || mgr.id == null) return;
          if (!mgrIdSet.has(String(mgr.id))) {
            mergedManagers.push(mgr);
            mgrIdSet.add(String(mgr.id));
            mgrInserted++;
          } else {
            mgrSkipped++;
          }
        });

      } catch (err) {
        errors.push(file.name + ': parse error — ' + err.message);
      }

      filesProcessed++;
      _finalise();
    };

    reader.onerror = function() {
      errors.push('Could not read: ' + file.name);
      filesProcessed++;
      _finalise();
    };

    reader.readAsText(file);
  });
}


/**
 * Checks whether 30 days have passed since the last admin auto-export.
 * If yes, silently triggers a full-backup download and records the timestamp.
 * Called from showDashboard() when the admin logs in / restores a session.
 */
function checkAdminAutoExportDue() {
  var THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000;
  var lastStr = localStorage.getItem(STORAGE_KEYS.lastAdminAutoExport);
  var lastTime = lastStr ? new Date(lastStr).getTime() : 0;

  if (Date.now() - lastTime < THIRTY_DAYS) return; // not due yet

  // Record this export cycle before downloading to prevent double-trigger
  localStorage.setItem(STORAGE_KEYS.lastAdminAutoExport, new Date().toISOString());

  setTimeout(function() {
    if (typeof exportFullBackup === 'function') exportFullBackup();
  }, 800);
}

console.log('\u2713 settings.js loaded');

