// ============================================
// AUTHENTICATION MODULE
// ============================================
// Purpose: Multi-role authentication system with customer database integration
//
// Features:
// - Admin/Manager login (username-based from USERS array)
// - Customer login (email-based from customer database)
// - Session management and restoration
// - Role-based sidebar configuration
// - Quick login with credential display
// - Complete logout with state cleanup
//
// Dependencies: config.js (USERS, STORAGE_KEYS), storage.js, navigation.js
// ============================================

/**
 * Handles the login type dropdown selection
 * Displays credentials for admin/manager roles and shows quick login button
 */
function handleLoginTypeChange() {
  const loginType = document.getElementById('loginType').value;
  const credentialsDisplay = document.getElementById('credentialsDisplay');
  const quickLoginBtn = document.getElementById('quickLoginBtn');
  const displayUsername = document.getElementById('displayUsername');
  const displayPassword = document.getElementById('displayPassword');
  
  if (loginType) {
    // Find the user
    const user = USERS.find(u => u.role === loginType);
    
    if (user) {
      displayUsername.textContent = user.username;
      displayPassword.textContent = user.password;
      credentialsDisplay.style.display = 'block';
      quickLoginBtn.style.display = 'block';
    }
  } else {
    credentialsDisplay.style.display = 'none';
    quickLoginBtn.style.display = 'none';
  }
}

/**
 * Quick login using pre-selected role from dropdown
 * Automatically logs in with credentials for selected admin/manager role
 * Used for quick testing and development
 */
function quickLoginFromDropdown() {
  const loginType = document.getElementById('loginType').value;
  
  if (!loginType) {
    console.log('No login type selected');
    return;
  }
  
  // Find the user by role
  const user = USERS.find(u => u.role === loginType);
  
  if (!user) {
    console.log('User not found for role:', loginType);
    return;
  }
  
  // Save to localStorage
  localStorage.setItem(STORAGE_KEYS.isLoggedIn, 'true');
  localStorage.setItem(STORAGE_KEYS.currentUser, JSON.stringify(user));
  
  // Show dashboard
  showDashboard(user);
}

/**
 * Main login handler for all user types (admin, manager, customer)
 * Supports three authentication modes:
 * - Admin: Username/password from USERS array
 * - Manager: Username/password from managers database (with fallback to USERS)
 * - Customer: Email/password from customers database
 * 
 * CALLS: getCurrentUser(), getFromStorage(managers/customers), showDashboard()
 * CALLED BY: admin.html form onsubmit="handleLogin(event)"
 * FLOW: Gets credentials → Checks role → Validates against database → Saves session → Shows dashboard
 * 
 * @param {Event} event - Form submit event
 */
