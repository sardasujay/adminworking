// ============================================
// EXPENSES MODULE
// ============================================
// Purpose: Admin-only expense tracking, linked to customers
// Features:
//   - Add / Edit / Delete expense entries
//   - Bill attachment (URL or text reference)
//   - Filter by customer, category, search text
//   - Per-customer total expense summary with margin view
//   - Summary stat cards
// Dependencies: storage.js, auth.js, customers.js (loadCustomers refresh)
// ============================================

const EXPENSE_CATEGORIES = [
  'Material', 'Labour', 'Transport', 'Hardware',
  'Electrical', 'Plumbing', 'Painting', 'Miscellaneous'
];

// ─────────────────────────────────────────────────────────────
// LOAD & RENDER
// ─────────────────────────────────────────────────────────────

/**
 * Main entry point — loads expenses table + customer summary + stat cards.
 * Respects current filter dropdowns and search box.
 * Admin-only.
 */
function loadExpenses() {
  const user = getCurrentUser();
  if (!user || user.role !== 'admin') {
    const tbody = document.getElementById('expensesTableBody');
    if (tbody) tbody.innerHTML = '<tr><td colspan="8" class="no-data">Access denied. Admin only.</td></tr>';
    return;
  }

  const allExpenses = getFromStorage(STORAGE_KEYS.expenses);
  const allCustomers = getFromStorage(STORAGE_KEYS.customers);
  const allEstimates = getFromStorage(STORAGE_KEYS.estimates);

  // Populate customer filter dropdown (once — avoids flicker on every keystroke)
  _populateExpenseCustomerDropdown(allCustomers);

  // Apply filters
  const filterCustId  = (document.getElementById('expFilterCustomer')?.value  || '').trim();
  const filterCat     = (document.getElementById('expFilterCategory')?.value   || '').trim();
  const filterSearch  = (document.getElementById('expSearch')?.value           || '').toLowerCase().trim();

  let expenses = allExpenses;

  if (filterCustId) {
    expenses = expenses.filter(e => String(e.customerId) === filterCustId);
  }
  if (filterCat) {
    expenses = expenses.filter(e => e.category === filterCat);
  }
  if (filterSearch) {
    expenses = expenses.filter(e =>
      (e.description  || '').toLowerCase().includes(filterSearch) ||
      (e.vendor       || '').toLowerCase().includes(filterSearch) ||
      (e.category     || '').toLowerCase().includes(filterSearch) ||
      (_custName(e.customerId, allCustomers) || '').toLowerCase().includes(filterSearch)
    );
  }

  // Sort newest first
  expenses = expenses.slice().sort((a, b) => new Date(b.date) - new Date(a.date));

  // ── Render main table ──
  const tbody = document.getElementById('expensesTableBody');
  if (!tbody) return;

  if (expenses.length === 0) {
    tbody.innerHTML = '<tr><td colspan="8" class="no-data">No expenses match the current filters.</td></tr>';
  } else {
    tbody.innerHTML = expenses.map(exp => {
      const custName = _custName(exp.customerId, allCustomers) || '<span style="color:#555;">—</span>';
      const isSafeUrl = exp.billUrl && /^https?:\/\//i.test(exp.billUrl);
      const billHtml = isSafeUrl
        ? `<a href="${_escHtml(exp.billUrl)}" target="_blank" rel="noopener noreferrer"
             style="color:#c19a6b;font-size:12px;"><i class="fas fa-paperclip"></i> View</a>`
        : (exp.billUrl
            ? `<span style="color:#f44336;font-size:12px;" title="URL must start with https://"><i class="fas fa-exclamation-triangle"></i> Invalid URL</span>`
            : (exp.billRef
                ? `<span style="color:#888;font-size:12px;"><i class="fas fa-sticky-note"></i> ${_escHtml(exp.billRef)}</span>`
                : '<span style="color:#444;font-size:12px;">—</span>'));
      const catColor = _catColor(exp.category);
      return `
        <tr>
          <td style="white-space:nowrap;">${_escHtml(exp.date || '—')}</td>
          <td>${custName}</td>
          <td>
            <span style="background:${catColor}22;color:${catColor};padding:3px 10px;border-radius:12px;font-size:12px;font-weight:600;">
              ${_escHtml(exp.category || '—')}
            </span>
          </td>
          <td style="max-width:220px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" title="${_escHtml(exp.description || '')}">
            ${_escHtml(exp.description || '—')}
          </td>
          <td style="color:#aaa;">${_escHtml(exp.vendor || '—')}</td>
          <td style="text-align:right;font-weight:700;color:#FF9800;">₹${parseFloat(exp.amount || 0).toLocaleString('en-IN')}</td>
          <td>${billHtml}</td>
          <td style="white-space:nowrap;">
            <button class="action-btn" onclick="editExpense('${exp.id}')" title="Edit"><i class="fas fa-edit"></i></button>
            <button class="action-btn" onclick="deleteExpense('${exp.id}')" style="margin-left:5px;" title="Delete"><i class="fas fa-trash"></i></button>
          </td>
        </tr>`;
    }).join('');
  }

  // ── Per-customer summary table ──
  _renderExpenseCustomerSummary(allExpenses, allCustomers, allEstimates);

  // ── Stat cards ──
  _updateExpenseStats(allExpenses);
}

