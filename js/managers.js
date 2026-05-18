// ============================================
// MANAGERS MODULE
// ============================================
// Purpose: Manager account management (admin only)
// Functions: CRUD operations for manager accounts
// Dependencies: storage.js, auth.js
// ============================================

/**
 * Returns an HTML badge showing a manager's estimate permission status.
 * @param {Object} mgr - Manager record
 * @returns {string} HTML string for inline display
 */
function _getPermissionBadge(mgr) {
  var perm = mgr.estimatePermission;
  if (!perm || !perm.expiresAt) {
    return '<span style="background:#555;color:#fff;padding:2px 8px;border-radius:12px;font-size:11px;">No Access</span>';
  }
  var daysLeft = Math.ceil((new Date(perm.expiresAt).getTime() - Date.now()) / 86400000);
  if (daysLeft <= 0) {
    return '<span style="background:#f44336;color:#fff;padding:2px 8px;border-radius:12px;font-size:11px;">Expired</span>';
  }
  var color = daysLeft <= 5 ? '#FF9800' : '#4CAF50';
  return '<span style="background:' + color + ';color:#fff;padding:2px 8px;border-radius:12px;font-size:11px;">' + daysLeft + 'd left</span>';
}

/**
 * Load and display all managers in the table
 * Shows manager details with customer count
 * Admin-only access
 * 
 * CALLS: getCurrentUser(), getFromStorage(managers), getFromStorage(customers)
 * CALLED BY: navigation.js loadPageData(), after CRUD operations (save/delete)
 * FLOW: Check admin access → Load managers → Count assigned customers → Render table with actions
 */
function loadManagers() {
  const user = getCurrentUser();
  if (user.role !== 'admin') {
    alert('Access denied. Only admin can view managers.');
    return;
  }
  
  const managers = getFromStorage(STORAGE_KEYS.managers);
  const customers = getFromStorage(STORAGE_KEYS.customers);
  const tbody = document.getElementById('managersTableBody');
  
  if (managers.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="no-data">No managers found</td></tr>';
    return;
  }
  
  // Render manager table with customer count and permission status for each manager
  tbody.innerHTML = managers.map((mgr, idx) => {
    const customerCount = customers.filter(c => c.managerId == mgr.id).length;
    
    return `
    <tr>
      <td>${mgr.id || idx + 1}</td>
      <td>${mgr.name}</td>
      <td>${mgr.username}</td>
      <td>${mgr.email}</td>
      <td>${mgr.phone}</td>
      <td><span style="color:#4CAF50; font-weight:600;">${customerCount}</span></td>
      <td>${_getPermissionBadge(mgr)}</td>
      <td style="white-space:nowrap;">
        <button class="action-btn" onclick="viewManager(${idx})" title="View">
          <i class="fas fa-eye"></i>
        </button>
        <button class="action-btn" onclick="editManager(${idx})" style="margin-left:5px;" title="Edit">
          <i class="fas fa-edit"></i>
        </button>
        <button class="action-btn" onclick="deleteManager(${idx})" style="margin-left:5px;" title="Delete">
          <i class="fas fa-trash"></i>
        </button>
        <button class="action-btn" onclick="grantEstimatePermission(${idx})" style="margin-left:5px;background:#4CAF50;" title="Grant / Renew 30-day estimate access">
          <i class="fas fa-key"></i>
        </button>
        <button class="action-btn" onclick="revokeEstimatePermission(${idx})" style="margin-left:5px;background:#f44336;" title="Revoke estimate access">
          <i class="fas fa-ban"></i>
        </button>
      </td>
    </tr>
  `}).join('');
}

/**
 * Show add manager form modal
 * Creates form for adding new manager with username/password
 * Admin-only function
 */
function showAddManager() {
  const user = getCurrentUser();
  if (user.role !== 'admin') {
    alert('Only admin can add managers.');
    return;
  }
  
  const modalBody = document.getElementById('modalBody');
  modalBody.innerHTML = `
    <h3 style="color:#c19a6b; margin-bottom:20px;">Add New Manager</h3>
    <form onsubmit="saveManager(event)">
      <input type="hidden" id="mgrEditId" value="">
      <div class="form-group">
        <label>Manager Name</label>
        <input type="text" id="mgrName" required>
      </div>
      <div class="form-group">
        <label>Username (Login ID)</label>
        <input type="text" id="mgrUsername" placeholder="Enter unique username" required>
      </div>
      <div class="form-group">
        <label>Password (Login Password)</label>
        <input type="password" id="mgrPassword" placeholder="Enter login password" required>
      </div>
      <div class="form-group">
        <label>Email</label>
        <input type="email" id="mgrEmail" required>
      </div>
      <div class="form-group">
        <label>Phone (10 digits)</label>
        <input type="tel" id="mgrPhone" pattern="[0-9]{10}" maxlength="10" placeholder="1234567890" title="Please enter exactly 10 digits" required>
      </div>
      <button type="submit" class="btn-primary">Save Manager</button>
    </form>
  `;
  
  document.getElementById('modal').style.display = 'block';
}