function handleLogin(event) {
  event.preventDefault();
  
  // Get values and trim whitespace - handle both old and new input IDs
  const usernameInput = document.getElementById('inputUsername') || document.getElementById('username');
  const passwordInput = document.getElementById('inputPassword') || document.getElementById('password');
  const username = usernameInput ? usernameInput.value.trim() : '';
  const password = passwordInput ? passwordInput.value.trim() : '';
  const errorMsg = document.getElementById('loginError');
  
  // Get selected role from hidden element
  const selectedRoleElement = document.getElementById('selectedRole');
  const selectedRole = selectedRoleElement ? selectedRoleElement.textContent.trim() : '';
  
  console.log('=== LOGIN DEBUG START ===');
  console.log('Input elements found:', {
    usernameInput: !!usernameInput,
    passwordInput: !!passwordInput,
    selectedRoleElement: !!selectedRoleElement
  });
  console.log('Login credentials:', {
    username: username,
    password: password,
    role: selectedRole
  });
  
  let user = null;
  
  // Check if logging in as manager with individual credentials
  if (selectedRole === 'Manager Portal') {
    const managers = getFromStorage(STORAGE_KEYS.managers);
    console.log('Manager database:', managers.length + ' total managers');
    console.log('All manager usernames:', managers.map(m => m.username));
    
    const manager = managers.find(m => {
      console.log('Comparing:', {stored: m.username, entered: username, match: m.username === username, pwdMatch: m.password === password});
      return m.username === username && m.password === password;
    });
    
    if (manager) {
      user = {
        username: manager.username,
        password: manager.password,
        role: 'manager',
        name: manager.name,
        email: manager.email,
        managerId: manager.id
      };
      console.log('✓ Manager login successful:', user);
    } else {
      console.log('✗ Manager not found or wrong credentials');
      // Fallback: check default USERS array for backward compatibility
      user = USERS.find(u => u.role === 'manager' && u.username === username && u.password === password);
      if (user) {
        console.log('✓ Default manager login successful');
      }
    }
  } else if (selectedRole === 'Customer Portal') {
    const customers = getFromStorage(STORAGE_KEYS.customers);
    console.log('Customer database:', customers.length + ' total customers');
    console.log('All customer emails:', customers.map(c => c.email));
    
    const customer = customers.find(c => {
      console.log('Comparing:', {stored: c.email, entered: username, match: c.email === username, pwdMatch: c.password === password});
      return c.email === username && c.password === password;
    });
    
    if (customer) {
      user = {
        username: customer.email,
        password: customer.password,
        role: 'customer',
        name: customer.name,
        email: customer.email,
        customerId: customer.id
      };
      console.log('✓ Customer login successful:', user);
    } else {
      console.log('✗ Customer not found or wrong credentials');
    }
  } else {
    // Check admin and manager users
    user = USERS.find(u => u.username === username && u.password === password);
    console.log('Staff login result:', user ? '✓ Success' : '✗ Failed');
  }
  console.log('=== LOGIN DEBUG END ===');
  console.log('User found?', !!user);
  
  if (user) {
    console.log('→ Setting localStorage...');
    localStorage.setItem(STORAGE_KEYS.isLoggedIn, 'true');
    localStorage.setItem(STORAGE_KEYS.currentUser, JSON.stringify(user));
    // Save login date for daily expiry (admin only)
    if (user.role === 'admin') {
      localStorage.setItem(STORAGE_KEYS.loginDate, new Date().toDateString());
    }
    console.log('→ Calling showDashboard...');
    showDashboard(user);
    console.log('→ showDashboard completed');
  } else {
    console.log('✗ Login failed - showing error');
    errorMsg.textContent = 'Invalid email/username or password.';
    errorMsg.style.color = '#ff4444';
    errorMsg.style.padding = '10px';
    errorMsg.style.background = 'rgba(255,68,68,0.1)';
    errorMsg.style.borderRadius = '6px';
    errorMsg.style.marginTop = '15px';
    errorMsg.style.display = 'block';
    setTimeout(() => {
      errorMsg.textContent = '';
      errorMsg.style.background = '';
      errorMsg.style.padding = '';
      errorMsg.style.display = 'none';
    }, 5000);
  }
}

/**
 * Handles complete logout process with comprehensive cleanup
 * Clears session data, resets all UI elements, and returns to role selection screen
 * Includes confirmation dialog to prevent accidental logouts
 */
