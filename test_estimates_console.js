// =====================================================
// ESTIMATION MODULE DIAGNOSTIC TEST
// =====================================================
// Copy and paste this into your browser console (F12)
// after opening admin.html to diagnose issues
// =====================================================

console.log('========== ESTIMATION DIAGNOSTIC START ==========');

// Test 1: Check if all modules loaded
console.log('\n1️⃣ MODULE LOADING CHECK:');
console.log('✓ STORAGE_KEYS exists?', typeof STORAGE_KEYS !== 'undefined');
console.log('✓ getCurrentUser exists?', typeof getCurrentUser !== 'undefined');
console.log('✓ getFromStorage exists?', typeof getFromStorage !== 'undefined');
console.log('✓ saveToStorage exists?', typeof saveToStorage !== 'undefined');

// Test 2: Check estimation module functions
console.log('\n2️⃣ ESTIMATION FUNCTIONS CHECK:');
console.log('✓ loadEstimates exists?', typeof loadEstimates !== 'undefined');
console.log('✓ showAddEstimate exists?', typeof showAddEstimate !== 'undefined');
console.log('✓ saveEstimate exists?', typeof saveEstimate !== 'undefined');

// Test 3: Check global state variables
console.log('\n3️⃣ GLOBAL STATE CHECK:');
console.log('✓ estimationProducts:', typeof estimationProducts, '=', Array.isArray(estimationProducts) ? `Array[${estimationProducts.length}]` : estimationProducts);
console.log('✓ estimationProductCounter:', typeof estimationProductCounter, '=', estimationProductCounter);
console.log('✓ editingProductId:', typeof editingProductId, '=', editingProductId);

// Test 4: Check UI elements
console.log('\n4️⃣ UI ELEMENTS CHECK:');
const btnNewEstimate = document.getElementById('btnNewEstimate');
const modal = document.getElementById('modal');
const modalBody = document.getElementById('modalBody');
const estimatesTableBody = document.getElementById('estimatesTableBody');

console.log('✓ New Estimate Button:', btnNewEstimate ? '✅ Found' : '❌ Missing');
console.log('✓ Modal:', modal ? '✅ Found' : '❌ Missing');
console.log('✓ Modal Body:', modalBody ? '✅ Found' : '❌ Missing');
console.log('✓ Estimates Table Body:', estimatesTableBody ? '✅ Found' : '❌ Missing');

// Test 5: Check current user
console.log('\n5️⃣ CURRENT USER CHECK:');
try {
  const user = getCurrentUser();
  if (user) {
    console.log('✓ Logged in as:', user.name, '| Role:', user.role);
    if (user.role === 'customer') {
      console.log('⚠️  WARNING: Customers cannot create estimates! You must login as Admin or Manager.');
    }
  } else {
    console.log('❌ No user logged in');
  }
} catch (e) {
  console.log('❌ Error getting user:', e.message);
}

// Test 6: Check data storage
console.log('\n6️⃣ DATA STORAGE CHECK:');
try {
  const estimates = getFromStorage(STORAGE_KEYS.estimates);
  const customers = getFromStorage(STORAGE_KEYS.customers);
  console.log('✓ Estimates in storage:', estimates.length);
  console.log('✓ Customers in storage:', customers.length);
} catch (e) {
  console.log('❌ Error reading storage:', e.message);
}

// Test 7: Test button click manually
console.log('\n7️⃣ BUTTON CLICK TEST:');
if (btnNewEstimate) {
  console.log('ℹ️  Try clicking the New Estimate button now and watch for errors below...');
  console.log('ℹ️  Or run: showAddEstimate() manually in console');
}

console.log('\n========== DIAGNOSTIC COMPLETE ==========');
console.log('📋 SUMMARY:');
console.log('- If all checks show ✅, the code is loaded correctly');
console.log('- If you see ❌, that component has an issue');
console.log('- Check the browser console for any red error messages');
console.log('- Try typing: showAddEstimate() in console to test manually');
