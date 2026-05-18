// ============ GLOBAL STATE ============
// This file contains all global variables used across the application

// Global variable to store estimation products
let estimationProducts = [];
/**
 * Counter for generating unique product IDs
 * Increments with each new product added to avoid ID conflicts
 */
let estimationProductCounter = 1;
/**
 * Tracks which product is currently being edited (null = adding new)
 * Set to product ID when editing, null when adding
 */
let editingProductId = null; // Track which product is being edited
/**
 * Stores customer info for estimate decision modal
 * Used when customer has existing estimates (Append vs New Revision)
 */
let selectedCustomerForEstimate = null; // Track customer selection for decision modal

console.log('✓ state.js loaded');
