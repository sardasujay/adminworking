// ============================================
// NAVIGATION MODULE
// ============================================
// Purpose: Page routing and navigation system
//
// Features:
// - Click handlers for sidebar navigation items
// - Page switching with active state management
// - Page title updates
// - Automatic data loading for each page
//
// Dependencies: dashboard.js, estimates.js, customers.js, managers.js, projects.js
// ============================================

/**
 * Sets up navigation click handlers for sidebar menu items
 * Handles page switching, active states, and triggers data loading
 */
function setupNavigation() {
  const navItems = document.querySelectorAll('.nav-item');
  
  navItems.forEach(item => {
    item.addEventListener('click', function(e) {
      e.preventDefault();
      
      // Remove active class from all items
      navItems.forEach(nav => nav.classList.remove('active'));
      
      // Add active to clicked item
      this.classList.add('active');
      
      // Get page to show
      const pageName = this.getAttribute('data-page');
      
      // Hide all pages
      document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
      });
      
      // Show selected page
      document.getElementById(pageName + 'Page').classList.add('active');
      
      // Update page title
      const pageTitle = this.textContent.trim();
      document.getElementById('pageTitle').textContent = pageTitle;
      
      // Load page data
      loadPageData(pageName);
    });
  });
}

/**
 * Loads data for the specified page
 * Routes to appropriate data loading function based on page name
 * 
 * CALLS: loadDashboardData(), loadEstimates(), loadCustomers(), loadManagers(), loadProjects()
 * CALLED BY: setupNavigation() when user clicks navigation items
 * FLOW: Switch on pageName → Call corresponding load function → Page refreshes with data
 * 
 * @param {string} pageName - Name of the page ('dashboard', 'estimates', 'customers', 'managers', 'projects', 'settings')
 */
function loadPageData(pageName) {
  switch(pageName) {
    case 'dashboard':
      loadDashboardData();
      break;
    case 'estimates':
      loadEstimates();
      break;
    case 'customers':
      loadCustomers();
      break;
    case 'managers':
      loadManagers();
      break;
    case 'projects':
      loadProjects();
      break;
    case 'expenses':
      if (typeof loadExpenses === 'function') loadExpenses();
      break;
    case 'settings':
      if (typeof initializePricingConfiguration === 'function') {
        initializePricingConfiguration();
      }
      break;
    case 'artisans':
      if (typeof loadArtisans === 'function') loadArtisans();
      break;
    case 'artisanAnalytics':
      if (typeof loadArtisanAnalytics === 'function') loadArtisanAnalytics();
      break;
    case 'blogs':
      if (typeof loadBlogs === 'function') loadBlogs();
      break;
    case 'gallery':
      if (typeof loadGallery === 'function') loadGallery();
      break;
    case 'services':
      if (typeof loadServices === 'function') loadServices();
      break;
    case 'requirements':
      // Iframe-based tool — reloads itself; nothing extra needed
      break;
  }
}

console.log('✓ navigation.js loaded');
