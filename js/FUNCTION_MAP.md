# 🗺️ SHIVAR INTERIOR - COMPLETE FUNCTION MAP
**Generated:** March 6, 2026  
**Purpose:** Function dependency map and call hierarchy across all modules

---

## 📊 MODULE OVERVIEW

| Module | Functions | Lines | Purpose |
|--------|-----------|-------|---------|
| config.js | 0 (data only) | 34 | Credentials & storage keys |
| constants.js | 0 (data only) | 80 | Material pricing database |
| storage.js | 2 | 35 | LocalStorage abstraction |
| state.js | 0 (vars only) | 30 | Global calculator state |
| auth.js | 7 | 458 | Authentication system |
| navigation.js | 2 | 75 | Page routing |
| dashboard.js | 7 | 498 | Dashboard & stats |
| estimates.js | 29 | 2060 | Estimation calculator |
| customers.js | 7 | 510 | Customer CRUD |
| managers.js | 6 | 243 | Manager CRUD |
| projects.js | 5 | 142 | Project CRUD |
| settings.js | 5 | 185 | Settings & export |
| utils.js | 4 | 169 | Utilities |
| init.js | 2 | 90 | Initialization |
| **TOTAL** | **76 functions** | **4609 lines** | |

---

## 🔗 FUNCTION CALL HIERARCHY

### 🔐 **AUTHENTICATION FLOW** (auth.js)

```
ENTRY POINT: handleLogin(event)
├─→ getCurrentUser() ........................ Returns current logged-in user
├─→ showDashboard(user) ...................... Main dashboard display
│   ├─→ configureSidebarForRole(role) ........ Filters navigation by role
│   └─→ loadDashboardData() .................. (See DASHBOARD FLOW)
└─→ [ERROR: Display login error message]

LOGOUT: handleLogout()
├─→ Clears localStorage
├─→ Resets all UI elements
└─→ Returns to role selection screen

INITIALIZATION: handleLoginTypeChange()
├─→ Shows credentials for selected role
└─→ Enables quickLoginFromDropdown()
```

**Function Relationships:**
- `handleLogin()` → calls `showDashboard()` → calls `loadDashboardData()`
- `showDashboard()` → calls `configureSidebarForRole()`
- All page functions → call `getCurrentUser()` for role checks

---

### 📊 **DASHBOARD FLOW** (dashboard.js)

```
ENTRY POINT: loadDashboardData()
├─→ getCurrentUser() ......................... Get current user
├─→ getFromStorage(STORAGE_KEYS.estimates) ... Load estimates
├─→ getFromStorage(STORAGE_KEYS.customers) ... Load customers
├─→ getFromStorage(STORAGE_KEYS.projects) .... Load projects
├─→ [ROLE=customer] → addManagerInfoSection() . Customer portal UI
│   ├─→ submitFeedback(event) ................ Save feedback
│   ├─→ scrollToFeedback() ................... Scroll to form
│   └─→ downloadAllEstimates() ............... Bulk download
├─→ [ROLE=admin/manager] → Updates stats cards
└─→ loadRecentActivity(estimates, customers, projects)

CUSTOMER PORTAL ACTIONS:
├─→ submitFeedback() → saveToStorage() → Updates customer record
├─→ downloadAllEstimates() → XLSX.writeFile() → Multi-sheet Excel
└─→ scrollToFeedback() → window.scrollTo() → Navigate to form
```

**Function Relationships:**
- `loadDashboardData()` → calls `getCurrentUser()`, `getFromStorage()`, `addManagerInfoSection()`
- `addManagerInfoSection()` → renders UI with buttons calling `submitFeedback()`, `scrollToFeedback()`, `downloadAllEstimates()`
- `updateCurrentDate()` → standalone, called from init.js

---

### 🧮 **ESTIMATION FLOW** (estimates.js) - 29 Functions