// ─────────────────────────────────────────────────────────────
// STATS CARDS
// ─────────────────────────────────────────────────────────────

function _updateExpenseStats(expenses) {
  const total = expenses.reduce((s, e) => s + parseFloat(e.amount || 0), 0);

  const now = new Date();
  const thisMonthTotal = expenses
    .filter(e => {
      if (!e.date) return false;
      const [y, m] = e.date.split('-').map(Number);
      return y === now.getFullYear() && (m - 1) === now.getMonth();
    })
    .reduce((s, e) => s + parseFloat(e.amount || 0), 0);

  const custWithExpenses = new Set(expenses.map(e => e.customerId).filter(Boolean)).size;

  const el = id => document.getElementById(id);
  if (el('expTotalCount'))    el('expTotalCount').textContent    = expenses.length.toLocaleString('en-IN');
  if (el('expTotalAmount'))   el('expTotalAmount').textContent   = '₹' + total.toLocaleString('en-IN');
  if (el('expCustomersCount'))el('expCustomersCount').textContent= custWithExpenses;
  if (el('expThisMonth'))     el('expThisMonth').textContent     = '₹' + thisMonthTotal.toLocaleString('en-IN');
}

// ─────────────────────────────────────────────────────────────
// PER-CUSTOMER SUMMARY TABLE
// ─────────────────────────────────────────────────────────────

function _renderExpenseCustomerSummary(allExpenses, allCustomers, allEstimates) {
  const tbody = document.getElementById('expCustomerSummaryBody');
  if (!tbody) return;

  // Build customer → totals map
  const custMap = {};
  allExpenses.forEach(exp => {
    if (!exp.customerId) return;
    const cid = String(exp.customerId);
    if (!custMap[cid]) custMap[cid] = { count: 0, total: 0 };
    custMap[cid].count++;
    custMap[cid].total += parseFloat(exp.amount || 0);
  });

  if (Object.keys(custMap).length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="no-data">No expenses linked to any customer yet.</td></tr>';
    return;
  }

  // Sort: active projects first (by total desc), completed projects last
  const rows = Object.entries(custMap).sort((a, b) => {
    const cA = allCustomers.find(c => String(c.id) === a[0]);
    const cB = allCustomers.find(c => String(c.id) === b[0]);
    const doneA = (cA && cA.projectStatus === 'Completed') ? 1 : 0;
    const doneB = (cB && cB.projectStatus === 'Completed') ? 1 : 0;
    if (doneA !== doneB) return doneA - doneB;
    return b[1].total - a[1].total;
  });

  const STATUS_COLORS = {
    Approved: '#4CAF50', InProgress: '#2196F3', Completed: '#9C27B0',
    OnHold: '#FF9800', Draft: '#607D8B'
  };

  tbody.innerHTML = rows.map(([cid, data]) => {
    const cust        = allCustomers.find(c => String(c.id) === cid);
    const projStatus  = cust ? (cust.projectStatus || '') : '';
    const isCompleted = projStatus === 'Completed';
    const custName    = cust ? _escHtml(cust.name) : '<span style="color:#555;">Deleted Customer</span>';
    const projName    = cust ? _escHtml(cust.projectName || '—') : '—';

    const badgeColor  = STATUS_COLORS[projStatus] || '#666';
    const statusBadge = projStatus
      ? '<span style="font-size:10px;padding:2px 7px;border-radius:8px;font-weight:700;margin-left:6px;'
        + 'background:' + badgeColor + '22;color:' + badgeColor + ';">'
        + (isCompleted ? 'CLOSED' : projStatus.toUpperCase()) + '</span>'
      : '';

    // Revenue: include both Approved and Completed estimates
    const custEsts = allEstimates.filter(e =>
      String(e.customerId) === cid && (e.status === 'Approved' || e.status === 'Completed')
    );
    const revenue = custEsts.reduce((s, e) => {
      const v = (e.approvedValue !== undefined && e.approvedValue !== null && e.approvedValue !== '')
        ? e.approvedValue : e.total;
      return s + (parseFloat(v) || 0);
    }, 0);

    const margin      = revenue - data.total;
    const marginColor = margin >= 0 ? '#4CAF50' : '#f44336';

    const amountCell = isCompleted
      ? '<div style="font-size:10px;color:#9C27B0;font-weight:600;margin-bottom:2px;">Final Cost</div>'
        + '<span style="color:#9C27B0;">₹' + data.total.toLocaleString('en-IN') + '</span>'
      : '₹' + data.total.toLocaleString('en-IN');

    const marginCell = revenue > 0
      ? '<span style="color:' + marginColor + ';">₹' + margin.toLocaleString('en-IN') + '</span>'
        + (isCompleted ? '<div style="font-size:10px;color:#666;">Final</div>' : '')
      : '<span style="color:#444;">—</span>';

    const rowStyle = isCompleted
      ? 'cursor:pointer;background:rgba(156,39,176,0.04);border-left:3px solid #9C27B044;'
      : 'cursor:pointer;';

    return `
      <tr style="${rowStyle}" onclick="viewCustomerExpenses('${cid}')" title="Click to see all expenses for this customer">
        <td style="font-weight:600;">${custName}${statusBadge}</td>
        <td style="color:#888;">${projName}</td>
        <td style="text-align:center;color:#FF9800;font-weight:700;">${data.count}</td>
        <td style="text-align:right;font-weight:700;">${amountCell}</td>
        <td style="text-align:right;color:#4CAF50;font-weight:700;">${revenue > 0 ? '₹' + revenue.toLocaleString('en-IN') : '<span style="color:#444;">—</span>'}</td>
        <td style="text-align:right;font-weight:700;">${marginCell}</td>
        <td>
          <button class="action-btn" onclick="event.stopPropagation();viewCustomerExpenses('${cid}')" title="View customer expenses">
            <i class="fas fa-eye"></i>
          </button>
        </td>
      </tr>`;
  }).join('');
}

