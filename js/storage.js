// ============================================
// STORAGE MODULE
// ============================================
// Purpose: LocalStorage abstraction layer
// Functions: Get and save data with JSON serialization
// Dependencies: config.js (STORAGE_KEYS)
// ============================================

/**
 * Retrieve data from localStorage
 * Returns empty array if key doesn't exist or parse fails
 * @param {string} key - Storage key from STORAGE_KEYS
 * @returns {Array} - Parsed data or empty array
 */
function getFromStorage(key) {
  const data = localStorage.getItem(key);
  return data ? JSON.parse(data) : [];
}

/**
 * Save data to localStorage with JSON serialization
 * @param {string} key - Storage key from STORAGE_KEYS
 * @param {Array|Object} data - Data to serialize and store
 */
function saveToStorage(key, data) {
  localStorage.setItem(key, JSON.stringify(data));
}

console.log('✓ storage.js loaded');
