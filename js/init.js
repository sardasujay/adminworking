// ============================================
// APPLICATION INITIALIZATION MODULE
// ============================================
// Purpose: Application startup and initialization sequence
//
// Features:
// - Session restoration from localStorage
// - Initial UI setup and date display
// - Navigation setup
// - Backward compatibility migrations
//
// Execution Order:
// 1. Hide quick login button
// 2. Check for existing session
// 3. Restore dashboard if session valid
// 4. Update current date display
// 5. Setup navigation handlers
// 6. Run data migrations
//
// Dependencies: All modules (loaded last in sequence)
// ============================================

/**
 * Main initialization handler
 * Runs when DOM is fully loaded
 * Handles session restoration and initial UI setup
 */
document.addEventListener('DOMContentLoaded', function() {
  console.log('=== PAGE LOADED ===');
  
  // Hide login button initially
  const quickLoginBtn = document.getElementById('quickLoginBtn');
  if (quickLoginBtn) {
    quickLoginBtn.style.display = 'none';
  }
  
  // Check if already logged in
  const isLoggedIn = localStorage.getItem(STORAGE_KEYS.isLoggedIn);
  const userStr = localStorage.getItem(STORAGE_KEYS.currentUser);
  
  console.log('Is logged in:', isLoggedIn);
  console.log('User data:', userStr);
  
  if (isLoggedIn === 'true' && userStr) {
    try {
      const user = JSON.parse(userStr);
      // Daily expiry — admin must re-login each new calendar day
      if (user.role === 'admin') {
        const loginDate = localStorage.getItem(STORAGE_KEYS.loginDate);
        if (!loginDate || loginDate !== new Date().toDateString()) {
          console.log('Admin session expired (new day) — forcing re-login');
          localStorage.removeItem(STORAGE_KEYS.isLoggedIn);
          localStorage.removeItem(STORAGE_KEYS.currentUser);
          localStorage.removeItem(STORAGE_KEYS.loginDate);
          return; // show login screen
        }
      }
      // Validate manager account still exists (in case admin deleted it)
      if (user.role === 'manager') {
        const managers = getFromStorage(STORAGE_KEYS.managers);
        const managerExists = managers.some(m => String(m.id) === String(user.managerId));
        if (!managerExists) {
          console.log('Manager account no longer exists — forcing re-login');
          localStorage.removeItem(STORAGE_KEYS.isLoggedIn);
          localStorage.removeItem(STORAGE_KEYS.currentUser);
          localStorage.removeItem(STORAGE_KEYS.loginDate);
          return; // show login screen
        }
      }
      console.log('Restoring session for:', user.name, 'Role:', user.role);
      showDashboard(user);
    } catch (e) {
      console.error('Error parsing user data:', e);
      // Invalid session, clear it
      localStorage.clear();
    }
  } else {
    console.log('No active session, showing login screen');
  }
  
  // Update current date
  updateCurrentDate();
  
  // Setup navigation
  setupNavigation();
  
  // Run data migration checks
  migrateOldCustomerData();
});

/**
 * Migrates legacy customer data to current schema
 * Ensures all customers have required fields (password, id)
 * Maintains backward compatibility with older data structures
 * 
 * Migration steps:
 * - Adds default password 'password123' if missing
 * - Generates unique ID based on timestamp if missing
 * 
 * Auto-saves updated customers if any changes made
 */
function migrateOldCustomerData() {
  const customers = getFromStorage(STORAGE_KEYS.customers);
  let updated = false;
  
  customers.forEach(customer => {
    // Ensure all customers have a password field
    if (!customer.password) {
      // Set a default password based on phone or email
      customer.password = 'password123'; // Default password
      updated = true;
      console.log('Added password for customer:', customer.email);
    }
    
    // Ensure all customers have an id
    if (!customer.id) {
      customer.id = Date.now() + Math.random();
      updated = true;
      console.log('Added ID for customer:', customer.email);
    }
  });
  
  if (updated) {
    saveToStorage(STORAGE_KEYS.customers, customers);
    console.log('✓ Customer data migrated successfully');
  }
}

/**
 * One-time migration: copy data from old shivar_* keys to new interiorcrew_* keys
 * Safe to run multiple times — skips keys already migrated
 */
function migrateStorageKeys() {
  let migrated = 0;
  Object.keys(_LEGACY_KEYS).forEach(function(name) {
    const oldKey = _LEGACY_KEYS[name];
    const newKey = STORAGE_KEYS[name];
    if (!newKey || oldKey === newKey) return;
    const oldData = localStorage.getItem(oldKey);
    if (oldData !== null) {
      // Only copy if new key doesn't already have data
      if (localStorage.getItem(newKey) === null) {
        localStorage.setItem(newKey, oldData);
        migrated++;
        console.log('[Migration] Copied', oldKey, '→', newKey);
      }
      localStorage.removeItem(oldKey);
    }
  });
  if (migrated > 0) console.log('[Migration] Done — moved', migrated, 'data sets to interiorcrew_* keys');
}

migrateStorageKeys();

console.log('✓ init.js loaded');