/**
 * Save manager (create new or update existing)
 * Validates username and email uniqueness
 * Handles both add and edit modes
 * @param {Event} event - Form submit event
 */
function saveManager(event) {
  event.preventDefault();
  
  const editId = document.getElementById('mgrEditId').value;
  const username = document.getElementById('mgrUsername').value;
  const email = document.getElementById('mgrEmail').value;
  const managers = getFromStorage(STORAGE_KEYS.managers);
  
  if (editId) {
    // Edit mode - update existing manager
    const index = managers.findIndex(m => m.id == editId);
    if (index === -1) {
      alert('Manager not found!');
      return;
    }
    
    // Check if username or email already exists (excluding current manager)
    if (managers.some((m, idx) => m.username === username && idx !== index)) {
      alert('A manager with this username already exists!');
      return;
    }
    
    if (managers.some((m, idx) => m.email === email && idx !== index)) {
      alert('A manager with this email already exists!');
      return;
    }
    
    // Update manager data
    managers[index] = {
      ...managers[index],
      name: document.getElementById('mgrName').value,
      username: username,
      password: document.getElementById('mgrPassword').value,
      email: email,
      phone: document.getElementById('mgrPhone').value
    };
    
    saveToStorage(STORAGE_KEYS.managers, managers);
    closeModal();
    loadManagers();
    loadDashboardData();
    
    alert('Manager updated successfully!');
  } else {
    // Add mode - create new manager
    // Check if username or email already exists
    if (managers.some(m => m.username === username)) {
      alert('A manager with this username already exists!');
      return;
    }
    
    if (managers.some(m => m.email === email)) {
      alert('A manager with this email already exists!');
      return;
    }
    
    // Create new manager object
    const manager = {
      id: Date.now(),
      name: document.getElementById('mgrName').value,
      username: username,
      password: document.getElementById('mgrPassword').value,
      email: email,
      phone: document.getElementById('mgrPhone').value
    };
    
    managers.push(manager);
    saveToStorage(STORAGE_KEYS.managers, managers);
    
    closeModal();
    loadManagers();
    loadDashboardData();
    
    alert(`Manager added successfully!\n\nLogin Credentials:\nUsername: ${manager.username}\nPassword: ${manager.password}`);
  }
}

/**
 * View manager details in modal
 * Shows all manager information including credentials
 * @param {number} index - Manager index in array
 */
function viewManager(index) {
  const managers = getFromStorage(STORAGE_KEYS.managers);
  const manager = managers[index];
  
  const perm = manager.estimatePermission;
  let permHtml;
  if (perm && perm.expiresAt) {
    const daysLeft = Math.ceil((new Date(perm.expiresAt).getTime() - Date.now()) / 86400000);
    const statusLabel = daysLeft > 0
      ? `<span style="color:#4CAF50;">Active (${daysLeft} day${daysLeft !== 1 ? 's' : ''} left)</span>`
      : `<span style="color:#f44336;">Expired</span>`;
    permHtml = `${statusLabel}<br>
      <small style="color:#888;">Granted: ${new Date(perm.grantedAt).toLocaleDateString()} &nbsp;|
      Expires: ${new Date(perm.expiresAt).toLocaleDateString()} &nbsp;|
      By: ${perm.grantedBy || 'admin'}</small>`;
  } else {
    permHtml = `<span style="color:#f44336;">Not Granted</span>`;
  }

  const modalBody = document.getElementById('modalBody');
  modalBody.innerHTML = `
    <h3 style="color:#c19a6b; margin-bottom:20px;">Manager Details</h3>
    <div style="line-height:2;">
      <p><strong>Manager ID:</strong> ${manager.id}</p>
      <p><strong>Name:</strong> ${manager.name}</p>
      <p><strong>Username (Login):</strong> ${manager.username}</p>
      <p><strong>Password:</strong> ${manager.password || 'Not Set'}</p>
      <p><strong>Email:</strong> ${manager.email}</p>
      <p><strong>Phone:</strong> ${manager.phone}</p>
      <p><strong>Estimate Permission:</strong> ${permHtml}</p>
    </div>
  `;
  
  document.getElementById('modal').style.display = 'block';
}

/**
 * Show edit manager form
 * Pre-fills form with existing manager data
 * Admin-only function
 * @param {number} index - Manager index in array
 */