// ─────────────────────────────────────────────────────────────
// VIEW CUSTOMER EXPENSES  (modal popup)
// ─────────────────────────────────────────────────────────────

/**
 * Opens a modal with all expenses for a specific customer,
 * plus their approved revenue and net margin.
 * @param {string|number} customerId
 */
function viewCustomerExpenses(customerId) {
  const cid = String(customerId);
  const allExpenses  = getFromStorage(STORAGE_KEYS.expenses);
  const allCustomers = getFromStorage(STORAGE_KEYS.customers);
  const allEstimates = getFromStorage(STORAGE_KEYS.estimates);

  const cust        = allCustomers.find(c => String(c.id) === cid);
  const custName    = cust ? cust.name : 'Unknown Customer';
  const projStatus  = cust ? (cust.projectStatus || '') : '';
  const isCompleted = projStatus === 'Completed';

  const custExpenses = allExpenses
    .filter(e => String(e.customerId) === cid)
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  const totalExp = custExpenses.reduce((s, e) => s + parseFloat(e.amount || 0), 0);

  // Revenue from both Approved and Completed estimates
  const custEsts = allEstimates.filter(e =>
    String(e.customerId) === cid && (e.status === 'Approved' || e.status === 'Completed')
  );
  const revenue  = custEsts.reduce((s, e) => {
    const v = (e.approvedValue !== undefined && e.approvedValue !== null && e.approvedValue !== '')
      ? e.approvedValue : e.total;
    return s + (parseFloat(v) || 0);
  }, 0);
  const margin      = revenue - totalExp;
  const marginColor = margin >= 0 ? '#4CAF50' : '#f44336';

  const expRowsHtml = custExpenses.length === 0
    ? '<tr><td colspan="6" style="text-align:center;color:#555;padding:20px;">No expenses recorded for this customer.</td></tr>'
    : custExpenses.map(exp => {
        const isSafeUrl = exp.billUrl && /^https?:\/\//i.test(exp.billUrl);
        const billHtml = isSafeUrl
          ? `<a href="${_escHtml(exp.billUrl)}" target="_blank" rel="noopener noreferrer" style="color:#c19a6b;font-size:12px;"><i class="fas fa-paperclip"></i> View</a>`
          : (exp.billUrl
              ? `<span style="color:#f44336;font-size:12px;" title="URL must start with https://"><i class="fas fa-exclamation-triangle"></i> Invalid</span>`
              : (exp.billRef ? `<span style="color:#888;font-size:12px;">${_escHtml(exp.billRef)}</span>` : '—'));
        const catColor = _catColor(exp.category);
        return `
          <tr>
            <td style="white-space:nowrap;">${_escHtml(exp.date || '—')}</td>
            <td>
              <span style="background:${catColor}22;color:${catColor};padding:2px 8px;border-radius:10px;font-size:11px;font-weight:600;">
                ${_escHtml(exp.category || '—')}
              </span>
            </td>
            <td>${_escHtml(exp.description || '—')}</td>
            <td style="color:#aaa;">${_escHtml(exp.vendor || '—')}</td>
            <td style="text-align:right;font-weight:700;color:#FF9800;">₹${parseFloat(exp.amount || 0).toLocaleString('en-IN')}</td>
            <td>${billHtml}</td>
          </tr>`;
      }).join('');

  const modalBody = document.getElementById('modalBody');
  modalBody.innerHTML = `
    <div style="display:flex;align-items:flex-start;gap:10px;margin-bottom:6px;">
      <h3 style="color:#c19a6b;flex:1;margin:0;"><i class="fas fa-receipt"></i> ${_escHtml(custName)}</h3>
      ${projStatus ? `<span style="font-size:11px;padding:3px 10px;border-radius:8px;font-weight:700;white-space:nowrap;background:${isCompleted ? '#9C27B022' : '#2196F322'};color:${isCompleted ? '#9C27B0' : '#2196F3'}">${isCompleted ? '\u2713 PROJECT CLOSED' : projStatus.toUpperCase()}</span>` : ''}
    </div>
    ${cust && cust.projectName ? `<p style="color:#888;font-size:13px;margin-bottom:${isCompleted ? '12px' : '20px'};"><i class="fas fa-home"></i> ${_escHtml(cust.projectName)}</p>` : '<div style="margin-bottom:20px;"></div>'}

    ${isCompleted ? `
    <div style="background:#0d0a1a;border:1px solid #9C27B044;border-radius:8px;padding:12px 14px;margin-bottom:20px;">
      <div style="font-size:12px;color:#9C27B0;font-weight:700;margin-bottom:6px;"><i class="fas fa-archive"></i> Project Closed \u2014 Final Cost Statement</div>
      <div style="display:flex;gap:20px;flex-wrap:wrap;font-size:12px;color:#aaa;">
        <span>Actual Cost: <strong style="color:#9C27B0;">\u20b9${totalExp.toLocaleString('en-IN')}</strong></span>
        ${revenue > 0 ? `<span>Approved Revenue: <strong style="color:#4CAF50;">\u20b9${revenue.toLocaleString('en-IN')}</strong></span><span>Final Margin: <strong style="color:${marginColor};">\u20b9${margin.toLocaleString('en-IN')}</strong></span>` : ''}
      </div>
    </div>` : ''}

    <!-- Summary cards -->
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:24px;">
      <div style="background:#0a0a0a;border:1px solid ${isCompleted ? '#9C27B044' : '#1e1e1e'};border-radius:8px;padding:16px;text-align:center;">
        <div style="font-size:22px;font-weight:700;color:${isCompleted ? '#9C27B0' : '#FF9800'};">\u20b9${totalExp.toLocaleString('en-IN')}</div>
        <div style="font-size:12px;color:#666;margin-top:4px;">${isCompleted ? 'Final Project Cost' : 'Total Expenses'}</div>
      </div>
      <div style="background:#0a0a0a;border:1px solid #1e1e1e;border-radius:8px;padding:16px;text-align:center;">
        <div style="font-size:22px;font-weight:700;color:#4CAF50;">${revenue > 0 ? '\u20b9' + revenue.toLocaleString('en-IN') : '\u2014'}</div>
        <div style="font-size:12px;color:#666;margin-top:4px;">Approved Revenue</div>
      </div>
      <div style="background:#0a0a0a;border:1px solid #1e1e1e;border-radius:8px;padding:16px;text-align:center;">
        <div style="font-size:22px;font-weight:700;color:${marginColor};">${revenue > 0 ? '\u20b9' + margin.toLocaleString('en-IN') : '\u2014'}</div>
        <div style="font-size:12px;color:#666;margin-top:4px;">${isCompleted ? 'Final Margin' : 'Net Margin'}</div>
      </div>
    </div>

    <!-- Expense detail table -->
    <div style="overflow-x:auto;max-height:380px;overflow-y:auto;">
      <table class="data-table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Category</th>
            <th>Description</th>
            <th>Vendor</th>
            <th style="text-align:right;">Amount</th>
            <th>Bill</th>
          </tr>
        </thead>
        <tbody>${expRowsHtml}</tbody>
        ${custExpenses.length > 0 ? `
        <tfoot>
          <tr style="background:#0a0a0a;">
            <td colspan="4" style="text-align:right;font-weight:700;color:#888;padding:10px 12px;">Total:</td>
            <td style="text-align:right;font-weight:700;color:#FF9800;padding:10px 12px;">₹${totalExp.toLocaleString('en-IN')}</td>
            <td></td>
          </tr>
        </tfoot>` : ''}
      </table>
    </div>

    <button onclick="closeModal()" class="btn-primary" style="margin-top:20px;width:100%;">Close</button>
  `;

  document.getElementById('modal').style.display = 'block';
}