#### **Main CRUD Operations:**
```
CREATE NEW ESTIMATE:
showAddEstimate() ............................. Entry point
├─→ getCurrentUser() .......................... Check permissions
├─→ getFromStorage(STORAGE_KEYS.estimates) .... Check existing
├─→ getFromStorage(STORAGE_KEYS.customers) .... Load customers
├─→ fillCustomerDetails() ..................... Auto-fill on selection
│   └─→ checkExistingEstimates(customerId) .... Check duplicates
│       └─→ showEstimateDecisionModal() ........ Append vs New?
│           ├─→ handleAppendEstimate() ......... Open existing
│           └─→ handleNewEstimate() ............ Create revision
├─→ handleCalcRoomNameChange() ................ Update room name
├─→ handleCalcProductTypeChange() ............. Change product type
├─→ selectCalcTile(group, value) .............. Tile selection
├─→ calculateProductCost() .................... Calculate cost
│   ├─→ Reads COMBINATION_RATES (constants.js)
│   ├─→ Reads HARDWARE_RATES (constants.js)
│   └─→ Reads ACCESSORIES_RATES (constants.js)
├─→ addProductToEstimate() .................... Add to products[]
│   ├─→ estimationProducts.push(product) ....... Add to global state
│   └─→ renderEstimationProducts() ............. Refresh display
│       ├─→ editProductInEstimate(id) .......... Edit button
│       └─→ removeProductFromEstimate(id) ...... Delete button
├─→ updateAddProductButton() .................. Edit/Add toggle
└─→ saveEstimate(event) ....................... Save to storage
    ├─→ getFromStorage(STORAGE_KEYS.estimates)
    └─→ saveToStorage(STORAGE_KEYS.estimates) → closeModal() → loadEstimates()

VIEW ESTIMATE:
viewEstimate(index) ........................... Entry point
├─→ getFromStorage(STORAGE_KEYS.estimates) .... Load estimate
├─→ Display estimate header + products
└─→ [Actions for each product]:
    ├─→ editProductFromView(estIdx, prodId) ... In-place edit
    │   ├─→ vpRecalc() ........................ Live recalculation
    │   └─→ saveProductFromView() ............. Save changes
    └─→ removeProductFromView(estIdx, prodId) .. Delete product

EDIT ESTIMATE:
editEstimate(index) ........................... Entry point
├─→ getFromStorage(STORAGE_KEYS.estimates) .... Load estimate
├─→ estimationProducts = [...products] ........ Load into state
├─→ renderEstimationProducts() ................ Display products
├─→ [User can add/edit/remove products]
└─→ updateEstimate(event, index) .............. Save changes
    └─→ saveToStorage() → closeModal() → loadEstimates()

DELETE ESTIMATE:
deleteEstimate(index) ......................... Entry point
├─→ confirm('Are you sure?') .................. Confirmation
├─→ getFromStorage(STORAGE_KEYS.estimates)
├─→ estimates.splice(index, 1) ................ Remove from array
└─→ saveToStorage() → loadEstimates()

EXCEL EXPORT:
downloadEstimateExcel(index) .................. Single estimate
├─→ getFromStorage(STORAGE_KEYS.estimates)
├─→ XLSX.utils.aoa_to_sheet() ................. Create sheets
├─→ XLSX.utils.book_append_sheet() ............ Add sheets
└─→ XLSX.writeFile() .......................... Download file

downloadCustomerEstimates(customerId) ......... All customer estimates
└─→ [Same as above for multiple estimates]
```

**Global State Variables (state.js):**
- `estimationProducts[]` - Current products in calculator
- `estimationProductCounter` - Unique ID generator
- `editingProductId` - Tracks edit mode (null = adding new)
- `selectedCustomerForEstimate` - Customer info for modal

---

### 👥 **CUSTOMERS FLOW** (customers.js) - 7 Functions