function handleLogout() {
  console.log('=== LOGOUT CLICKED ===');
  
  try {
    if (confirm('Are you sure you want to logout?')) {
      console.log('User confirmed logout');
      
      // Clear localStorage
      localStorage.removeItem(STORAGE_KEYS.isLoggedIn);
      localStorage.removeItem(STORAGE_KEYS.currentUser);
      console.log('LocalStorage cleared');
      
      // Get elements
      const adminDashboard = document.getElementById('adminDashboard');
      const loginScreen = document.getElementById('loginScreen');
      const roleSelection = document.getElementById('roleSelection');
      const loginFormContainer = document.getElementById('loginFormContainer');
      const loginHeaderTitle = document.getElementById('loginHeaderTitle');
      
      console.log('Elements found:', {
        adminDashboard: !!adminDashboard,
        loginScreen: !!loginScreen,
        roleSelection: !!roleSelection,
        loginFormContainer: !!loginFormContainer,
        loginHeaderTitle: !!loginHeaderTitle
      });
      
      // Hide dashboard, show login screen
      if (adminDashboard) {
        adminDashboard.style.display = 'none';
        console.log('Dashboard hidden');
      }
      
      if (loginScreen) {
        loginScreen.style.display = 'flex';
        console.log('Login screen shown');
      }
      
      // Show role selection (hide login form)
      if (loginFormContainer) {
        loginFormContainer.style.display = 'none';
        console.log('Login form container hidden');
      }
      
      if (roleSelection) {
        roleSelection.style.display = 'block';
        console.log('Role selection shown');
      }
      
      // Reset header to generic "Welcome"
      if (loginHeaderTitle) {
        loginHeaderTitle.textContent = 'Welcome';
        console.log('Header reset to Welcome');
      }
      
      // Clear any form inputs
      const inputUsername = document.getElementById('inputUsername');
      const inputPassword = document.getElementById('inputPassword');
      if (inputUsername) inputUsername.value = '';
      if (inputPassword) inputPassword.value = '';
      console.log('Form inputs cleared');
      
      // Clear any error messages
      const loginError = document.getElementById('loginError');
      if (loginError) {
        loginError.style.display = 'none';
        loginError.textContent = '';
      }
      
      // Clear dashboard content to prevent showing previous user's data
      const managerInfoSection = document.getElementById('managerInfoSection');
      if (managerInfoSection) {
        managerInfoSection.innerHTML = '';
        managerInfoSection.style.display = 'none';
      }
      
      // Reset stats cards
      const totalEstEl = document.getElementById('totalEstimates');
      const totalCustEl = document.getElementById('totalCustomers');
      const activeProjEl = document.getElementById('activeProjects');
      const totalRevEl = document.getElementById('totalRevenue');
      if (totalEstEl) totalEstEl.textContent = '0';
      if (totalCustEl) totalCustEl.textContent = '0';
      if (activeProjEl) activeProjEl.textContent = '0';
      if (totalRevEl) totalRevEl.textContent = '₹0';
      
      // Clear activity list
      const activityList = document.getElementById('activityList');
      if (activityList) {
        activityList.innerHTML = '<div class="activity-item"><i class="fas fa-info-circle"></i><p>No recent activity</p></div>';
      }
      
      // Clear tables
      const estimatesTableBody = document.getElementById('estimatesTableBody');
      if (estimatesTableBody) {
        estimatesTableBody.innerHTML = '<tr><td colspan="6" class="no-data">No estimates found</td></tr>';
      }
      
      const customersTableBody = document.getElementById('customersTableBody');
      if (customersTableBody) {
        customersTableBody.innerHTML = '<tr><td colspan="8" class="no-data">No customers found</td></tr>';
      }
      
      // Reset to dashboard page for next login
      const allPages = document.querySelectorAll('.page');
      allPages.forEach(page => page.classList.remove('active'));
      const dashboardPage = document.getElementById('dashboardPage');
      if (dashboardPage) dashboardPage.classList.add('active');
      
      // Reset visibility of stats grid and elements
      const statsGrid = document.getElementById('statsGrid');
      if (statsGrid) statsGrid.style.display = 'grid';
      
      const contentSection = document.querySelector('.content-section');
      if (contentSection) contentSection.style.display = 'block';
      
      const btnNewEstimate = document.getElementById('btnNewEstimate');
      if (btnNewEstimate) btnNewEstimate.style.display = 'inline-block';
      
      const estimatesPageTitle = document.getElementById('estimatesPageTitle');
      if (estimatesPageTitle) estimatesPageTitle.style.display = 'none';
      
      // Reset all nav items
      const navItems = document.querySelectorAll('.nav-item');
      navItems.forEach(item => {
        item.classList.remove('active');
        item.style.display = 'flex'; // Show all items for next login
      });
      
      console.log('=== LOGOUT COMPLETE ===');
      // ── Stop idle timer on explicit logout ──
      if (typeof _icStopIdleTimer === 'function') _icStopIdleTimer();
    } else {
      console.log('User cancelled logout');
    }
  } catch (error) {
    console.error('=== LOGOUT ERROR ===', error);
    alert('Error during logout: ' + error.message);
  }
}