// ─────────────────────────────────────────────────────────────
// CUSTOMER SEARCH HELPERS  (used by add / edit modal forms)
// ─────────────────────────────────────────────────────────────

// Holds grouped customer data while an add/edit modal is open
let _expCustData = { active: [], completed: [], currentId: null };

/**
 * Builds <option>/<optgroup> HTML for the expense customer select.
 * Active (Approved / InProgress) always shown.
 * Completed shown when the checkbox is ticked.
 * @param {string}  search       - filter text (name, phone, project)
 * @param {boolean} showCompleted - include Completed projects
 * @param {string}  selectedId   - pre-select this customer id
 */
function _expCustOptHtml(search, showCompleted, selectedId) {
  const q   = (search || '').toLowerCase().trim();
  const sel = String(selectedId || '');
  const hit = c =>
    !q ||
    (c.name        || '').toLowerCase().includes(q) ||
    (c.phone       || '').includes(q) ||
    (c.projectName || '').toLowerCase().includes(q);

  const act = _expCustData.active.filter(hit);
  const cls = showCompleted ? _expCustData.completed.filter(hit) : [];

  const opt = c =>
    '<option value="' + c.id + '"' + (String(c.id) === sel ? ' selected' : '') + '>' +
    _escHtml(c.name) +
    (c.projectName ? ' \u2013 ' + _escHtml(c.projectName) : '') +
    (c.phone ? ' (' + c.phone + ')' : '') +
    '</option>';

  let html = '<option value="">-- Select Customer --</option>';
  if (act.length) html += '<optgroup label="\u2705 Active Projects (' + act.length + ')">' + act.map(opt).join('') + '</optgroup>';
  if (cls.length) html += '<optgroup label="\u2713 Completed Projects (' + cls.length + ')">' + cls.map(opt).join('') + '</optgroup>';
  if (!act.length && !cls.length && q)
    html += '<option value="" disabled>No customers match \u201c' + q + '\u201d</option>';
  return html;
}