function editManager(index) {
  const user = getCurrentUser();
  if (user.role !== 'admin') {
    alert('Only admin can edit managers.');
    return;
  }
  
  const managers = getFromStorage(STORAGE_KEYS.managers);
  const manager = managers[index];
  
  const modalBody = document.getElementById('modalBody');
  modalBody.innerHTML = `
    <h3 style="color:#c19a6b; margin-bottom:20px;">Edit Manager</h3>
    <form onsubmit="saveManager(event)">
      <input type="hidden" id="mgrEditId" value="${manager.id}">
      <div class="form-group">
        <label>Manager Name</label>
        <input type="text" id="mgrName" value="${manager.name}" required>
      </div>
      <div class="form-group">
        <label>Username (Login ID)</label>
        <input type="text" id="mgrUsername" value="${manager.username}" placeholder="Enter unique username" required>
      </div>
      <div class="form-group">
        <label>Password (Login Password)</label>
        <input type="password" id="mgrPassword" value="${manager.password || ''}" placeholder="Enter login password" required>
      </div>
      <div class="form-group">
        <label>Email</label>
        <input type="email" id="mgrEmail" value="${manager.email}" required>
      </div>
      <div class="form-group">
        <label>Phone (10 digits)</label>
        <input type="tel" id="mgrPhone" value="${manager.phone}" pattern="[0-9]{10}" maxlength="10" placeholder="1234567890" title="Please enter exactly 10 digits" required>
      </div>
      <button type="submit" class="btn-primary">Update Manager</button>
    </form>
  `;
  
  document.getElementById('modal').style.display = 'block';
}

/**
 * Delete manager from system
 * Requires confirmation and admin privileges
 * @param {number} index - Manager index in array
 */
function deleteManager(index) {
  const user = getCurrentUser();
  if (user.role !== 'admin') {
    alert('Only admin can delete managers.');
    return;
  }
  
  if (confirm('Are you sure you want to delete this manager?')) {
    const managers = getFromStorage(STORAGE_KEYS.managers);
    const managerToDelete = managers[index];

    // Unassign all customers belonging to this manager
    const customers = getFromStorage(STORAGE_KEYS.customers);
    let unassignedCount = 0;
    customers.forEach(c => {
      if (c.managerId == managerToDelete.id) {
        c.managerId = '';
        c.managerName = '';
        unassignedCount++;
      }
    });
    if (unassignedCount > 0) {
      saveToStorage(STORAGE_KEYS.customers, customers);
    }

    // Invalidate any active same-browser session for the deleted manager
    try {
      const activeUserStr = localStorage.getItem(STORAGE_KEYS.currentUser);
      if (activeUserStr) {
        const activeUser = JSON.parse(activeUserStr);
        if (activeUser.role === 'manager' && String(activeUser.managerId) === String(managerToDelete.id)) {
          localStorage.removeItem(STORAGE_KEYS.currentUser);
          localStorage.removeItem(STORAGE_KEYS.isLoggedIn);
          localStorage.removeItem(STORAGE_KEYS.loginDate);
        }
      }
    } catch (e) {}

    managers.splice(index, 1);
    saveToStorage(STORAGE_KEYS.managers, managers);

    loadManagers();
    loadDashboardData();

    const cascadeMsg = unassignedCount > 0 ? `\n${unassignedCount} customer(s) unassigned.` : '';
    alert(`Manager "${managerToDelete.name}" deleted successfully.${cascadeMsg}`);
  }
}

/**
 * Grant 30-day estimate permission to a manager.
 * Admin-only action.
 * @param {number} index - Manager index in array
 */
function grantEstimatePermission(index) {
  const user = getCurrentUser();
  if (user.role !== 'admin') {
    alert('Only admin can grant estimate permission.');
    return;
  }

  const managers = getFromStorage(STORAGE_KEYS.managers);
  const mgr = managers[index];
  const expires = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

  if (!confirm(`Grant 30-day estimate access to ${mgr.name}?\n\nValid until: ${expires.toLocaleDateString()}`)) {
    return;
  }

  managers[index].estimatePermission = {
    grantedAt: new Date().toISOString(),
    expiresAt: expires.toISOString(),
    grantedBy: user.name || user.username
  };

  saveToStorage(STORAGE_KEYS.managers, managers);
  loadManagers();
  alert(`\u2705 Estimate permission granted to ${mgr.name}\nValid until: ${expires.toLocaleDateString()}`);
}

/**
 * Revoke estimate permission from a manager.
 * Admin-only action.
 * @param {number} index - Manager index in array
 */
function revokeEstimatePermission(index) {
  const user = getCurrentUser();
  if (user.role !== 'admin') {
    alert('Only admin can revoke estimate permission.');
    return;
  }

  const managers = getFromStorage(STORAGE_KEYS.managers);
  const mgr = managers[index];

  if (!confirm(`Revoke estimate access for ${mgr.name}?\n\nThe manager will no longer be able to create or view estimates.`)) {
    return;
  }

  managers[index].estimatePermission = null;
  saveToStorage(STORAGE_KEYS.managers, managers);
  loadManagers();
  alert(`Estimate permission revoked for ${mgr.name}.`);
}

console.log('\u2713 managers.js loaded');
