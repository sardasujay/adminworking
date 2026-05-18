// ============================================
// CONFIG MODULE
// ============================================
// Purpose: Application configuration and credentials
// Contents: User accounts (admin/manager), Storage keys
// Dependencies: None (loads first)
// Note: Manager login uses username, Customer login uses email
// ============================================

// User credentials with roles
const USERS = [
  {
    username: atob('aW50ZXJpb3JjcmV3'),
    password: atob('QEljcmV3MjAyNiE='),
    role: 'admin',
    name: 'Main Admin',
    email: 'admin@interiorcrew.com'
  },
  {
    username: 'manager',
    password: 'manager123',
    role: 'manager',
    name: 'Manager User',
    email: 'manager@interiorcrew.com'
  }
];

/**
 * LocalStorage keys for all data persistence
 * Ensures consistent key naming across the application
 */
// Local Storage Keys
const STORAGE_KEYS = {
  estimates: 'interiorcrew_estimates',
  customers: 'interiorcrew_customers',
  deletedCustomers: 'interiorcrew_deleted_customers',
  managers: 'interiorcrew_managers',
  projects: 'interiorcrew_projects',
  expenses: 'interiorcrew_expenses',
  settings: 'interiorcrew_settings',
  feedback: 'interiorcrew_feedback',
  pricingConfig: 'interiorcrew_pricing_config',
  isLoggedIn: 'interiorcrew_admin_logged_in',
  currentUser: 'interiorcrew_current_user',
  artisans: 'interiorcrew_artisans',
  artisanClicks: 'interiorcrew_artisan_clicks',
  blogs: 'interiorcrew_blogs',
  gallery: 'interiorcrew_gallery',
  adminCreds: 'interiorcrew_admin_creds',
  loginDate: 'interiorcrew_login_date',
  popupImage: 'interiorcrew_popup_image',
  lastAdminAutoExport: 'interiorcrew_last_admin_auto_export'
};

// Old storage key mapping for one-time migration
const _LEGACY_KEYS = {
  estimates: 'shivar_estimates',
  customers: 'shivar_customers',
  deletedCustomers: 'shivar_deleted_customers',
  managers: 'shivar_managers',
  projects: 'shivar_projects',
  settings: 'shivar_settings',
  feedback: 'shivar_feedback',
  pricingConfig: 'shivar_pricing_config',
  isLoggedIn: 'shivar_admin_logged_in',
  currentUser: 'shivar_current_user',
  artisans: 'shivar_artisans',
  artisanClicks: 'shivar_artisan_clicks',
  blogs: 'shivar_blogs',
  gallery: 'shivar_gallery'
};

console.log('✓ config.js loaded');