/** Rebuilds customer <select> options — called on search input and checkbox toggle */
function _expBuildCustOptions() {
  const sel      = document.getElementById('expCustomerId');
  const search   = (document.getElementById('expCustSearch')    || {}).value   || '';
  const showComp = (document.getElementById('expShowCompleted') || {}).checked || false;
  if (!sel) return;
  const prev = sel.value || _expCustData.currentId || '';
  sel.innerHTML = _expCustOptHtml(search, showComp, prev);
  if (prev) sel.value = prev;
}

// ─────────────────────────────────────────────────────────────
// ADD EXPENSE
// ─────────────────────────────────────────────────────────────

function showAddExpense() {
  const user = getCurrentUser();
  if (!user || user.role !== 'admin') { alert('Only admin can add expenses.'); return; }

  const customers   = getFromStorage(STORAGE_KEYS.customers);
  const ACTIVE_EXP  = ['Approved', 'InProgress'];
  // Legacy customers with no projectStatus are treated as active (unknown = billable)
  const active      = customers.filter(c => c.name && (ACTIVE_EXP.includes(c.projectStatus) || !c.projectStatus));
  const completed   = customers.filter(c => c.name && c.projectStatus === 'Completed');

  if (active.length === 0 && completed.length === 0) {
    alert('No active customers found.\n\nExpenses can only be recorded against Approved or InProgress projects.\nGo to Customers page and update the project status first.');
    return;
  }

  _expCustData = { active, completed, currentId: null };

  const completedCheckHtml = completed.length > 0
    ? '<label style="display:flex;align-items:center;gap:6px;font-size:12px;color:#888;margin-top:6px;cursor:pointer;">'
    + '<input type="checkbox" id="expShowCompleted" onchange="_expBuildCustOptions()" style="accent-color:#c19a6b;"> '
    + 'Show completed projects (' + completed.length + ')</label>'
    : '';

  const catOptions = EXPENSE_CATEGORIES
    .map(cat => `<option value="${cat}">${cat}</option>`)
    .join('');

  const today = new Date().toISOString().split('T')[0];

  const modalBody = document.getElementById('modalBody');
  modalBody.innerHTML = `
    <h3 style="color:#c19a6b;margin-bottom:20px;"><i class="fas fa-plus-circle"></i> Add Expense</h3>
    <form onsubmit="saveExpense(event)">
      <input type="hidden" id="expEditId" value="">

      <div class="form-group">
        <label>Date <span style="color:#f44336;">*</span></label>
        <input type="date" id="expDate" value="${today}" required
          style="width:100%;padding:12px;background:#0a0a0a;border:1px solid #333;color:#fff;border-radius:6px;">
      </div>

      <div class="form-group">
        <label>Customer <span style="color:#f44336;">*</span></label>
        <div style="position:relative;margin-bottom:6px;">
          <i class="fas fa-search" style="position:absolute;left:10px;top:50%;transform:translateY(-50%);color:#555;font-size:12px;pointer-events:none;"></i>
          <input id="expCustSearch" placeholder="Search by name, phone or project\u2026"
            style="width:100%;padding:10px 10px 10px 32px;background:#0a0a0a;border:1px solid #333;color:#fff;border-radius:6px;font-size:14px;box-sizing:border-box;"
            oninput="_expBuildCustOptions()">
        </div>
        <select id="expCustomerId" required
          style="width:100%;padding:12px;background:#0a0a0a;border:1px solid #333;color:#fff;border-radius:6px;">
          ${_expCustOptHtml('', false)}
        </select>
        ${completedCheckHtml}
      </div>

      <div class="form-group">
        <label>Category <span style="color:#f44336;">*</span></label>
        <select id="expCategory" required
          style="width:100%;padding:12px;background:#0a0a0a;border:1px solid #333;color:#fff;border-radius:6px;">
          <option value="">-- Select Category --</option>
          ${catOptions}
        </select>
      </div>

      <div class="form-group">
        <label>Description <span style="color:#f44336;">*</span></label>
        <input type="text" id="expDescription" placeholder="e.g. Plywood purchase for kitchen cabinets" required
          style="width:100%;padding:12px;background:#0a0a0a;border:1px solid #333;color:#fff;border-radius:6px;">
      </div>

      <div class="form-group">
        <label>Amount (₹) <span style="color:#f44336;">*</span></label>
        <input type="number" id="expAmount" min="1" step="0.01" placeholder="e.g. 15000" required
          style="width:100%;padding:12px;background:#0a0a0a;border:1px solid #333;color:#fff;border-radius:6px;">
      </div>

      <div class="form-group">
        <label>Vendor / Supplier</label>
        <input type="text" id="expVendor" placeholder="e.g. XYZ Timber Store"
          style="width:100%;padding:12px;background:#0a0a0a;border:1px solid #333;color:#fff;border-radius:6px;">
      </div>

      <div class="form-group">
        <label>Bill URL <small style="color:#666;">(Google Drive / image link)</small></label>
        <input type="url" id="expBillUrl" placeholder="https://drive.google.com/…"
          style="width:100%;padding:12px;background:#0a0a0a;border:1px solid #333;color:#fff;border-radius:6px;">
      </div>

      <div class="form-group">
        <label>Bill Reference / Note <small style="color:#666;">(if no URL)</small></label>
        <input type="text" id="expBillRef" placeholder="e.g. Invoice #123"
          style="width:100%;padding:12px;background:#0a0a0a;border:1px solid #333;color:#fff;border-radius:6px;">
      </div>

      <div class="form-group">
        <label>Notes</label>
        <textarea id="expNotes" rows="2" placeholder="Any additional notes…"
          style="width:100%;padding:12px;background:#0a0a0a;border:1px solid #333;color:#fff;border-radius:6px;resize:vertical;font-family:inherit;font-size:14px;"></textarea>
      </div>

      <button type="submit" class="btn-primary" style="width:100%;">
        <i class="fas fa-save"></i> Save Expense
      </button>
    </form>
  `;
  document.getElementById('modal').style.display = 'block';
}