```
ENTRY POINT: loadCustomers()
├─→ getCurrentUser() .......................... Check role
├─→ getFromStorage(STORAGE_KEYS.customers) .... Load customers
├─→ getFromStorage(STORAGE_KEYS.estimates) .... Count estimates
├─→ Filters by role (manager sees assigned only)
└─→ Renders Active/Completed sections + action buttons

CREATE: showAddCustomer() → saveCustomer(event)
├─→ getFromStorage(STORAGE_KEYS.customers)
├─→ Check email uniqueness
├─→ Auto-set dates if status = Completed
└─→ saveToStorage() → closeModal() → loadCustomers()

READ: viewCustomer(index)
├─→ getFromStorage(STORAGE_KEYS.customers)
├─→ getFromStorage(STORAGE_KEYS.estimates) .... Count estimates
├─→ Display customer details + feedback timeline
└─→ replyToFeedback(index, feedbackIndex) ..... Admin reply
    └─→ feedback.responses.push() → saveToStorage()

UPDATE: editCustomer(index) → saveCustomer(event)
├─→ Pre-fill form with existing data
└─→ Update in storage → loadCustomers()

DELETE: deleteCustomer(index)
├─→ confirm('Are you sure?')
├─→ Move to deletedCustomers array (not permanent delete)
├─→ Add deletedAt timestamp
└─→ saveToStorage() → loadCustomers()
```

**Function Relationships:**
- All functions → call `getFromStorage(STORAGE_KEYS.customers)`
- All save operations → call `saveToStorage()` → call `loadCustomers()`
- `viewCustomer()` → enables inline `replyToFeedback()` calls

---

### 👨‍💼 **MANAGERS FLOW** (managers.js) - 6 Functions

```
ENTRY POINT: loadManagers() (Admin only)
├─→ getFromStorage(STORAGE_KEYS.managers)
├─→ getFromStorage(STORAGE_KEYS.customers) .... Count assignments
└─→ Renders table with customer counts + actions

CREATE: showAddManager() → saveManager(event)
├─→ getFromStorage(STORAGE_KEYS.managers)
├─→ Check username/email uniqueness
└─→ saveToStorage() → closeModal() → loadManagers()

READ: viewManager(index)
├─→ getFromStorage(STORAGE_KEYS.managers)
└─→ Display credentials (admin reference)

UPDATE: editManager(index) → saveManager(event)
├─→ Pre-fill form
└─→ Update storage → loadManagers()

DELETE: deleteManager(index)
├─→ confirm('Are you sure?')
└─→ Remove from array → saveToStorage() → loadManagers()
```

---

### 📁 **PROJECTS FLOW** (projects.js) - 5 Functions

```
ENTRY POINT: loadProjects()
├─→ getCurrentUser() .......................... Check role
├─→ getFromStorage(STORAGE_KEYS.projects)
├─→ getFromStorage(STORAGE_KEYS.customers) .... For linking
├─→ Role-based filtering:
│   ├─→ [ADMIN] All projects
│   ├─→ [MANAGER] Assigned customers only
│   └─→ [CUSTOMER] Own projects only
└─→ Renders card grid

CREATE: showAddProject() → saveProject(event)
├─→ getFromStorage(STORAGE_KEYS.projects)
├─→ Generate timestamp ID
└─→ saveToStorage() → closeModal() → loadProjects()

UPDATE: editProject(index) .................... Placeholder (coming soon)

DELETE: deleteProject(index) .................. Admin only
├─→ confirm('Are you sure?')
└─→ Remove from array → saveToStorage() → loadProjects()
```

---

### ⚙️ **SETTINGS & UTILITIES**

#### **settings.js** - 5 Functions
```
saveSettings() ................................ Placeholder
changePassword(event) ......................... Placeholder
exportData() .................................. Multi-sheet Excel export
├─→ getFromStorage() for all data types
├─→ XLSX.utils.json_to_sheet() for each dataset
└─→ XLSX.writeFile() → Downloads Excel

importData() .................................. Placeholder (future)
clearAllData() ................................ Clear localStorage
├─→ confirm() twice
└─→ localStorage.clear() → location.reload()
```

#### **utils.js** - 4 Functions
```
closeModal() .................................. Hide modal dialog
window.onclick(event) ......................... Click outside to close
sortTable(tableName, columnIndex) ............ Sort table by column
├─→ Detects number vs string
├─→ Toggles asc/desc with sortDirections{}
└─→ Updates sort icons

Search listeners (DOMContentLoaded) ........... Real-time filtering
├─→ searchEstimates.addEventListener()
├─→ searchCustomers.addEventListener()
└─→ searchManagers.addEventListener()

debugEstimatesData() .......................... Console debug helper
└─→ Logs estimate structure and products
```

---

### 🧭 **NAVIGATION & INITIALIZATION**