/**
 * Displays the dashboard after successful login
 * Hides login screen, shows admin dashboard, updates sidebar header and user display
 * Configures navigation based on user role and loads dashboard data
 * 
 * CALLS: configureSidebarForRole(), loadDashboardData()
 * CALLED BY: handleLogin() after successful authentication, init.js on session restore
 * FLOW: Hides login → Shows dashboard → Updates header → Configures sidebar → Loads dashboard data
 * 
 * @param {Object} user - User object containing username, role, name, email
 */
function showDashboard(user) {
  console.log('=== SHOWDASHBOARD CALLED ===');
  console.log('User param:', user);
  try {
    console.log('Showing dashboard for user:', user.name, 'Role:', user.role);
    
    const loginScreen = document.getElementById('loginScreen');
    const adminDashboard = document.getElementById('adminDashboard');
    
    console.log('Elements:', {
      loginScreen: !!loginScreen,
      adminDashboard: !!adminDashboard
    });
    
    if (loginScreen) loginScreen.style.display = 'none';
    if (adminDashboard) adminDashboard.style.display = 'flex';
    
    console.log('Screens toggled');
    
    // Update sidebar header based on role
    const sidebarHeader = document.querySelector('.sidebar-header h2');
    
    if (sidebarHeader) {
      if (user.role === 'admin') {
        sidebarHeader.textContent = 'Admin Portal';
      } else if (user.role === 'manager') {
        sidebarHeader.textContent = 'Manager Portal';
      } else if (user.role === 'customer') {
        sidebarHeader.textContent = 'Customer Portal';
      }
    }
    
    // Update user display with role badge
    const roleColor = user.role === 'admin' ? '#4CAF50' : user.role === 'manager' ? '#FF9800' : '#2196F3';
    const adminNameEl = document.querySelector('.admin-name');
    
    if (adminNameEl) {
      adminNameEl.innerHTML = `
        <i class="fas fa-user-circle"></i> ${user.name} 
        <span style="background:${roleColor}; color:#fff; padding:2px 8px; border-radius:4px; font-size:11px; margin-left:5px;">
          ${user.role.toUpperCase()}
        </span>
      `;
    }
    
    // Update page title
    document.title = `${user.role.toUpperCase()} Portal - InteriorCrew`;
    
    // Reset to dashboard page (hide all pages first, then show dashboard)
    const allPages = document.querySelectorAll('.page');
    allPages.forEach(page => page.classList.remove('active'));
    const dashboardPage = document.getElementById('dashboardPage');
    if (dashboardPage) dashboardPage.classList.add('active');
    
    // Update page title header
    const pageTitle = document.getElementById('pageTitle');
    if (pageTitle) pageTitle.textContent = 'Dashboard';
    
    // Configure sidebar based on role
    configureSidebarForRole(user.role);
    
    loadDashboardData();

    // ── 30-day permission / auto-export checks (deferred so UI renders first) ──
    if (user.role === 'manager') {
      setTimeout(function() { _checkManagerAutoExport(user); }, 1500);
    } else if (user.role === 'admin') {
      setTimeout(function() {
        if (typeof checkAdminAutoExportDue === 'function') checkAdminAutoExportDue();
      }, 2000);
    }

    // ── Start idle session timeout (30 min of inactivity → auto logout) ──
    if (typeof _icStartIdleTimer === 'function') _icStartIdleTimer();
    
  } catch (error) {
    console.error('showDashboard error:', error);
  }
}

/**
 * Configures sidebar navigation visibility based on user role
 * - Admin: All navigation items visible
 * - Manager: Dashboard, Estimates, Customers, Projects
 * - Customer: Dashboard, Estimates (own estimates only, no create button)
 * 
 * @param {string} role - User role ('admin', 'manager', or 'customer')
 */