// ─────────────────────────────────────────────────────────────
// SAVE EXPENSE (create / update)
// ─────────────────────────────────────────────────────────────

function saveExpense(event) {
  event.preventDefault();
  const user = getCurrentUser();
  if (!user || user.role !== 'admin') { alert('Only admin can save expenses.'); return; }

  const editId     = document.getElementById('expEditId').value;
  const customerId = document.getElementById('expCustomerId').value;
  const amount     = parseFloat(document.getElementById('expAmount').value);

  if (!customerId)       { alert('Please select a customer.');          return; }
  if (!amount || amount <= 0) { alert('Please enter a valid amount.');  return; }

  const expData = {
    customerId:  parseInt(customerId, 10) || customerId,
    date:        document.getElementById('expDate').value,
    category:    document.getElementById('expCategory').value,
    description: document.getElementById('expDescription').value.trim(),
    amount:      amount,
    vendor:      (document.getElementById('expVendor').value || '').trim(),
    billUrl:     (document.getElementById('expBillUrl').value || '').trim(),
    billRef:     (document.getElementById('expBillRef').value || '').trim(),
    notes:       (document.getElementById('expNotes').value || '').trim(),
    updatedAt:   new Date().toISOString()
  };

  const expenses = getFromStorage(STORAGE_KEYS.expenses);

  if (editId) {
    const idx = expenses.findIndex(e => String(e.id) === String(editId));
    if (idx === -1) { alert('Expense not found!'); return; }
    expenses[idx] = { ...expenses[idx], ...expData };
    saveToStorage(STORAGE_KEYS.expenses, expenses);
    closeModal();
    loadExpenses();
    alert('Expense updated successfully!');
  } else {
    const newExpense = { id: Date.now(), createdAt: new Date().toISOString(), ...expData };
    expenses.push(newExpense);
    saveToStorage(STORAGE_KEYS.expenses, expenses);
    closeModal();
    loadExpenses();
    alert('Expense added successfully!');
  }
}