#### **navigation.js** - 2 Functions
```
setupNavigation() ............................. Attach click handlers
└─→ [On nav item click] → loadPageData(pageName)

loadPageData(pageName) ........................ Route to page loader
├─→ [dashboard] → loadDashboardData()
├─→ [estimates] → loadEstimates()
├─→ [customers] → loadCustomers()
├─→ [managers] → loadManagers()
└─→ [projects] → loadProjects()
```

#### **init.js** - Application Startup
```
DOMContentLoaded handler ...................... Entry point
├─→ Check localStorage for session
├─→ [If logged in] → showDashboard(user)
├─→ updateCurrentDate()
├─→ setupNavigation()
└─→ migrateOldCustomerData() .................. Backward compatibility
    ├─→ Adds password if missing
    ├─→ Adds ID if missing
    └─→ saveToStorage() if updated
```

---

## 🔄 CROSS-MODULE DEPENDENCIES

### **Core Dependencies** (Called by ALL modules):
- `getFromStorage(key)` - storage.js
- `saveToStorage(key, data)` - storage.js
- `getCurrentUser()` - auth.js
- `closeModal()` - utils.js

### **Constants Usage** (estimates.js only):
- `COMBINATION_RATES` - Plywood + Laminate pricing
- `HARDWARE_RATES` - Hardware add-ons
- `ACCESSORIES_RATES` - Fixed accessories pricing

### **Global State** (estimates.js only):
- `estimationProducts[]` - Product list in calculator
- `estimationProductCounter` - ID generator
- `editingProductId` - Edit mode tracker
- `selectedCustomerForEstimate` - Customer context

### **Navigation Chain:**
```
init.js → auth.js → dashboard.js
                 ↓
           navigation.js → routes to:
              ├─→ estimates.js
              ├─→ customers.js
              ├─→ managers.js
              ├─→ projects.js
              └─→ settings.js
```

---

## 📞 COMMON FUNCTION CALL PATTERNS

### **CRUD Pattern** (Used in estimates, customers, managers, projects):
```javascript
// CREATE/UPDATE
1. showAddX() or editX(index)          → Opens modal with form
2. User fills form + clicks Save
3. saveX(event) or updateX(event)      → Validates & saves
4. getFromStorage(STORAGE_KEYS.X)      → Load current data
5. [Validation & business logic]
6. saveToStorage(STORAGE_KEYS.X, data) → Persist to localStorage
7. closeModal()                         → Close modal
8. loadX()                              → Refresh display

// READ
1. viewX(index)                         → Opens modal
2. getFromStorage(STORAGE_KEYS.X)       → Load data
3. Display details in modal

// DELETE
1. deleteX(index)                       → Confirm dialog
2. getFromStorage(STORAGE_KEYS.X)       → Load current
3. array.splice(index, 1)               → Remove from array
4. saveToStorage(STORAGE_KEYS.X, data)  → Save updated array
5. loadX()                              → Refresh display
```

### **Role-Based Filtering Pattern:**
```javascript
// Used in: loadDashboardData(), loadEstimates(), loadCustomers(), loadProjects()
1. const user = getCurrentUser()
2. let data = getFromStorage(STORAGE_KEYS.X)
3. if (user.role === 'customer') {
     data = data.filter(item => item.customerId === user.customerId)
   }
4. else if (user.role === 'manager') {
     data = data.filter(item => managerCustomerIds.includes(item.customerId))
   }
5. // admin sees all data (no filter)
6. Render filtered data
```

### **Modal Workflow Pattern:**
```javascript
// Used in all modules
1. showAddX() or editX()    → Set modalBody.innerHTML
2. document.getElementById('modal').style.display = 'block'
3. [User interacts with form]
4. saveX(event) or updateX(event) → Process form
5. closeModal()             → Hide modal
6. loadX()                  → Refresh list
```

---

## 🎯 FUNCTION QUICK REFERENCE

### **By Module:**

**auth.js:**
- `handleLoginTypeChange()` - Show credentials for role
- `quickLoginFromDropdown()` - Quick login button
- `handleLogin(event)` - Main login handler
- `handleLogout()` - Complete logout with cleanup
- `showDashboard(user)` - Display dashboard after login
- `configureSidebarForRole(role)` - Filter navigation by role
- `getCurrentUser()` - Get logged-in user (used everywhere)

