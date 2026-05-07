# 🎨 InteriorCrew - SYSTEM ARCHITECTURE & FEATURE DIAGRAMS

**Generated:** March 27, 2026  
**Last Updated:** May 6, 2026  
**Version:** 2.1 (Multi-Device Sync + Manager Export + Full Backup)

---

## 📋 TABLE OF CONTENTS

1. [System Architecture](#system-architecture)
2. [Module Dependency Graph](#module-dependency-graph)
3. [Authentication Flow](#authentication-flow)
4. [Role-Based Feature Access](#role-based-feature-access)
5. [Estimation Calculator Flow](#estimation-calculator-flow)
6. [Customer Management Flow](#customer-management-flow)
7. [Manager & Project Flows](#manager--project-flows)
8. [Data Flow Diagram](#data-flow-diagram)
9. [Multi-Device Data Sync](#multi-device-data-sync)
10. [User Journey Maps](#user-journey-maps)
11. [Feature Algorithm Pseudocode](#feature-algorithm-pseudocode)

---

## 1. SYSTEM ARCHITECTURE

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         USER INTERFACE                          │
│                         (admin.html)                            │
│                 ┌─────────────┬─────────────┐                  │
│                 │  Login UI   │ Dashboard   │                  │
│                 │  Role Sel.  │  Navigation │                  │
│                 └─────────────┴─────────────┘                  │
└────────────────────────┬────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│                     APPLICATION LAYER                           │
│                    (JavaScript Modules)                         │
│                                                                 │
│  ┌───────────────────────────────────────────────────────────┐ │
│  │ CORE MODULES (No Dependencies)                            │ │
│  ├───────────┬──────────────┬──────────────┬────────────────┤ │
│  │ config.js │ constants.js │ storage.js   │ state.js       │ │
│  │ Users     │ Pricing DB   │ LocalStorage │ Global State   │ │
│  │ Keys      │ Rates        │ Abstraction  │ Variables      │ │
│  └───────────┴──────────────┴──────────────┴────────────────┘ │
│                                                                 │
│  ┌───────────────────────────────────────────────────────────┐ │
│  │ INFRASTRUCTURE MODULES (Depend on Core)                   │ │
│  ├───────────────┬──────────────────┬──────────────────────┤ │
│  │ auth.js       │ navigation.js    │ dashboard.js         │ │
│  │ Login/Logout  │ Page Routing     │ Stats & Activity     │ │
│  │ Permissions   │ Menu System      │ Customer Portal      │ │
│  └───────────────┴──────────────────┴──────────────────────┘ │
│                                                                 │
│  ┌───────────────────────────────────────────────────────────┐ │
│  │ BUSINESS LOGIC MODULES (Depend on Core + Infrastructure)  │ │
│  ├──────────────┬─────────────┬─────────────┬──────────────┤ │
│  │ estimates.js │ customers.js│ managers.js │ projects.js  │ │
│  │ Calculator   │ Customer    │ Manager     │ Project      │ │
│  │ CRUD         │ CRUD        │ CRUD        │ CRUD         │ │
│  │ Excel Export │ Feedback    │ Assignments │ Tracking     │ │
│  ├──────────────┴─────────────┴─────────────┴──────────────┤ │
│  │ CONTENT & DIRECTORY MODULES                               │ │
│  ├──────────────┬──────────────┬─────────────┬────────────┤ │
│  │ artisans.js  │artisan-      │ blogs.js    │ gallery.js │ │
│  │ Artisan CRUD │analytics.js  │ Blog CRUD   │ Gallery    │ │
│  │ Click Track  │ Analytics    │ Draft/Pub.  │ Album CRUD │ │
│  └──────────────┴──────────────┴─────────────┴────────────┘ │
│                                                                 │
│  ┌───────────────────────────────────────────────────────────┐ │
│  │ UTILITY MODULES                                            │ │
│  ├─────────────────┬─────────────────┬──────────────────────┤ │
│  │ settings.js     │ utils.js        │ init.js              │ │
│  │ Data Export     │ Modal/Sort      │ App Initialization   │ │
│  │ Configuration   │ Search          │ Session Restore      │ │
│  └─────────────────┴─────────────────┴──────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────┐
│                      DATA LAYER                                 │
│                 (Browser LocalStorage)                          │
│                                                                 │
│  ┌──────────────┬──────────────┬──────────────┬─────────────┐ │
│  │ estimates    │ customers    │ managers     │ projects    │ │
│  │ Array<Est>   │ Array<Cust>  │ Array<Mgr>   │ Array<Proj> │ │
│  └──────────────┴──────────────┴──────────────┴─────────────┘ │
│  ┌──────────────┬──────────────┬──────────────┬─────────────┐ │
│  │ feedback     │ deleted_cust │ artisans     │ blogs       │ │
│  │ Array<Feed>  │ Array<Cust>  │ Array<Art>   │ Array<Blog> │ │
│  └──────────────┴──────────────┴──────────────┴─────────────┘ │
│  ┌──────────────┬──────────────┬──────────────────────────────┐│
│  │ gallery      │ settings     │ session + admin_creds        ││
│  │ Array<Album> │ Object       │ loginDate / credentials      ││
│  └──────────────┴──────────────┴──────────────┴──────────────┘│
└─────────────────────────────────────────────────────────────────┘
```

---

## 2. MODULE DEPENDENCY GRAPH

```
                    ┌──────────────────┐
                    │   admin.html     │
                    │  (Entry Point)   │
                    └────────┬─────────┘
                             │ Loads in order ↓
        ┌────────────────────┴────────────────────┐
        │                                         │
        ▼                                         ▼
┌───────────────┐                       ┌─────────────────┐
│  CORE LAYER   │                       │  estimation-    │
│  (Level 1)    │                       │  template.js    │
├───────────────┤                       └─────────────────┘
│ config.js     │◄─────────────┐
│ constants.js  │              │
│ storage.js    │              │
│ state.js      │              │
└───────┬───────┘              │
        │ used by              │
        ▼                      │
┌───────────────────┐          │
│ INFRASTRUCTURE    │          │
│ LAYER (Level 2)   │          │
├───────────────────┤          │
│ auth.js           │──────────┘
│ navigation.js     │◄─────────┐
│ dashboard.js      │          │
└───────┬───────────┘          │
        │ used by              │
        │                      │
        ▼                      │
┌───────────────────┐          │
│ BUSINESS LOGIC    │          │
│ LAYER (Level 3)   │          │
├───────────────────┤          │
│ estimates.js      │──────────┤
│ customers.js      │          │
│ managers.js       │          │
│ projects.js       │          │
│ artisans.js       │          │
│ artisan-          │          │
│ analytics.js      │          │
│ blogs.js          │          │
│ gallery.js        │          │
└───────┬───────────┘          │
        │ used by              │
        ▼                      │
┌───────────────────┐          │
│ UTILITY LAYER     │          │
│ (Level 4)         │          │
├───────────────────┤          │
│ settings.js       │──────────┘
│ utils.js          │◄─────────┐
│ init.js           │          │
└───────────────────┘          │
        │ initializes          │
        └──────────────────────┘ (startup loop)


DEPENDENCY RULES:
═══════════════════════════════════════════════════════════════
→  Level 1 (Core)          : NO dependencies
→  Level 2 (Infrastructure): Depends on Level 1 only
→  Level 3 (Business)      : Depends on Levels 1 & 2
→  Level 4 (Utility)       : Depends on Levels 1, 2 & 3
═══════════════════════════════════════════════════════════════
```

---

## 3. AUTHENTICATION FLOW

### Login Process Flowchart

```
                        START
                          │
                          ▼
                ┌─────────────────────┐
                │  User Opens App     │
                │  (admin.html)       │
                └──────────┬──────────┘
                           │
                           ▼
                ┌─────────────────────┐
                │  Check Session      │
                │  (init.js)          │
                └──────────┬──────────┘
                           │
                ┌──────────┴──────────┐
                │                     │
         [YES]  ▼                     ▼  [NO]
    ┌────────────────────┐   ┌────────────────────┐
    │ Restore Session    │   │ Show Login Screen  │
    │ showDashboard()    │   │ Role Selection     │
    └────────┬───────────┘   └─────────┬──────────┘
             │                          │
             ├──────────────────────────┘
             │
             ▼
    ┌────────────────────┐
    │ User Selects Role  │
    ├────────────────────┤
    │ [1] Manager Portal │  ← Visible on screen
    │ [2] Customer Portal│  ← Visible on screen
    │ (Admin — hidden)   │  ← Access via secret
    └────────┬───────────┘     7-click logo trigger
             │
             ▼
    ┌────────────────────────────────┐
    │ Enter Credentials              │
    │ Username / Email               │
    │ Password                       │
    │ Security Code (Admin only)     │  ← TOTP — admin only
    └────────┬───────────────────────┘
             │
             ▼
    ┌────────────────────┐
    │ handleLogin()      │
    │ Validate Creds     │
    └────────┬───────────┘
             │
    ┌────────┴────────┐
    │                 │
    ▼                 ▼
[ADMIN]          [MANAGER]          [CUSTOMER]
    │                 │                  │
    ▼                 ▼                  ▼
Check USERS      Check managers DB  Check customers DB
+ TOTP code      getFromStorage()   getFromStorage()
(3-factor auth)  STORAGE_KEYS       STORAGE_KEYS
    │                 │                  │
    └─────────┬───────┴──────────────────┘
              │
              ▼ [Credentials Valid?]
      ┌───────┴───────┐
      │               │
[YES] ▼               ▼ [NO]
┌──────────────┐  ┌──────────────┐
│ Save Session │  │ Show Error   │
│ localStorage │  │ Message      │
│ isLoggedIn   │  │ "Invalid..." │
│ currentUser  │  └──────┬───────┘
└──────┬───────┘         │
       │                 │
       ▼                 │
┌──────────────┐         │
│showDashboard │         │
│   (user)     │         │
└──────┬───────┘         │
       │                 │
       ▼                 │
┌──────────────────────┐ │
│ configureSidebar     │ │
│ ForRole(user.role)   │ │
└──────┬───────────────┘ │
       │                 │
       ▼                 │
┌──────────────────────┐ │
│ loadDashboardData()  │ │
│ Role-based filtering │ │
└──────┬───────────────┘ │
       │                 │
       ▼                 ▼
    ┌──────────────────────┐
    │  USER IN DASHBOARD   │
    │  Ready to Work       │
    └──────────────────────┘
                │
                ▼
              [END]
```

### Logout Process

```
    User Clicks Logout
           │
           ▼
    ┌──────────────────┐
    │ Confirm Dialog?  │
    └────┬──────┬──────┘
         │      │
     [NO]│      │[YES]
         │      ▼
         │  ┌──────────────────┐
         │  │ Clear Session    │
         │  │ localStorage     │
         │  │ - isLoggedIn     │
         │  │ - currentUser    │
         │  └────────┬─────────┘
         │           │
         │           ▼
         │  ┌──────────────────┐
         │  │ Reset UI         │
         │  │ - Clear tables   │
         │  │ - Reset stats    │
         │  │ - Clear forms    │
         │  └────────┬─────────┘
         │           │
         │           ▼
         │  ┌──────────────────┐
         │  │ Hide Dashboard   │
         │  │ Show Login       │
         │  │ Show Role Select │
         │  └────────┬─────────┘
         │           │
         │           ▼
         └──────►[Logout Done]
```

---

## 4. ROLE-BASED FEATURE ACCESS

### Permission Matrix

```
┌─────────────────────┬───────┬─────────┬──────────┐
│      FEATURE        │ ADMIN │ MANAGER │ CUSTOMER │
├─────────────────────┼───────┼─────────┼──────────┤
│ Dashboard           │  ✓    │   ✓     │    ✓     │
│ View Own Stats      │  ✓    │   ✓     │    ✓     │
│ View All Stats      │  ✓    │   ✗     │    ✗     │
├─────────────────────┼───────┼─────────┼──────────┤
│ Estimates           │  ✓    │   ✓     │    ✓     │
│ Create Estimate     │  ✓    │   ✓     │    ✗     │
│ Edit Estimate       │  ✓    │   ✓     │    ✗     │
│ Delete Estimate     │  ✓    │   ✓     │    ✗     │
│ View Own Estimates  │  ✓    │   ✓     │    ✓     │
│ View All Estimates  │  ✓    │   ✗     │    ✗     │
│ Download Excel      │  ✓    │   ✓     │    ✓     │
├─────────────────────┼───────┼─────────┼──────────┤
│ Customers           │  ✓    │   ✓     │    ✗     │
│ Add Customer        │  ✓    │   ✓     │    ✗     │
│ Edit Customer       │  ✓    │   ✓     │    ✗     │
│ Delete Customer     │  ✓    │   ✓     │    ✗     │
│ View Assigned Only  │  ✗    │   ✓     │    ✗     │
│ View All Customers  │  ✓    │   ✗     │    ✗     │
│ Reply to Feedback   │  ✓    │   ✓     │    ✗     │
├─────────────────────┼───────┼─────────┼──────────┤
│ Managers            │  ✓    │   ✗     │    ✗     │
│ Add Manager         │  ✓    │   ✗     │    ✗     │
│ Edit Manager        │  ✓    │   ✗     │    ✗     │
│ Delete Manager      │  ✓    │   ✗     │    ✗     │
├─────────────────────┼───────┼─────────┼──────────┤
│ Projects            │  ✓    │   ✓     │    ✓     │
│ Add Project         │  ✓    │   ✓     │    ✗     │
│ Delete Project      │  ✓    │   ✗     │    ✗     │
│ View Own Projects   │  ✓    │   ✓     │    ✓     │
│ View All Projects   │  ✓    │   ✗     │    ✗     │
├─────────────────────┼───────┼─────────┼──────────┤
│ Settings            │  ✓    │   ✓*    │    ✗     │
│ Export My Data JSON │  ✓    │   ✓     │    ✗     │  ← Manager scope only
│ Full Backup/Restore │  ✓    │   ✗     │    ✗     │
│ Merge Import        │  ✓    │   ✗     │    ✗     │
│ Excel Report Export │  ✓    │   ✗     │    ✗     │
│ Clear Data          │  ✓    │   ✗     │    ✗     │
│ Pricing Config      │  ✓    │   ✗     │    ✗     │
│ Change Admin Creds  │  ✓    │   ✗     │    ✗     │
├─────────────────────┼───────┼─────────┼──────────┤
│ Artisan Directory   │  ✓    │   ✗     │    ✗     │
│ Blog Management     │  ✓    │   ✗     │    ✗     │
│ Gallery Management  │  ✓    │   ✗     │    ✗     │
├─────────────────────┼───────┼─────────┼──────────┤
│ Customer Portal     │  ✗    │   ✗     │    ✓     │
│ View Manager Info   │  ✗    │   ✗     │    ✓     │
│ Send Feedback       │  ✗    │   ✗     │    ✓     │
│ Download All Ests   │  ✗    │   ✗     │    ✓     │
└─────────────────────┴───────┴─────────┴──────────┘
```

### Navigation Menu by Role

```
┌─────────────────────────────────────────────────────────┐
│                    ADMIN MENU                           │
├─────────────────────────────────────────────────────────┤
│ 📊 Dashboard                                            │
│ 📋 Estimates                                            │
│ 👥 Customers                                            │
│ 👨‍💼 Managers         ← ADMIN ONLY                       │
│ 📁 Projects                                             │
│ ⚙️  Settings           ← ADMIN ONLY                    │
│ 🧑‍🎨 Artisan Directory  ← ADMIN ONLY                    │
│ 📝 Blog Management   ← ADMIN ONLY                      │
│ 🖼️  Gallery           ← ADMIN ONLY                     │
└─────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│                   MANAGER MENU                          │
├─────────────────────────────────────────────────────────┤
│ 📊 Dashboard        (Assigned customers only)           │
│ 📋 Estimates        (Assigned customers only)           │
│ 👥 Customers        (Assigned customers only)           │
│ 📁 Projects         (Assigned customers only)           │
│ ⚙️  Settings         (Export My Data only) ← NEW        │
└─────────────────────────────────────────────────────────┘

  * Manager Settings page shows ONLY the "Export My Data"
    banner. All admin sections (pricing, backup, credentials,
    data management) are hidden via .settings-admin-only class.

┌─────────────────────────────────────────────────────────┐
│                  CUSTOMER MENU                          │
├─────────────────────────────────────────────────────────┤
│ 📊 Dashboard        (Manager info + Feedback)           │
│ 📋 Estimates        (Own estimates, read-only)          │
└─────────────────────────────────────────────────────────┘
```

---

## 5. ESTIMATION CALCULATOR FLOW

### Complete Estimation Process

```
                        START
                          │
                          ▼
            ┌──────────────────────────┐
            │ User: Admin/Manager      │
            │ Clicks "New Estimate"    │
            └─────────┬────────────────┘
                      │
                      ▼
            ┌──────────────────────────┐
            │ showAddEstimate()        │
            │ - Reset products[]       │
            │ - Load customers list    │
            │ - Show modal form        │
            └─────────┬────────────────┘
                      │
                      ▼
            ┌──────────────────────────┐
            │ User Selects Customer    │
            │ from dropdown            │
            └─────────┬────────────────┘
                      │
                      ▼
            ┌──────────────────────────┐
            │ fillCustomerDetails()    │
            │ - Auto-fill email/phone  │
            └─────────┬────────────────┘
                      │
                      ▼
            ┌──────────────────────────┐
            │checkExistingEstimates()  │
            │ Has estimates already?   │
            └─────────┬────────────────┘
                      │
            ┌─────────┴─────────┐
            │                   │
     [YES]  ▼                   ▼  [NO - First Estimate]
┌──────────────────┐    ┌──────────────────┐
│ Show Decision    │    │ Show Calculator  │
│ Modal            │    │ Form             │
├──────────────────┤    └────────┬─────────┘
│[1] Add to Exist. │             │
│[2] New Revision  │             │
└────┬────────┬────┘             │
     │        │                  │
     │        └──────────────────┘
     │                           │
     ▼                           ▼
   ┌──────────────────────────────────┐
   │    PRODUCT CALCULATOR FORM       │
   ├──────────────────────────────────┤
   │                                  │
   │ 1. Room Name: [___________]      │
   │                                  │
   │ 2. Product Type: [Dropdown▼]     │
   │    - Wardrobe                    │
   │    - Kitchen                     │
   │    - TV Unit                     │
   │    - Crockery Unit               │
   │    - Vanity                      │
   │    - Granite (Manual Mode)       │
   │    - Tiles (Manual Mode)         │
   │                                  │
   │ ┌──────────────────────────────┐ │
   │ │ MATERIAL SELECTION           │ │
   │ ├──────────────────────────────┤ │
   │ │ Plywood Type:                │ │
   │ │ [MR] [HDHMR] [BWR] [Marine]  │ │
   │ │                              │ │
   │ │ Laminate Type:               │ │
   │ │ [Matte] [Gloss] [Acrylic]    │ │
   │ │                              │ │
   │ │ Hardware:                    │ │
   │ │ [Economy] [Standard] [Prem]  │ │
   │ │                              │ │
   │ │ Accessories:                 │ │
   │ │ [None] [Basic] [Premium]     │ │
   │ └──────────────────────────────┘ │
   │                                  │
   │ 3. Dimensions:                   │
   │    Length:  [____] ft            │
   │    Breadth: [____] ft            │
   │    Height:  [____] ft            │
   │                                  │
   │ 4. Quantity: [____] (optional)   │
   │                                  │
   │ ☐ Manual Rate/Qty Mode           │
   │   (for Granite/Tiles)            │
   │                                  │
   └──────────┬───────────────────────┘
              │
              ▼
   ┌──────────────────────────────────┐
   │ calculateProductCost()           │
   ├──────────────────────────────────┤
   │ IF Manual Mode:                  │
   │    cost = rate × qty             │
   │ ELSE:                            │
   │    area = L × B × H              │
   │    baseRate = COMBINATION_RATES  │
   │               [plywood][laminate]│
   │    hardwareRate = HARDWARE_RATES │
   │    accessoryCost = ACCESSORIES   │
   │                                  │
   │    perSqFt = baseRate +          │
   │              hardwareRate        │
   │    totalCost = (area × perSqFt × │
   │                quantity) +       │
   │                accessoryCost     │
   └──────────┬───────────────────────┘
              │
              ▼
   ┌──────────────────────────────────┐
   │ Display Calculated Cost          │
   │ "Total: ₹45,000"                 │
   └──────────┬───────────────────────┘
              │
              ▼
   ┌──────────────────────────────────┐
   │ User Clicks "Add Product"        │
   └──────────┬───────────────────────┘
              │
              ▼
   ┌──────────────────────────────────┐
   │ addProductToEstimate()           │
   │ - Create product object          │
   │ - Push to estimationProducts[]   │
   │ - renderEstimationProducts()     │
   └──────────┬───────────────────────┘
              │
              ▼
   ┌──────────────────────────────────┐
   │ Products List Display            │
   ├──────────────────────────────────┤
   │ [1] Wardrobe - ₹45,000  [✏️][🗑️]  │
   │ [2] Kitchen  - ₹78,000  [✏️][🗑️]  │
   │                                  │
   │ Grand Total: ₹123,000            │
   └──────────┬───────────────────────┘
              │
       ┌──────┴──────┐
       │             │
       ▼             ▼
  [Add More]    [Save Estimate]
       │             │
       └──────┬──────┘
              │
              ▼
   ┌──────────────────────────────────┐
   │ saveEstimate(event)              │
   │ - Get all products               │
   │ - Calculate grand total          │
   │ - Add estimate to storage        │
   │ - Assign revision number         │
   └──────────┬───────────────────────┘
              │
              ▼
   ┌──────────────────────────────────┐
   │ Close Modal                      │
   │ loadEstimates() - Refresh list   │
   └──────────┬───────────────────────┘
              │
              ▼
         [ESTIMATE SAVED]
              │
              ▼
            [END]
```

### Estimate Revision Flow

```
Customer with Existing Estimates
         │
         ▼
┌────────────────────┐
│ Decision Modal     │
├────────────────────┤
│ This customer has  │
│ 2 existing ests.   │
│                    │
│ [Add to Existing]  │←─── Opens last estimate in edit mode
│                    │     + Can add/edit/remove products
│ [New Revision]     │←─── Creates new estimate
│                    │     + Rev 2, Rev 3, etc.
└────────────────────┘
         │
    ┌────┴────┐
    │         │
    ▼         ▼
[Append]  [New Rev]
    │         │
    ▼         │
editEstimate  │
    │         │
    └────┬────┘
         │
         ▼
  New/Updated EST
```

---

## 6. CUSTOMER MANAGEMENT FLOW

### CRUD Operations

```
                  CUSTOMER MODULE
                        │
        ┌───────────────┼───────────────┐
        │               │               │
        ▼               ▼               ▼
     CREATE           READ           UPDATE          DELETE
        │               │               │               │
        ▼               ▼               ▼               ▼
┌───────────────┐ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐
│showAddCustomer│ │viewCustomer  │ │editCustomer  │ │deleteCustomer│
│               │ │              │ │              │ │              │
│ Form Fields:  │ │ Shows:       │ │ Pre-fills:   │ │ Confirms:    │
│ - Name        │ │ - Details    │ │ - All fields │ │ - Are you    │
│ - Email       │ │ - Manager    │ │ - Date conv. │ │   sure?      │
│ - Phone       │ │ - Estimates  │ │              │ │              │
│ - Manager     │ │ - Feedback   │ │ Updates:     │ │ Action:      │
│ - Project     │ │              │ │ - Same obj   │ │ - Archive to │
│ - Status      │ │ Actions:     │ │ - Status =   │ │   deleted    │
│ - Flat No     │ │ - Reply      │ │   Completed? │ │ - Timestamp  │
│ - Address     │ │ - Close      │ │   → Add date │ │ - Refresh    │
│               │ │              │ │              │ │              │
│ Validations:  │ │              │ │              │ │              │
│ - Email uniq  │ │              │ │              │ │              │
│ - Required    │ │              │ │              │ │              │
└───────┬───────┘ └──────┬───────┘ └──────┬───────┘ └──────┬───────┘
        │                │                │                │
        ▼                │                │                │
┌───────────────┐        │                │                │
│saveCustomer() │        │                │                │
│               │        │                │                │
│ Creates obj:  │        │                │                │
│ {             │        │                │                │
│   id: time    │        │                │                │
│   name        │        │                │                │
│   email       │        │                │                │
│   phone       │        │                │                │
│   managerId   │        │                │                │
│   project     │        │                │                │
│   status      │        │                │                │
│   password    │        │                │                │
│   feedback[]  │        │                │                │
│ }             │        │                │                │
└───────┬───────┘        │                │                │
        │                │                │                │
        ▼                ▼                ▼                ▼
    ┌─────────────────────────────────────────────────────┐
    │          saveToStorage(customers)                   │
    │          closeModal()                               │
    │          loadCustomers() - Refresh                  │
    └─────────────────────────────────────────────────────┘
```

### Customer Feedback System

```
                  CUSTOMER PORTAL
                        │
                        ▼
          ┌─────────────────────────┐
          │ Customer Logs In        │
          │ Dashboard Loads         │
          └─────────┬───────────────┘
                    │
                    ▼
          ┌─────────────────────────┐
          │addManagerInfoSection()  │
          │ Displays:               │
          │ - Welcome Banner        │
          │ - Manager Info Card     │
          │ - Quick Actions         │
          │ - Feedback Form         │
          │ - Communication History │
          └─────────┬───────────────┘
                    │
        ┌───────────┴───────────┐
        │                       │
        ▼                       ▼
┌──────────────┐      ┌─────────────────┐
│Send Feedback │      │View History     │
└──────┬───────┘      └─────────────────┘
       │
       ▼
┌──────────────────────┐
│submitFeedback(event) │
│                      │
│ Creates:             │
│ {                    │
│   id: timestamp      │
│   customerId         │
│   customerName       │
│   managerId          │
│   message            │
│   date               │
│   read: false        │
│   responses: []      │
│ }                    │
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│ Save to feedback[]   │
│ in localStorage      │
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│ Show in Timeline:    │
├──────────────────────┤
│ ● You (Customer)     │
│   Message text...    │
│   └─ Waiting...      │
└──────────────────────┘
       │
       ▼
  [Manager/Admin Views]
       │
       ▼
┌──────────────────────┐
│ viewCustomer(index)  │
│ Shows unread badge   │
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│replyToFeedback(idx)  │
│                      │
│ Adds to responses:   │
│ {                    │
│   message            │
│   responderRole      │
│   date               │
│ }                    │
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│ Customer sees reply: │
├──────────────────────┤
│ ● You                │
│   Original msg...    │
│   └─ ✓ Admin Reply   │
│      Response text...│
└──────────────────────┘
```

---

## 7. MANAGER & PROJECT FLOWS

### Manager Management (Admin Only)

```
           ADMIN USER
               │
               ▼
    ┌──────────────────┐
    │ Managers Module  │
    └────────┬─────────┘
             │
    ┌────────┴────────┐
    │                 │
    ▼                 ▼
  CREATE            VIEW
    │                 │
    ▼                 │
┌──────────────┐      │
│showAddManager│      │
│              │      │
│ Form:        │      │
│ - Name       │      │
│ - Username   │      │
│ - Password   │      │
│ - Email      │      │
│ - Phone      │      │
│              │      │
│ Validation:  │      │
│ - Username   │      │
│   unique     │      │
│ - Email uniq │      │
└──────┬───────┘      │
       │              │
       ▼              │
┌──────────────┐      │
│saveManager() │      │
│              │      │
│ obj:         │      │
│ {            │      │
│   id         │      │
│   name       │      │
│   username   │      │
│   password   │      │
│   email      │      │
│   phone      │      │
│   createdAt  │      │
│ }            │      │
└──────┬───────┘      │
       │              │
       ▼              ▼
    ┌──────────────────┐
    │ loadManagers()   │
    │                  │
    │ Table Columns:   │
    │ - ID             │
    │ - Name           │
    │ - Username       │
    │ - Email          │
    │ - Phone          │
    │ - Customers (N)  │←── Counts assigned
    │ - Actions        │
    └──────────────────┘
```

### Project Management

```
              ANY ROLE
                 │
                 ▼
      ┌──────────────────┐
      │ Projects Module  │
      └────────┬─────────┘
               │
      ┌────────┴────────┐
      │                 │
      ▼                 ▼
   CREATE             VIEW
      │                 │
      ▼                 ▼
┌───────────────┐  ┌────────────────┐
│showAddProject │  │ loadProjects() │
│               │  │                │
│ Form:         │  │ Role Filter:   │
│ - Name        │  │                │
│ - Customer    │  │ [ADMIN]        │
│ - Location    │  │  → All         │
│ - Budget      │  │                │
│ - Status      │  │ [MANAGER]      │
│               │  │  → Assigned    │
│               │  │    customers   │
│               │  │                │
│               │  │ [CUSTOMER]     │
│               │  │  → Own only    │
│               │  │                │
│               │  │ Display:       │
│               │  │ ┌────────────┐ │
│               │  │ │Project Card│ │
│               │  │ │ - Name     │ │
│               │  │ │ - Customer │ │
│               │  │ │ - Location │ │
│               │  │ │ - Budget   │ │
│               │  │ │ - Status   │ │
│               │  │ │ - Actions  │ │
│               │  │ └────────────┘ │
└───────┬───────┘  └────────────────┘
        │
        ▼
┌───────────────┐
│saveProject()  │
│               │
│ obj:          │
│ {             │
│   id          │
│   name        │
│   customer    │
│   location    │
│   budget      │
│   status      │
│   createdAt   │
│ }             │
└───────┬───────┘
        │
        ▼
   ┌─────────┐
   │ Storage │
   └─────────┘
```

---

## 8. DATA FLOW DIAGRAM

### Data Flow Through Application

```
┌─────────────────────────────────────────────────────────────┐
│                       USER ACTIONS                          │
│                                                             │
│  [Login] [Create] [Read] [Update] [Delete] [Export]        │
└────────────┬────────────────────────────────────────────────┘
             │
             ▼
┌─────────────────────────────────────────────────────────────┐
│               UI LAYER (admin.html + CSS)                   │
│                                                             │
│  Button Clicks → Function Calls → Modals → Forms            │
└────────────┬────────────────────────────────────────────────┘
             │
             ▼
┌─────────────────────────────────────────────────────────────┐
│                  BUSINESS LOGIC LAYER                       │
│                   (JavaScript Modules)                      │
│                                                             │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐   │
│  │estimates │→ │customers │→ │managers  │→ │projects  │   │
│  │  .js     │  │  .js     │  │  .js     │  │  .js     │   │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬─────┘   │
│       │             │              │             │          │
│       └─────────────┴──────────────┴─────────────┘          │
│                          │                                  │
│                          ▼                                  │
│              ┌───────────────────────┐                      │
│              │ VALIDATION & LOGIC    │                      │
│              │ - Check permissions   │                      │
│              │ - Validate data       │                      │
│              │ - Calculate costs     │                      │
│              │ - Apply filters       │                      │
│              └───────────┬───────────┘                      │
└──────────────────────────┼──────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────┐
│                    STORAGE LAYER                            │
│                     (storage.js)                            │
│                                                             │
│         ┌─────────────────┬─────────────────┐              │
│         │                 │                 │              │
│         ▼                 ▼                 ▼              │
│  getFromStorage()  saveToStorage()   clearStorage()        │
│         │                 │                 │              │
│         └─────────────────┴─────────────────┘              │
│                          │                                 │
└──────────────────────────┼─────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────┐
│                  PERSISTENCE LAYER                          │
│                 (Browser LocalStorage)                      │
│                                                             │
│  interiorcrew_estimates     →  Array of estimate objects         │
│  interiorcrew_customers     →  Array of customer objects         │
│  interiorcrew_managers      →  Array of manager objects          │
│  interiorcrew_projects      →  Array of project objects          │
│  interiorcrew_feedback      →  Array of feedback objects         │
│  interiorcrew_deleted_cust  →  Array of deleted customers        │
│  interiorcrew_artisans      →  Array of artisan objects          │
│  interiorcrew_blogs         →  Array of blog objects             │
│  interiorcrew_gallery       →  Array of album objects            │
│  interiorcrew_settings      →  Settings object                   │
│  interiorcrew_admin_logged_in →  Boolean                         │
│  interiorcrew_current_user  →  User object                       │
│  interiorcrew_admin_creds   →  Encrypted admin credentials       │
│  interiorcrew_login_date    →  Date string (daily expiry check)  │
│                                                             │
│  └─────────────► Persists across browser sessions          │
└─────────────────────────────────────────────────────────────┘
```

### Data Transformation Pipeline

```
RAW INPUT                PROCESSING              OUTPUT
────────────────────────────────────────────────────────

User fills form    →    Validation         →    Form data object
  - Name                - Required?              {name, email...}
  - Email               - Format OK?                  │
  - Phone               - Unique?                     ▼
                                               Database object
                        Enrichment         →    {
                        - Add ID                  id: timestamp,
                        - Add dates               createdAt: now,
                        - Add defaults            ...fields
                              │                 }
                              ▼                      │
                        Role Filter        →         ▼
                        - Admin → all          Storage array
                        - Manager → assign     [obj1, obj2, obj3]
                        - Customer → own            │
                              │                     ▼
                              ▼                Save to localStorage
                        Display               key: 'interiorcrew_customers'
                        - Render HTML         value: JSON.stringify()
                        - Format dates             │
                        - Add actions              ▼
                              │                Browser stores
                              ▼                permanently
                        UI Updates         →   until cleared
                        - Table rows
                        - Stats cards
                        - Recent activity
```

---

## 9. MULTI-DEVICE DATA SYNC

### Overview

Since the app runs on browser `localStorage`, each device is isolated.
Two complementary tools bridge this gap:

```
┌─────────────────────────────────────────────────────────────────┐
│              DATA SYNC TOOLS (settings.js)                      │
├──────────────────────────┬──────────────────────────────────────┤
│   MANAGER-MERGE EXPORT   │        ADMIN FULL BACKUP             │
│  exportDataJSON()        │      exportFullBackup()              │
│  mergeImportData()       │      restoreFullBackup()             │
├──────────────────────────┼──────────────────────────────────────┤
│ Purpose: sync manager    │ Purpose: move entire admin system    │
│ changes → admin device   │ to new browser / device / backup     │
│                          │                                      │
│ Scope: estimates +       │ Scope: ALL keys — estimates,         │
│ customers + managers     │ customers, managers, pricingConfig,  │
│ for that manager only    │ artisans, blogs, gallery, etc.       │
│                          │                                      │
│ On import: smart merge   │ On restore: full overwrite           │
│ (never overwrites admin) │ (double confirmation required)       │
└──────────────────────────┴──────────────────────────────────────┘
```

### Merge Import Flow (Manager → Admin)

```
  MANAGER DEVICE                           ADMIN DEVICE
  ─────────────                           ─────────────

  Settings → Export My Data
       │
       ▼
  exportDataJSON()
  ┌─────────────────────┐
  │ Scope: manager only │
  │ - My customers      │
  │ - Their estimates   │
  │   (all revisions,   │
  │    all statuses)    │
  │   + products[]      │
  │   + payments[]      │
  │   + lastModified    │
  │ - My manager record │
  └────────┬────────────┘
           │  JSON file
           │  (WhatsApp / Email / Drive)
           ▼
                              Admin receives file
                                     │
                                     ▼
                              Settings → Merge Import
                                     │
                                     ▼
                              mergeImportData(event)
                              ┌──────────────────────┐
                              │ For each estimate:   │
                              │                      │
                              │ NEW id?              │
                              │  → INSERT as-is      │
                              │                      │
                              │ EXISTING id?         │
                              │  Step 1: payments    │
                              │   union by pay.id    │
                              │   (additive, never   │
                              │    delete)           │
                              │  Step 2: fields      │
                              │   incoming.lastMod   │
                              │   > local.lastMod?   │
                              │   → UPDATE fields    │
                              │   else KEEP local    │
                              │                      │
                              │ CUSTOMERS → insert   │
                              │  only (new records)  │
                              │ MANAGERS  → insert   │
                              │  only (never overwr) │
                              └──────────────────────┘
                                     │
                                     ▼
                              Result modal:
                              ┌──────────────────────┐
                              │ New Estimates        │
                              │ Estimates Updated    │
                              │ Already Up-to-date   │
                              │ Payments Merged      │
                              │ Customers Added      │
                              │ Managers Added       │
                              └──────────────────────┘
```

### lastModified Stamp — Where It's Set

```
Every estimate save point now stamps lastModified = new Date().toISOString()

┌─────────────────────────────┬──────────────────────────────┐
│ Function                    │ Trigger                      │
├─────────────────────────────┼──────────────────────────────┤
│ _wizSave()                  │ New estimate via wizard      │
│ saveEstimate()              │ New estimate via old form    │
│ _wizUpdate()                │ Edit estimate via wizard     │
│ updateEstimate()            │ Edit via old form            │
│ _submitPaymentEntry()       │ New payment recorded         │
│ deletePaymentEntry()        │ Payment deleted              │
│ editProductFromView()       │ Product dimension/mat edit   │
│ removeProductFromView()     │ Product removed from est.    │
│ updateEstimateStatus()      │ Status change (approve etc.) │
│ updatePaymentEntry()        │ Payment record edited        │
└─────────────────────────────┴──────────────────────────────┘

The merge uses lastModified to decide which version wins:
  incomingTs > localTs   → incoming overwrites local fields
  localTs === 0 (unset)  → incoming always accepted
  localTs > incomingTs   → local kept (admin edited more recently)
```

### Full Backup / Restore Flow

```
  EXPORT (exportFullBackup)           RESTORE (restoreFullBackup)
  ──────────────────────────          ────────────────────────────

  Admin only (role check)             Admin only (implicit —
       │                              only admin can reach
       ▼                              Data Management section)
  Reads ALL STORAGE_KEYS:                  │
  estimates, customers,               File input → FileReader
  deletedCustomers, managers,              │
  projects, settings,                 Parse JSON
  pricingConfig, artisans,                 │
  artisanClicks, blogs,               Validate backupVersion
  gallery, feedback,                  field exists
  popupImage                               │
       │                              Show what's in backup:
  Excludes (security):                - exportedAt date
  isLoggedIn, currentUser,            - record counts
  loginDate, adminCreds                    │
       │                              Double confirm dialog
  JSON blob download                       │
  InteriorCrew-FullBackup-                 ▼
  {timestamp}.json               saveToStorage() for each key
                                           │
  Alert shows record counts          location.reload()
```

---

## 10. USER JOURNEY MAPS

### Journey 1: Admin Creates Estimate

```
GOAL: Create a new estimate for a customer with 2 products

┌─────┬──────────────────────────────────────────────────────────┐
│STEP │ ACTION                                                   │
├─────┼──────────────────────────────────────────────────────────┤
│ 1   │ Login as admin via secret access method                │
│     │ → Dashboard appears with full admin menu               │
├─────┼──────────────────────────────────────────────────────────┤
│ 2   │ Click "Estimates" in sidebar                            │
│     │ → Estimates page loads with table                        │
├─────┼──────────────────────────────────────────────────────────┤
│ 3   │ Click "New Estimate" button                             │
│     │ → Modal opens with calculator form                       │
├─────┼──────────────────────────────────────────────────────────┤
│ 4   │ Select customer from dropdown                           │
│     │ → Email/phone auto-fills                                 │
│     │ → Checks for existing estimates                          │
├─────┼──────────────────────────────────────────────────────────┤
│ 5   │ Fill Product 1:                                         │
│     │ - Room: "Master Bedroom"                                 │
│     │ - Type: "Wardrobe"                                       │
│     │ - Plywood: "BWR Grade"                                   │
│     │ - Laminate: "Acrylic"                                    │
│     │ - Hardware: "Premium"                                    │
│     │ - Accessories: "Premium (Tandem + Organizer)"            │
│     │ - Dimensions: L=10, B=8, H=9 ft                          │
│     │ - Quantity: 1                                            │
│     │ → Cost calculates: ₹45,000                               │
├─────┼──────────────────────────────────────────────────────────┤
│ 6   │ Click "Add Product"                                     │
│     │ → Product appears in list below                          │
│     │ → Form clears for next product                           │
├─────┼──────────────────────────────────────────────────────────┤
│ 7   │ Fill Product 2:                                         │
│     │ - Room: "Kitchen"                                        │
│     │ - Type: "Kitchen"                                        │
│     │ - [Similar selections...]                                │
│     │ → Cost calculates: ₹78,000                               │
├─────┼──────────────────────────────────────────────────────────┤
│ 8   │ Click "Add Product"                                     │
│     │ → Second product added                                   │
│     │ → Grand Total: ₹123,000                                  │
├─────┼──────────────────────────────────────────────────────────┤
│ 9   │ Select Status: "Pending"                                │
│     │ Add Notes: "Initial estimate for approval"               │
├─────┼──────────────────────────────────────────────────────────┤
│ 10  │ Click "Save Estimate"                                   │
│     │ → Saves to localStorage                                  │
│     │ → Modal closes                                           │
│     │ → Table refreshes with new estimate                      │
├─────┼──────────────────────────────────────────────────────────┤
│ 11  │ Success! Estimate #EST001 created                       │
│     │ → Appears in Active Estimates section                    │
│     │ → Dashboard stats update (+1 estimate)                   │
└─────┴──────────────────────────────────────────────────────────┘

TIME: ~3-5 minutes
CLICKS: 12 actions
RESULT: Estimate saved with 2 products, total ₹123,000
```

### Journey 2: Customer Views Feedback

```
GOAL: Customer logs in to check feedback responses

┌─────┬──────────────────────────────────────────────────────────┐
│STEP │ ACTION                                                   │
├─────┼──────────────────────────────────────────────────────────┤
│ 1   │ Open application                                        │
│     │ → Role selection screen appears                          │
├─────┼──────────────────────────────────────────────────────────┤
│ 2   │ Click "Customer Login"                                  │
│     │ → Shows login form                                       │
├─────┼──────────────────────────────────────────────────────────┤
│ 3   │ Enter email & password                                  │
│     │ Click "Login"                                            │
│     │ → Validates against customer database                    │
├─────┼──────────────────────────────────────────────────────────┤
│ 4   │ Dashboard loads with customer portal                    │
│     │ → Welcome banner shows name & project                    │
│     │ → Quick Actions panel                                    │
│     │ → Manager Info card displays                             │
│     │ → Communication Center appears                           │
├─────┼──────────────────────────────────────────────────────────┤
│ 5   │ Scroll to "Communication History"                       │
│     │ → Sees timeline:                                         │
│     │   ● You (2 days ago)                                     │
│     │     "When will work start?"                              │
│     │     └─ ✓ Manager Response (1 day ago)                    │
│     │        "We'll start next Monday"                         │
├─────┼──────────────────────────────────────────────────────────┤
│ 6   │ Reads manager response                                  │
│     │ → Satisfied with answer                                  │
├─────┼──────────────────────────────────────────────────────────┤
│ 7   │ Wants to ask follow-up                                  │
│     │ → Scrolls to "Send New Message" form                     │
├─────┼──────────────────────────────────────────────────────────┤
│ 8   │ Types: "Thank you! What time on Monday?"                │
│     │ Click "Send Message"                                     │
│     │ → Saves to feedback array                                │
│     │ → Shows success message                                  │
│     │ → Timeline refreshes with new message                    │
├─────┼──────────────────────────────────────────────────────────┤
│ 9   │ New message appears in timeline:                        │
│     │   ● You (Just now)                                       │
│     │     "Thank you! What time on Monday?"                    │
│     │     └─ Waiting for response...                           │
├─────┼──────────────────────────────────────────────────────────┤
│ 10  │ Success! Message sent to manager                        │
│     │ → Manager will see unread badge                          │
└─────┴──────────────────────────────────────────────────────────┘

TIME: ~2 minutes
CLICKS: 5 actions
RESULT: Feedback sent, waiting for manager reply
```

### Journey 3: Manager Reviews Assigned Customers

```
GOAL: Manager checks assigned customers and replies to feedback

┌─────┬──────────────────────────────────────────────────────────┐
│STEP │ ACTION                                                   │
├─────┼──────────────────────────────────────────────────────────┤
│ 1   │ Login as manager                                        │
│     │ → Dashboard shows only assigned customer data            │
├─────┼──────────────────────────────────────────────────────────┤
│ 2   │ Dashboard stats show:                                   │
│     │ - 5 Estimates (assigned customers only)                  │
│     │ - 3 Customers (assigned to this manager)                 │
│     │ - 2 Active Projects                                      │
├─────┼──────────────────────────────────────────────────────────┤
│ 3   │ Click "Customers" in sidebar                            │
│     │ → Customers page loads                                   │
│     │ → Shows only 3 assigned customers                        │
├─────┼──────────────────────────────────────────────────────────┤
│ 4   │ Notice "Rajesh Kumar" has (2 unread) badge              │
│     │ → Click View (👁️) icon                                    │
├─────┼──────────────────────────────────────────────────────────┤
│ 5   │ Customer details modal opens                            │
│     │ → Shows customer info                                    │
│     │ → Shows 3 estimates for this customer                    │
│     │ → Shows "Feedback Timeline"                              │
├─────┼──────────────────────────────────────────────────────────┤
│ 6   │ Scroll to feedback section                              │
│     │ → Sees 2 unread messages:                                │
│     │   [1] "When will work start?" (2 days ago)               │
│     │   [2] "Thank you! What time on Monday?" (Just now)       │
├─────┼──────────────────────────────────────────────────────────┤
│ 7   │ Click "Reply" button on message [2]                     │
│     │ → Reply text area appears                                │
├─────┼──────────────────────────────────────────────────────────┤
│ 8   │ Types: "We'll arrive at 9 AM on Monday. Our team will   │
│     │        contact you the day before."                      │
│     │ Click "Send Reply"                                       │
│     │ → Saves to feedback.responses array                      │
│     │ → Marks feedback as read                                 │
├─────┼──────────────────────────────────────────────────────────┤
│ 9   │ Reply appears in timeline:                              │
│     │   ● Customer: "Thank you! What time..."                  │
│     │     └─ ✓ Your Response (Just now)                        │
│     │        "We'll arrive at 9 AM..."                         │
├─────┼──────────────────────────────────────────────────────────┤
│ 10  │ Success! Customer can now see the response              │
│     │ → Unread badge removed from customer list                │
└─────┴──────────────────────────────────────────────────────────┘

TIME: ~2-3 minutes
CLICKS: 7 actions
RESULT: Feedback replied, customer notified
```

---

## 11. FEATURE ALGORITHM PSEUDOCODE

### Algorithm 1: Estimation Cost Calculator

```python
FUNCTION calculateProductCost():
    # INPUT: Form fields (plywood, laminate, dimensions, etc.)
    # OUTPUT: Total cost in rupees
    
    # 1. Get user selections
    plywoodType = getSelectedTile('plywood')
    laminateType = getSelectedTile('laminate')
    hardwareType = getSelected('hardware')
    accessoryType = getSelected('accessories')
    
    # 2. Get dimensions
    length = getFloat('calcLength')
    breadth = getFloat('calcBreadth')  
    height = getFloat('calcHeight')
    quantity = getInt('calcQuantity') OR 1
    
    # 3. Check manual mode (for Granite/Tiles)
    IF manualRateMode IS CHECKED:
        rate = getFloat('manualRate')
        qty = getFloat('manualQty')
        totalCost = rate × qty
        RETURN totalCost
    END IF
    
    # 4. Calculate area 
    area = length × breadth × height
    
    # 5. Get base rate (plywood + laminate combination)
    baseRatePerSqFt = COMBINATION_RATES[plywoodType][laminateType]
    
    # 6. Get hardware add-on rate (per sq.ft)
    hardwareRatePerSqFt = HARDWARE_RATES[hardwareType]
    
    # 7. Get accessory fixed cost
    accessoryCost = ACCESSORIES_RATES[accessoryType]
    
    # 8. Calculate per sq.ft rate
    perSqFtRate = baseRatePerSqFt + hardwareRatePerSqFt
    
    # 9. Calculate material cost
    materialCost = area × perSqFtRate × quantity
    
    # 10. Add accessory cost
    totalCost = materialCost + accessoryCost
    
    # 11. Display breakdown
    DISPLAY "Base Rate: ₹" + baseRatePerSqFt + "/sq.ft"
    DISPLAY "Hardware: +₹" + hardwareRatePerSqFt + "/sq.ft" 
    DISPLAY "Area: " + area + " sq.ft"
    DISPLAY "Material: ₹" + materialCost
    DISPLAY "Accessories: ₹" + accessoryCost
    DISPLAY "────────────────────────────"
    DISPLAY "TOTAL: ₹" + totalCost
    
    RETURN totalCost
END FUNCTION


FUNCTION addProductToEstimate():
    # Validates and adds product to estimate
    
    # 1. Validate required fields
    IF roomName IS EMPTY:
        ALERT "Please enter room name"
        RETURN
    END IF
    
    IF cost IS ZERO:
        ALERT "Please calculate cost first"
        RETURN
    END IF
    
    # 2. Check edit mode
    IF editingProductId IS NOT NULL:
        # Update existing product
        product = FIND estimationProducts WHERE id=editingProductId
        UPDATE product WITH new values
        editingProductId = NULL
        updateAddProductButton() # Change to "Add Product"
    ELSE:
        # Create new product
        product = {
            id: estimationProductCounter++,
            roomName: roomName,
            productType: productType,
            plywood: plywoodType,
            laminate: laminateType,
            hardware: hardwareType,
            accessories: accessoryType,
            length: length,
            breadth: breadth,
            height: height,
            quantity: quantity,
            area: area,
            cost: cost,
            timestamp: NOW()
        }
        estimationProducts.PUSH(product)
    END IF
    
    # 3. Render updated products list
    renderEstimationProducts()
    
    # 4. Clear form for next product
    clearCalculatorForm()
    
    # 5. Show success message
    SHOW "Product added successfully!"
END FUNCTION


FUNCTION saveEstimate(event):
    # Saves complete estimate to storage
    
    event.preventDefault()
    
    # 1. Validate products exist
    IF estimationProducts.LENGTH = 0:
        ALERT "Please add at least one product"
        RETURN
    END IF
    
    # 2. Get form data
    customerId = getSelected('estCustomerSelect')
    customerName = getText('estCustomerName')
    status = getSelected('estStatus')
    notes = getText('estNotes')
    
    # 3. Calculate grand total
    grandTotal = SUM(estimationProducts.map(p => p.cost))
    
    # 4. Check for revision (if customer has estimates)
    existingEstimates = getFromStorage(STORAGE_KEYS.estimates)
                        .FILTER(e => e.customerId = customerId)
    
    IF existingEstimates.LENGTH > 0:
        # Get highest revision
        maxRevision = MAX(existingEstimates.map(e => e.revision))
        revisionNumber = newEstimateRevisionNumber OR (maxRevision + 1)
    ELSE:
        revisionNumber = 1
    END IF
    
    # 5. Create estimate object
    estimate = {
        id: 'EST' + timestamp,
        customerId: customerId,
        customerName: customerName,
        customerEmail: email,
        customerPhone: phone,
        products: [...estimationProducts],
        total: grandTotal,
        status: status,
        notes: notes,
        revision: revisionNumber,
        date: TODAY(),
        createdAt: NOW(),
        createdBy: getCurrentUser().name
    }
    
    # 6. Save to storage
    allEstimates = getFromStorage(STORAGE_KEYS.estimates)
    allEstimates.PUSH(estimate)
    saveToStorage(STORAGE_KEYS.estimates, allEstimates)
    
    # 7. Reset calculator state
    estimationProducts = []
    editingProductId = NULL
    
    # 8. Close modal and refresh
    closeModal()
    loadEstimates()
    
    # 9. Show success
    ALERT "Estimate saved successfully! ID: " + estimate.id
END FUNCTION
```

### Algorithm 2: Role-Based Data Filtering

```python
FUNCTION loadDashboardData():
    # Loads and filters dashboard data by user role
    
    # 1. Get current user
    user = getCurrentUser()
    IF user IS NULL:
        ERROR "No user logged in"
        RETURN
    END IF
    
    # 2. Load all data from storage
    allEstimates = getFromStorage(STORAGE_KEYS.estimates)
    allCustomers = getFromStorage(STORAGE_KEYS.customers)
    allProjects = getFromStorage(STORAGE_KEYS.projects)
    allManagers = getFromStorage(STORAGE_KEYS.managers)
    
    # 3. Apply role-based filtering
    SWITCH user.role:
        
        CASE 'customer':
            # Customer sees only their own data
            customerId = user.customerId
            
            estimates = allEstimates.FILTER(e => e.customerId = customerId)
            projects = allProjects.FILTER(p => p.customerId = customerId)
            customers = [FIND allCustomers WHERE id = customerId]
            
            # Show customer portal
            addManagerInfoSection(customerId, allManagers, allCustomers)
            
            # Hide admin sections
            HIDE('statsGrid')
            HIDE('recentActivity')
            BREAK
            
        CASE 'manager':
            # Manager sees assigned customers' data
            managerId = user.managerId
            
            # Get customer IDs assigned to this manager
            assignedCustomerIds = allCustomers
                                  .FILTER(c => c.managerId = managerId)
                                  .MAP(c => c.id)
            
            # Filter by assigned customers
            estimates = allEstimates
                        .FILTER(e => assignedCustomerIds.INCLUDES(e.customerId))
            
            customers = allCustomers
                        .FILTER(c => c.managerId = managerId)
            
            projects = allProjects
                       .FILTER(p => {
                           customer = FIND allCustomers 
                                      WHERE email = p.customerEmail
                           RETURN assignedCustomerIds.INCLUDES(customer.id)
                       })
            
            # Hide customer portal
            HIDE('managerInfoSection')
            
            # Show stats
            SHOW('statsGrid')
            SHOW('recentActivity')
            BREAK
            
        CASE 'admin':
            # Admin sees everything
            estimates = allEstimates
            customers = allCustomers
            projects = allProjects
            
            # Hide customer portal
            HIDE('managerInfoSection')
            
            # Show all sections
            SHOW('statsGrid')
            SHOW('recentActivity')
            BREAK
    END SWITCH
    
    # 4. Update statistics cards
    SET 'totalEstimates' = estimates.LENGTH
    SET 'totalCustomers' = customers.LENGTH
    
    activeEstimates = estimates.FILTER(e => 
        e.status IN ['Draft', 'Pending', 'Follow Up', 'InProgress']
    )
    SET 'activeProjects' = activeEstimates.LENGTH
    
    approvedEstimates = estimates.FILTER(e => 
        e.status IN ['Approved', 'Completed']
    )
    totalRevenue = SUM(approvedEstimates.MAP(e => e.total))
    SET 'totalRevenue' = '₹' + formatCurrency(totalRevenue)
    
    # 5. Load recent activity
    loadRecentActivity(estimates, customers, projects)
END FUNCTION
```

### Algorithm 3: Customer Feedback System

```python
FUNCTION submitFeedback(event):
    # Customer submits new feedback
    
    event.preventDefault()
    
    # 1. Get current user
    user = getCurrentUser()
    IF user.role ≠ 'customer':
        ERROR "Only customers can submit feedback"
        RETURN
    END IF
    
    # 2. Get message
    message = getTrim('feedbackMessage')
    IF message IS EMPTY OR message.LENGTH > 1000:
        ALERT "Message must be 1-1000 characters"
        RETURN
    END IF
    
    # 3. Get customer data
    customers = getFromStorage(STORAGE_KEYS.customers)
    customer = FIND customers WHERE id = user.customerId
    
    # 4. Create feedback object
    feedback = {
        id: timestamp(),
        customerId: user.customerId,
        customerName: customer.name,
        customerEmail: customer.email,
        managerId: customer.managerId,
        message: message,
        timestamp: NOW().toISOString(),
        date: TODAY().toLocaleDateString(),
        read: FALSE,
        responses: []  # Array for manager/admin replies
    }
    
    # 5. Save to storage
    allFeedback = getFromStorage(STORAGE_KEYS.feedback)
    allFeedback.PUSH(feedback)
    saveToStorage(STORAGE_KEYS.feedback, allFeedback)
    
    # 6. Clear form and show success
    CLEAR('feedbackMessage')
    SHOW('feedbackStatus', 'Message sent successfully!', 2000)
    
    # 7. Refresh dashboard to show new feedback
    WAIT 2000
    loadDashboardData()
END FUNCTION


FUNCTION replyToFeedback(customerIndex, feedbackIndex):
    # Manager/Admin replies to customer feedback
    
    # 1. Get current user
    user = getCurrentUser()
    IF user.role = 'customer':
        ERROR "Customers cannot reply to feedback"
        RETURN
    END IF
    
    # 2. Get reply message
    replyMessage = PROMPT("Enter your response:")
    IF replyMessage IS NULL OR EMPTY:
        RETURN
    END IF
    
    # 3. Find customer and feedback
    customers = getFromStorage(STORAGE_KEYS.customers)
    customer = customers[customerIndex]
    
    allFeedback = getFromStorage(STORAGE_KEYS.feedback)
    feedback = FIND allFeedback WHERE id = feedbackId
    
    # 4. Create response object
    response = {
        message: replyMessage,
        responderId: user.id,
        responderName: user.name,
        responderRole: user.role,  # 'admin' or 'manager'
        date: TODAY().toLocaleDateString(),
        timestamp: NOW()
    }
    
    # 5. Add response to feedback
    IF feedback.responses IS UNDEFINED:
        feedback.responses = []
    END IF
    feedback.responses.PUSH(response)
    
    # 6. Mark as read
    feedback.read = TRUE
    
    # 7. Save updated feedback
    saveToStorage(STORAGE_KEYS.feedback, allFeedback)
    
    # 8. Refresh view
    viewCustomer(customerIndex)
    
    # 9. Show success
    ALERT "Reply sent successfully!"
END FUNCTION
```

### Algorithm 4: Excel Export with Multiple Sheets

```python
FUNCTION downloadEstimateExcel(estimateIndex):
    # Exports estimate to Excel with 2 sheets
    
    # 1. Get estimate data
    estimates = getFromStorage(STORAGE_KEYS.estimates)
    estimate = estimates[estimateIndex]
    
    # 2. Get customer data
    customers = getFromStorage(STORAGE_KEYS.customers)
    customer = FIND customers WHERE id = estimate.customerId
    
    # 3. Create workbook
    workbook = XLSX.utils.book_new()
    
    # ========== SHEET 1: ESTIMATE SUMMARY ==========
    summaryData = [
        ['I N T E R I O R C R E W - ESTIMATION'],
        [''],
        ['Estimate No:', estimate.id],
        ['Date:', estimate.date],
        ['Revision:', 'Rev ' + estimate.revision],
        ['Status:', estimate.status],
        [''],
        ['CUSTOMER DETAILS'],
        ['Name:', customer.name],
        ['Email:', customer.email],
        ['Phone:', customer.phone],
        ['Address:', customer.address],
        [''],
        ['ESTIMATE SUMMARY'],
        ['Total Products:', estimate.products.LENGTH],
        ['Grand Total:', '₹' + formatCurrency(estimate.total)],
        [''],
        ['Notes:', estimate.notes]
    ]
    
    summarySheet = XLSX.utils.aoa_to_sheet(summaryData)
    summarySheet['!cols'] = [{wch: 20}, {wch: 40}]
    XLSX.utils.book_append_sheet(workbook, summarySheet, 'Estimate Summary')
    
    # ========== SHEET 2: PRODUCT DETAILS ==========
    productHeader = [
        'Sr.', 'Room', 'Type', 'Plywood', 'Laminate', 
        'Hardware', 'Accessories', 'Length', 'Breadth', 
        'Height', 'Qty', 'Area', 'Rate/SqFt', 'Cost'
    ]
    
    productRows = estimate.products.MAP((product, index) => [
        index + 1,
        product.roomName,
        product.productType,
        product.plywood,
        product.laminate,
        product.hardware,
        product.accessories,
        product.length,
        product.breadth,
        product.height,
        product.quantity,
        product.area,
        product.ratePerSqFt OR 'N/A',
        '₹' + formatCurrency(product.cost)
    ])
    
    # Add grand total row
    productRows.PUSH([
        '', '', '', '', '', '', '', '', '', '', '', '', 
        'GRAND TOTAL:', 
        '₹' + formatCurrency(estimate.total)
    ])
    
    productData = [productHeader, ...productRows]
    productSheet = XLSX.utils.aoa_to_sheet(productData)
    
    # Set column widths
    productSheet['!cols'] = [
        {wch: 5}, {wch: 18}, {wch: 15}, {wch: 13}, {wch: 15},
        {wch: 12}, {wch: 18}, {wch: 8}, {wch: 8},
        {wch: 8}, {wch: 6}, {wch: 10}, {wch: 12}, {wch: 15}
    ]
    
    XLSX.utils.book_append_sheet(workbook, productSheet, 'Product Details')
    
    # 4. Download file
    filename = customer.name.REPLACE(' ', '_') + 
               '_Estimate_' + estimate.id + '_' + 
               TODAY() + '.xlsx'
    
    XLSX.writeFile(workbook, filename)
    
    ALERT "Excel file downloaded: " + filename
END FUNCTION
```

---

## 📊 SUMMARY

### System Overview
- **Architecture**: 3-tier (UI → Logic → Storage)
- **Modules**: 18 independent JavaScript files
- **Data**: LocalStorage (persistent, keys prefixed `interiorcrew_*`)
- **Users**: 3 roles (Admin, Manager, Customer)
- **Features**: 90+ functions across all modules
- **Admin Security**: Hidden login (7-click trigger) + 3-factor auth (username + password + TOTP) + daily session expiry

### Key Flows
1. **Authentication**: Multi-role with database lookup + TOTP for admin
2. **Estimation**: Product calculator with revision tracking + `lastModified` stamped on every save
3. **CRUD**: Consistent pattern across all entities
4. **Filtering**: Role-based data access control
5. **Communication**: Customer feedback with threading
6. **Export**: Multi-sheet Excel (report) + JSON Full Backup (restorable) + Manager-scoped JSON (mergeable)
7. **Multi-Device Sync**: Manager exports → admin merges (smart conflict resolution via `lastModified`)
8. **Full Backup**: Admin can export/restore ALL data to/from any device
9. **Content**: Artisan directory, Blog, Gallery (admin-managed, public pages)

### Technical Patterns
- **Modular**: Clear separation of concerns
- **Dependency-Ordered**: Level 1→2→3→4 loading
- **Event-Driven**: User actions → function calls
- **Data-Centric**: LocalStorage as single source of truth
- **Role-Aware**: Permissions checked at every level; `.settings-admin-only` CSS class hides admin-only sections from manager
- **Secure Admin**: Obfuscated credentials, TOTP, daily expiry, hidden entry point
- **Multi-Device Sync**: JSON export/import with `lastModified` timestamp-based conflict resolution
- **Idempotent Import**: Same file can be imported multiple times safely — duplicates always skipped
- **Versioned Backups**: Full backups carry `backupVersion` field; merge files carry `version` field — format validated on import

---

**For interactive diagrams, consider using:**
- Draw.io / Diagrams.net (export this markdown)
- Mermaid.js (create flowcharts from text)
- Lucidchart (professional diagrams)
- PlantUML (generate from code)

**END OF SYSTEM DIAGRAMS**