// ─────────────────────────────────────────────────────────────
// EDIT EXPENSE
// ─────────────────────────────────────────────────────────────

function editExpense(expId) {
  const user = getCurrentUser();
  if (!user || user.role !== 'admin') { alert('Only admin can edit expenses.'); return; }

  const expenses  = getFromStorage(STORAGE_KEYS.expenses);
  const customers = getFromStorage(STORAGE_KEYS.customers);
  const exp       = expenses.find(e => String(e.id) === String(expId));
  if (!exp) { alert('Expense not found!'); return; }

  const ACTIVE_EXP    = ['Approved', 'InProgress'];
  // Legacy customers with no projectStatus are treated as active (unknown = billable)
  const active         = customers.filter(c => c.name && (ACTIVE_EXP.includes(c.projectStatus) || !c.projectStatus));
  const completed      = customers.filter(c => c.name && c.projectStatus === 'Completed');
  const editCust       = customers.find(c => String(c.id) === String(exp.customerId));
  // If the expense belongs to a completed project, auto-show the completed group
  const initShowComp   = editCust ? editCust.projectStatus === 'Completed' : false;
  _expCustData = { active, completed, currentId: String(exp.customerId) };

  const completedCheckHtml = completed.length > 0
    ? '<label style="display:flex;align-items:center;gap:6px;font-size:12px;color:#888;margin-top:6px;cursor:pointer;">'
    + '<input type="checkbox" id="expShowCompleted"' + (initShowComp ? ' checked' : '') + ' onchange="_expBuildCustOptions()" style="accent-color:#c19a6b;"> '
    + 'Show completed projects (' + completed.length + ')</label>'
    : '';

  const catOptions = EXPENSE_CATEGORIES
    .map(cat => `<option value="${cat}" ${cat === exp.category ? 'selected' : ''}>${cat}</option>`)
    .join('');

  const modalBody = document.getElementById('modalBody');
  modalBody.innerHTML = `
    <h3 style="color:#c19a6b;margin-bottom:20px;"><i class="fas fa-edit"></i> Edit Expense</h3>
    <form onsubmit="saveExpense(event)">
      <input type="hidden" id="expEditId" value="${exp.id}">

      <div class="form-group">
        <label>Date <span style="color:#f44336;">*</span></label>
        <input type="date" id="expDate" value="${exp.date || ''}" required
          style="width:100%;padding:12px;background:#0a0a0a;border:1px solid #333;color:#fff;border-radius:6px;">
      </div>

      <div class="form-group">
        <label>Customer <span style="color:#f44336;">*</span></label>
        <div style="position:relative;margin-bottom:6px;">
          <i class="fas fa-search" style="position:absolute;left:10px;top:50%;transform:translateY(-50%);color:#555;font-size:12px;pointer-events:none;"></i>
          <input id="expCustSearch" placeholder="Search by name, phone or project\u2026"
            style="width:100%;padding:10px 10px 10px 32px;background:#0a0a0a;border:1px solid #333;color:#fff;border-radius:6px;font-size:14px;box-sizing:border-box;"
            oninput="_expBuildCustOptions()">
        </div>
        <select id="expCustomerId" required
          style="width:100%;padding:12px;background:#0a0a0a;border:1px solid #333;color:#fff;border-radius:6px;">
          ${_expCustOptHtml('', initShowComp, String(exp.customerId))}
        </select>
        ${completedCheckHtml}
      </div>

      <div class="form-group">
        <label>Category <span style="color:#f44336;">*</span></label>
        <select id="expCategory" required
          style="width:100%;padding:12px;background:#0a0a0a;border:1px solid #333;color:#fff;border-radius:6px;">
          <option value="">-- Select Category --</option>
          ${catOptions}
        </select>
      </div>

      <div class="form-group">
        <label>Description <span style="color:#f44336;">*</span></label>
        <input type="text" id="expDescription" value="${_escHtml(exp.description || '')}" required
          style="width:100%;padding:12px;background:#0a0a0a;border:1px solid #333;color:#fff;border-radius:6px;">
      </div>

      <div class="form-group">
        <label>Amount (₹) <span style="color:#f44336;">*</span></label>
        <input type="number" id="expAmount" min="1" step="0.01" value="${exp.amount || ''}" required
          style="width:100%;padding:12px;background:#0a0a0a;border:1px solid #333;color:#fff;border-radius:6px;">
      </div>

      <div class="form-group">
        <label>Vendor / Supplier</label>
        <input type="text" id="expVendor" value="${_escHtml(exp.vendor || '')}"
          style="width:100%;padding:12px;background:#0a0a0a;border:1px solid #333;color:#fff;border-radius:6px;">
      </div>

      <div class="form-group">
        <label>Bill URL</label>
        <input type="url" id="expBillUrl" value="${_escHtml(exp.billUrl || '')}"
          style="width:100%;padding:12px;background:#0a0a0a;border:1px solid #333;color:#fff;border-radius:6px;">
      </div>

      <div class="form-group">
        <label>Bill Reference / Note</label>
        <input type="text" id="expBillRef" value="${_escHtml(exp.billRef || '')}"
          style="width:100%;padding:12px;background:#0a0a0a;border:1px solid #333;color:#fff;border-radius:6px;">
      </div>

      <div class="form-group">
        <label>Notes</label>
        <textarea id="expNotes" rows="2"
          style="width:100%;padding:12px;background:#0a0a0a;border:1px solid #333;color:#fff;border-radius:6px;resize:vertical;font-family:inherit;font-size:14px;">${_escHtml(exp.notes || '')}</textarea>
      </div>

      <button type="submit" class="btn-primary" style="width:100%;">
        <i class="fas fa-save"></i> Update Expense
      </button>
    </form>
  `;
  document.getElementById('modal').style.display = 'block';
}