**dashboard.js:**
- `updateCurrentDate()` - Format and display current date
- `loadDashboardData()` - Load stats and activity
- `loadRecentActivity()` - Display timeline
- `addManagerInfoSection()` - Customer portal UI
- `submitFeedback(event)` - Save customer feedback
- `scrollToFeedback()` - Navigate to feedback form
- `downloadAllEstimates()` - Bulk Excel download

**estimates.js (29 functions):**
- `loadEstimates()` - Display all estimates (role-filtered)
- `showAddEstimate()` - Open calculator modal
- `handleCalcRoomNameChange()` - Update room name
- `handleCalcProductTypeChange()` - Change product type
- `selectCalcTile()` - Tile selection (plywood/laminate)
- `calculateProductCost()` - Calculate using rates
- `addProductToEstimate()` - Add product to list
- `renderEstimationProducts()` - Refresh product display
- `editProductInEstimate(id)` - Load product for editing
- `updateAddProductButton()` - Toggle Add/Update button
- `removeProductFromEstimate(id)` - Delete product from list
- `fillCustomerDetails()` - Auto-fill customer info
- `checkExistingEstimates()` - Check for duplicates
- `showEstimateDecisionModal()` - Append vs New modal
- `handleAppendEstimate()` - Open existing estimate
- `handleNewEstimate()` - Create new revision
- `saveEstimate(event)` - Save new estimate
- `viewEstimate(index)` - View estimate details
- `editEstimate(index)` - Edit existing estimate
- `updateEstimate(event, index)` - Save estimate changes
- `deleteEstimate(index)` - Remove estimate
- `editProductFromView()` - In-place product edit
- `vpRecalc()` - Live recalculation in view mode
- `saveProductFromView()` - Save product from view mode
- `removeProductFromView()` - Delete product from view mode
- `downloadEstimateExcel(index)` - Single estimate Excel
- `downloadCustomerEstimates(customerId)` - All customer estimates

**customers.js:**
- `loadCustomers()` - Display customer list (role-filtered)
- `showAddCustomer()` - Open customer form
- `saveCustomer(event)` - Save/update customer
- `viewCustomer(index)` - View customer details
- `replyToFeedback()` - Add admin/manager response
- `editCustomer(index)` - Edit customer
- `deleteCustomer(index)` - Archive customer

**managers.js:**
- `loadManagers()` - Display manager list (admin only)
- `showAddManager()` - Open manager form
- `saveManager(event)` - Save/update manager
- `viewManager(index)` - View manager details
- `editManager(index)` - Edit manager
- `deleteManager(index)` - Remove manager

**projects.js:**
- `loadProjects()` - Display project cards (role-filtered)
- `showAddProject()` - Open project form
- `saveProject(event)` - Save new project
- `editProject(index)` - Placeholder (coming soon)
- `deleteProject(index)` - Remove project (admin only)

**settings.js:**
- `saveSettings()` - Placeholder
- `changePassword(event)` - Placeholder
- `exportData()` - Multi-sheet Excel export
- `importData()` - Placeholder
- `clearAllData()` - Clear all localStorage

**utils.js:**
- `closeModal()` - Hide modal dialog
- `sortTable(name, col)` - Sort table by column
- `debugEstimatesData()` - Console debug helper
- DOMContentLoaded listeners for search

**navigation.js:**
- `setupNavigation()` - Attach nav click handlers
- `loadPageData(page)` - Route to page loader

**storage.js:**
- `getFromStorage(key)` - Read from localStorage
- `saveToStorage(key, data)` - Write to localStorage

**init.js:**
- DOMContentLoaded - Main initialization
- `migrateOldCustomerData()` - Backward compatibility

---

## 📖 USAGE EXAMPLES

### **How to trace a feature end-to-end:**