function configureSidebarForRole(role) {
  console.log('Configuring sidebar for role:', role);
  const navItems = document.querySelectorAll('.nav-item');
  
  // Show/hide admin-only sections in settings
  const adminCredsSection = document.getElementById('adminCredsSection');
  if (adminCredsSection) adminCredsSection.style.display = role === 'admin' ? 'block' : 'none';

  // Admin-only settings sections (full backup, pricing config, etc.)
  const adminOnlySections = document.querySelectorAll('.settings-admin-only');
  adminOnlySections.forEach(function(el) {
    el.style.display = role === 'admin' ? '' : 'none';
  });

  // Manager export banner — visible only to managers
  const mgrExportBanner = document.getElementById('managerExportBanner');
  if (mgrExportBanner) mgrExportBanner.style.display = role === 'manager' ? 'block' : 'none';

  if (role === 'admin') {
    // Admin has access to everything
    navItems.forEach(item => {
      item.style.display = 'flex';
      console.log('Showing item:', item.getAttribute('data-page'));
    });
  } else if (role === 'manager') {
    // Manager can see: Dashboard, Estimates, Customers (assigned), Projects, Settings (export only)
    navItems.forEach(item => {
      const page = item.getAttribute('data-page');
      if (page === 'dashboard' || page === 'estimates' || page === 'customers' || page === 'projects' || page === 'settings') {
        item.style.display = 'flex';
        console.log('Showing manager item:', page);
      } else {
        item.style.display = 'none';
        console.log('Hiding manager item:', page);
      }
    });
  } else if (role === 'customer') {
    // Customer can see: Dashboard, Estimates (their own)
    navItems.forEach(item => {
      const page = item.getAttribute('data-page');
      if (page === 'dashboard' || page === 'estimates') {
        item.style.display = 'flex';
        console.log('Showing customer item:', page);
      } else {
        item.style.display = 'none';
        console.log('Hiding customer item:', page);
      }
    });
    
    // Hide New Estimate button for customers
    const btnNewEstimate = document.getElementById('btnNewEstimate');
    if (btnNewEstimate) btnNewEstimate.style.display = 'none';
    
    // Show customer-specific heading for estimates
    const estimatesPageTitle = document.getElementById('estimatesPageTitle');
    if (estimatesPageTitle) estimatesPageTitle.style.display = 'block';
  } else {
    // For admin and manager, show New Estimate button and hide customer-specific heading
    const btnNewEstimate = document.getElementById('btnNewEstimate');
    if (btnNewEstimate) btnNewEstimate.style.display = 'inline-block';
    
    const estimatesPageTitle = document.getElementById('estimatesPageTitle');
    if (estimatesPageTitle) estimatesPageTitle.style.display = 'none';
  }
  
  // Remove active class from all nav items first
  navItems.forEach(item => item.classList.remove('active'));
  
  // Make dashboard nav item active
  const dashboardNavItem = Array.from(navItems).find(item => item.getAttribute('data-page') === 'dashboard');
  if (dashboardNavItem && dashboardNavItem.style.display !== 'none') {
    dashboardNavItem.classList.add('active');
  }
}

/**
 * Retrieves the currently logged-in user from localStorage
 * @returns {Object|null} User object with username, role, name, email, or null if not logged in
 */
function getCurrentUser() {
  const userStr = localStorage.getItem(STORAGE_KEYS.currentUser);
  return userStr ? JSON.parse(userStr) : null;
}

/**
 * Checks whether the currently logged-in manager has a valid (non-expired) estimate permission.
 * Returns true for admin/customer (permission model only applies to managers).
 * @returns {boolean}
 */
function checkManagerEstimatePermission() {
  const user = getCurrentUser();
  if (!user || user.role !== 'manager') return true;

  const managers = getFromStorage(STORAGE_KEYS.managers);
  const mgr = managers.find(m => String(m.id) === String(user.managerId));
  if (!mgr) return false;

  const perm = mgr.estimatePermission;
  if (!perm || !perm.expiresAt) return false;
  return new Date(perm.expiresAt).getTime() > Date.now();
}