// ─────────────────────────────────────────────────────────────
// DELETE EXPENSE
// ─────────────────────────────────────────────────────────────

function deleteExpense(expId) {
  const user = getCurrentUser();
  if (!user || user.role !== 'admin') { alert('Only admin can delete expenses.'); return; }

  const expenses = getFromStorage(STORAGE_KEYS.expenses);
  const exp = expenses.find(e => String(e.id) === String(expId));
  if (!exp) { alert('Expense not found!'); return; }

  if (!confirm(`Delete this expense?\n\n${exp.category} — ₹${parseFloat(exp.amount || 0).toLocaleString('en-IN')}\n${exp.description || ''}`)) return;

  const updated = expenses.filter(e => String(e.id) !== String(expId));
  saveToStorage(STORAGE_KEYS.expenses, updated);
  loadExpenses();
  alert('Expense deleted.');
}

// ─────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────

/** Populate the "Filter by Customer" dropdown with grouped options */
function _populateExpenseCustomerDropdown(customers) {
  const sel = document.getElementById('expFilterCustomer');
  if (!sel) return;
  const current      = sel.value;
  const ACTIVE_EXP   = ['Approved', 'InProgress'];
  const named        = customers.filter(c => c.name);
  // Use a lightweight hash to skip rebuild when nothing changed
  const hashKey      = named.map(c => c.id + c.projectStatus).join('|');
  if (sel.dataset.lastHash === hashKey) { if (current) sel.value = current; return; }
  sel.dataset.lastHash = hashKey;

  const active    = named.filter(c =>  ACTIVE_EXP.includes(c.projectStatus));
  const completed = named.filter(c =>  c.projectStatus === 'Completed');
  const others    = named.filter(c => !ACTIVE_EXP.includes(c.projectStatus) && c.projectStatus !== 'Completed');

  const opt = c =>
    '<option value="' + c.id + '"' + (String(c.id) === current ? ' selected' : '') + '>' +
    _escHtml(c.name) + (c.projectName ? ' \u2013 ' + _escHtml(c.projectName) : '') +
    '</option>';

  let html = '<option value="">All Customers</option>';
  if (active.length)    html += '<optgroup label="Active Projects">'    + active.map(opt).join('')    + '</optgroup>';
  if (completed.length) html += '<optgroup label="Completed Projects">' + completed.map(opt).join('') + '</optgroup>';
  if (others.length)    html += '<optgroup label="Others">'             + others.map(opt).join('')    + '</optgroup>';
  sel.innerHTML = html;
}

/** Get customer display name by ID */
function _custName(customerId, allCustomers) {
  if (!customerId) return '';
  const c = allCustomers.find(c => String(c.id) === String(customerId));
  return c ? c.name : '';
}

/** Map category to a colour code */
function _catColor(cat) {
  const map = {
    'Material':      '#FF9800',
    'Labour':        '#2196F3',
    'Transport':     '#9C27B0',
    'Hardware':      '#c19a6b',
    'Electrical':    '#FFD600',
    'Plumbing':      '#00BCD4',
    'Painting':      '#4CAF50',
    'Miscellaneous': '#607D8B'
  };
  return map[cat] || '#888';
}

/** Minimal HTML escaping for user-supplied strings rendered in innerHTML */
function _escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

console.log('✓ expenses.js loaded');