**Example 1: Creating an Estimate**
```
User clicks "New Estimate" button
↓
admin.html (onclick="showAddEstimate()")
↓
estimates.js → showAddEstimate()
├─→ getCurrentUser() (auth.js) - Check if admin/manager
├─→ getFromStorage(STORAGE_KEYS.customers) (storage.js) - Load customers
├─→ Renders form with customer dropdown
↓
User selects customer
↓
fillCustomerDetails() (estimates.js)
├─→ checkExistingEstimates() - Check for duplicates
│   └─→ showEstimateDecisionModal() - If exists, show Append/New choice
├─→ Auto-fills customer contact info
↓
User selects tiles (plywood + laminate)
↓
selectCalcTile() (estimates.js) - Updates global selectedTiles
↓
User enters dimensions
↓
calculateProductCost() (estimates.js)
├─→ Reads COMBINATION_RATES (constants.js)
├─→ Reads HARDWARE_RATES (constants.js)
├─→ Reads ACCESSORIES_RATES (constants.js)
├─→ Calculates: area × rate + hardware + accessories
↓
User clicks "Add Product"
↓
addProductToEstimate() (estimates.js)
├─→ estimationProducts.push(product) (state.js)
├─→ renderEstimationProducts() - Refresh display
↓
User clicks "Save Estimate"
↓
saveEstimate(event) (estimates.js)
├─→ getFromStorage(STORAGE_KEYS.estimates) (storage.js)
├─→ estimates.push(newEstimate)
├─→ saveToStorage(STORAGE_KEYS.estimates, estimates) (storage.js)
├─→ closeModal() (utils.js)
├─→ loadEstimates() - Refresh table
└─→ Success message
```

**Example 2: Customer Views Feedback**
```
Customer logs in
↓
handleLogin() (auth.js)
├─→ Validates customer email + password
├─→ showDashboard(user)
│   ├─→ configureSidebarForRole('customer') - Limited navigation
│   └─→ loadDashboardData() (dashboard.js)
│       ├─→ Filter estimates by customerId
│       ├─→ Filter projects by customerId
│       └─→ addManagerInfoSection(customerId)
│           ├─→ Gets assigned manager info
│           ├─→ Loads feedback timeline
│           └─→ Renders feedback form
↓
Customer fills feedback form
↓
submitFeedback(event) (dashboard.js)
├─→ getFromStorage(STORAGE_KEYS.customers) (storage.js)
├─→ Find customer by ID
├─→ customer.feedback.push({ message, date, unread: true })
├─→ saveToStorage(STORAGE_KEYS.customers) (storage.js)
└─→ Refresh timeline display
↓
Admin/Manager views customer
↓
viewCustomer(index) (customers.js)
├─→ Shows unread badge on feedback
├─→ Marks feedback as read
├─→ replyToFeedback() available for responses
└─→ feedback.responses.push({ from, message, date })
```

---

## 💡 KEY INSIGHTS

### **Most Called Functions:**
1. `getFromStorage()` - Used in every CRUD operation (51 times)
2. `getCurrentUser()` - Used for role checks (23 times)
3. `saveToStorage()` - Used in every save operation (18 times)
4. `closeModal()` - Used after every modal action (15 times)

### **Longest Functions (Candidates for refactoring):**
1. `showAddEstimate()` - 313 lines (generates complex form HTML)
2. `editEstimate()` - 315 lines (similar to showAddEstimate)
3. `exportData()` - 153 lines (generates multi-sheet Excel)
4. `loadDashboardData()` - 147 lines (complex role-based filtering)

### **Most Complex Module:**
**estimates.js** - 29 functions, 2060 lines
- Handles calculator, CRUD, revision tracking, Excel export
- Uses global state from state.js
- Depends on constants from constants.js

### **Cleanest Module:**
**storage.js** - 2 functions, 35 lines
- Pure abstraction layer
- No dependencies
- Used by all other modules

---

## 🔍 HOW TO USE THIS MAP

1. **Finding a Feature:** Use Ctrl+F to search for function name
2. **Understanding Flow:** Follow the call hierarchy arrows (→)
3. **Debugging:** Trace from entry point through all function calls
4. **Adding Features:** Identify which module and which function to extend
5. **Refactoring:** Use "Most Called Functions" to identify core dependencies

---

**Last Updated:** March 6, 2026  
**Maintained by:** Development Team  
**Version:** 1.0 (Post-Refactoring)