/**
 * On login, if manager's estimate permission is expired (or never set) and
 * 30 days have passed since the last auto-export, automatically download their
 * data JSON so they can share it with admin before access is lost.
 * @param {Object} user - The current manager user session object
 */
function _checkManagerAutoExport(user) {
  const managers = getFromStorage(STORAGE_KEYS.managers);
  const idx = managers.findIndex(m => String(m.id) === String(user.managerId));
  if (idx === -1) return;

  const mgr = managers[idx];
  const perm = mgr.estimatePermission;
  const permExpired = !perm || !perm.expiresAt || (new Date(perm.expiresAt).getTime() <= Date.now());
  if (!permExpired) return; // still valid — no auto-export needed

  const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000;
  const lastExport = mgr.lastAutoExport ? new Date(mgr.lastAutoExport).getTime() : 0;
  if (Date.now() - lastExport < THIRTY_DAYS) return; // already exported in this cycle

  // Stamp the export time before downloading to prevent repeat exports
  managers[idx].lastAutoExport = new Date().toISOString();
  saveToStorage(STORAGE_KEYS.managers, managers);

  setTimeout(function() {
    if (typeof exportDataJSON === 'function') exportDataJSON();
  }, 500);
}

console.log('✓ auth.js loaded');

// ══════════════════════════════════════════════════════════════
// IDLE SESSION TIMEOUT  (30 minutes of inactivity → auto logout)
// ══════════════════════════════════════════════════════════════
const _IC_IDLE_MS = 30 * 60 * 1000; // 30 minutes
let   _icIdleTimer = null;
let   _icWarnTimer = null;
let   _icWarnBanner = null;

function _icResetIdleTimer() {
  clearTimeout(_icIdleTimer);
  clearTimeout(_icWarnTimer);
  if (_icWarnBanner) { _icWarnBanner.remove(); _icWarnBanner = null; }

  // Warn 2 minutes before expiry
  _icWarnTimer = setTimeout(() => {
    _icWarnBanner = document.createElement('div');
    _icWarnBanner.id = '_icWarnBanner';
    _icWarnBanner.innerHTML = `
      <div style="position:fixed;top:0;left:0;right:0;z-index:99999;background:#FF6F00;color:#fff;
        padding:12px 20px;text-align:center;font-size:13px;font-weight:600;box-shadow:0 2px 6px #0007;">
        ⚠️ Session expires in 2 minutes due to inactivity.
        <button onclick="_icResetIdleTimer()" style="margin-left:14px;background:#fff;color:#FF6F00;
          border:none;padding:4px 14px;border-radius:4px;cursor:pointer;font-weight:700;font-size:12px;"
        >Stay Logged In</button>
      </div>`;
    document.body.appendChild(_icWarnBanner);
  }, _IC_IDLE_MS - 2 * 60 * 1000);

  // Auto logout after full idle period
  _icIdleTimer = setTimeout(() => {
    if (_icWarnBanner) { _icWarnBanner.remove(); _icWarnBanner = null; }
    alert('⏱️ Session expired due to 30 minutes of inactivity. Please log in again.');
    // Force silent logout (skip confirm dialog)
    localStorage.removeItem(STORAGE_KEYS.isLoggedIn);
    localStorage.removeItem(STORAGE_KEYS.currentUser);
    location.reload();
  }, _IC_IDLE_MS);
}

function _icStartIdleTimer() {
  _icResetIdleTimer();
  ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll', 'click'].forEach(evt =>
    document.addEventListener(evt, _icResetIdleTimer, { passive: true })
  );
  console.log('[IdleTimer] Started — 30 min timeout active');
}

function _icStopIdleTimer() {
  clearTimeout(_icIdleTimer);
  clearTimeout(_icWarnTimer);
  if (_icWarnBanner) { _icWarnBanner.remove(); _icWarnBanner = null; }
  ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll', 'click'].forEach(evt =>
    document.removeEventListener(evt, _icResetIdleTimer)
  );
  console.log('[IdleTimer] Stopped');
}

