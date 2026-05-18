// ============================================
// UTILITIES MODULE
// ============================================
// Purpose: Shared utility functions and helpers
//
// Features:
// - Modal dialog management
// - Table sorting with direction tracking
// - Real-time search filtering for tables
// - Debug helper for data inspection
//
// Dependencies: None (standalone utilities)
// ============================================

// ============ MODAL ============

/** Track unsaved edits across estimate modals */
window._modalUnsavedChanges = false;

/**
 * Closes the modal dialog by hiding it.
 * If unsaved changes exist, prompts for confirmation first.
 */
function closeModal() {
  if (window._modalUnsavedChanges) {
    if (!confirm('You have unsaved changes. Close without saving?')) return;
    window._modalUnsavedChanges = false;
  }
  document.getElementById('modal').style.display = 'none';
}

/**
 * Global click handler for modal backdrop
 * Closes modal when clicking outside the modal content area
 */
window.onclick = function(event) {
  const modal = document.getElementById('modal');
  if (event.target === modal) {
    closeModal();
  }
}

// ============ SORTING FUNCTIONALITY ============

let sortDirections = {}; // Track sort direction for each table column

/**
 * Sorts table rows by the specified column
 * Toggles between ascending and descending order on repeated clicks
 * Handles both numeric and string data types automatically
 * 
 * @param {string} tableName - Name prefix of the table (e.g., 'estimates', 'customers')
 * @param {number} columnIndex - Zero-based index of the column to sort
 */
function sortTable(tableName, columnIndex) {
  const tableBodyId = tableName + 'TableBody';
  const tbody = document.getElementById(tableBodyId);
  
  if (!tbody) return;
  
  const rows = Array.from(tbody.querySelectorAll('tr'));
  
  // Skip if no data
  if (rows.length === 0 || rows[0].querySelector('.no-data')) return;
  
  // Get current sort direction for this table-column combo
  const sortKey = `${tableName}-${columnIndex}`;
  const currentDirection = sortDirections[sortKey] || 'asc';
  const newDirection = currentDirection === 'asc' ? 'desc' : 'asc';
  sortDirections[sortKey] = newDirection;
  
  // Sort rows
  rows.sort((a, b) => {
    const aCell = a.querySelectorAll('td')[columnIndex];
    const bCell = b.querySelectorAll('td')[columnIndex];
    
    if (!aCell || !bCell) return 0;
    
    let aValue = aCell.textContent.trim();
    let bValue = bCell.textContent.trim();
    
    // Try to parse as number (for ID, Amount, Estimates columns)
    const aNum = parseFloat(aValue.replace(/[^0-9.-]/g, ''));
    const bNum = parseFloat(bValue.replace(/[^0-9.-]/g, ''));
    
    if (!isNaN(aNum) && !isNaN(bNum)) {
      return newDirection === 'asc' ? aNum - bNum : bNum - aNum;
    }
    
    // String comparison
    if (newDirection === 'asc') {
      return aValue.localeCompare(bValue);
    } else {
      return bValue.localeCompare(aValue);
    }
  });
  
  // Re-append sorted rows
  rows.forEach(row => tbody.appendChild(row));
  
  // Update sort icons
  const table = tbody.closest('table');
  const headers = table.querySelectorAll('th');
  headers.forEach((header, idx) => {
    const icon = header.querySelector('i');
    if (icon) {
      if (idx === columnIndex) {
        icon.className = newDirection === 'asc' ? 'fas fa-sort-up' : 'fas fa-sort-down';
      } else {
        icon.className = 'fas fa-sort';
      }
    }
  });
}

// ============ SEARCH FUNCTIONALITY ============

/**
 * Initializes search input listeners for all tables
 * Provides real-time filtering on estimates, customers, and managers tables
 * Filters by matching search term against entire row text content
 */
document.addEventListener('DOMContentLoaded', function() {
  // Search Estimates
  const searchEstimates = document.getElementById('searchEstimates');
  if (searchEstimates) {
    searchEstimates.addEventListener('input', function(e) {
      const searchTerm = e.target.value.toLowerCase();
      const rows = document.querySelectorAll('#estimatesTableBody tr');
      
      rows.forEach(row => {
        const text = row.textContent.toLowerCase();
        row.style.display = text.includes(searchTerm) ? '' : 'none';
      });
    });
  }
  
  // Search Customers
  const searchCustomers = document.getElementById('searchCustomers');
  if (searchCustomers) {
    searchCustomers.addEventListener('input', function(e) {
      const searchTerm = e.target.value.toLowerCase();
      const rows = document.querySelectorAll('#customersTableBody tr');
      
      rows.forEach(row => {
        const text = row.textContent.toLowerCase();
        row.style.display = text.includes(searchTerm) ? '' : 'none';
      });
    });
  }
  
  // Search Managers
  const searchManagers = document.getElementById('searchManagers');
  if (searchManagers) {
    searchManagers.addEventListener('input', function(e) {
      const searchTerm = e.target.value.toLowerCase();
      const rows = document.querySelectorAll('#managersTableBody tr');
      
      rows.forEach(row => {
        const text = row.textContent.toLowerCase();
        row.style.display = text.includes(searchTerm) ? '' : 'none';
      });
    });
  }
});

// ============ DEBUG HELPER FUNCTION ============
/**
 * Console debug helper for inspecting estimates data
 * Logs detailed information about each estimate and its products
 * Useful for troubleshooting data structure issues
 * 
 * Usage: Run debugEstimatesData() in browser console
 * 
 * @returns {Object} Summary object with total counts and estimates array
 */
function debugEstimatesData() {
  const estimates = getFromStorage(STORAGE_KEYS.estimates);
  console.log('========== ESTIMATES DEBUG ==========');
  console.log('Total Estimates:', estimates.length);
  
  estimates.forEach((est, idx) => {
    console.log(`\n--- Estimate ${idx + 1} (ID: ${est.id}) ---`);
    console.log('Has products property:', 'products' in est);
    console.log('Products count:', est.products ? est.products.length : 0);
    
    if (est.products && est.products.length > 0) {
      console.log('Products:', est.products);
    } else {
      console.log('⚠️ NO PRODUCTS in this estimate');
    }
  });
  
  const estimatesWithProducts = estimates.filter(e => e.products && e.products.length > 0);
  console.log('\n========== SUMMARY ==========');
  console.log(`✅ Estimates with products: ${estimatesWithProducts.length}/${estimates.length}`);
  console.log(`❌ Estimates without products: ${estimates.length - estimatesWithProducts.length}/${estimates.length}`);
  
  if (estimatesWithProducts.length > 0) {
    const totalProducts = estimatesWithProducts.reduce((sum, e) => sum + e.products.length, 0);
    console.log(`📦 Total products across all estimates: ${totalProducts}`);
  }
  
  return {
    total: estimates.length,
    withProducts: estimatesWithProducts.length,
    withoutProducts: estimates.length - estimatesWithProducts.length,
    allEstimates: estimates
  };
}

// Make it available globally
window.debugEstimatesData = debugEstimatesData;
console.log('💡 Debug helper loaded! Run debugEstimatesData() in console to check your data.');

console.log('✓ utils.js loaded');
