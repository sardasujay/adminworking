// ============================================
// PROJECTS MODULE
// ============================================
// Purpose: Project management CRUD operations
// Functions: Create, view, edit, delete projects
// Dependencies: storage.js, auth.js
// ============================================

/**
 * Load and display projects in card grid
 * Filters projects based on user role:
 * - Customer: sees only own projects
 * - Manager: sees projects for assigned customers
 * - Admin: sees all projects
 * 
 * CALLS: getCurrentUser(), getFromStorage(projects), getFromStorage(customers)
 * CALLED BY: navigation.js loadPageData(), after CRUD operations (save/delete)
 * FLOW: Gets user → Filters by role → Renders project cards with details and action buttons
 */
function loadProjects() {
  const user = getCurrentUser();
  if (!user) return;
  
  const allProjects = getFromStorage(STORAGE_KEYS.projects);
  let projects = allProjects;
  const customers = getFromStorage(STORAGE_KEYS.customers);
  
  // Apply role-based filtering
  if (user.role === 'customer') {
    const customerId = user.customerId || null;
    projects = projects.filter(p =>
      (customerId && p.customerId === customerId) ||
      p.customerEmail === user.email
    );
  } else if (user.role === 'manager') {
    // Manager sees projects where the customer is assigned to them
    const managerCustomerIds = customers
      .filter(c => c.managerId == user.managerId)
      .map(c => c.id);
    
    projects = projects.filter(p => {
      // Match by customerId (robust) or by customer name (legacy fallback)
      if (p.customerId) {
        return managerCustomerIds.includes(p.customerId);
      }
      const projectCustomer = customers.find(c =>
        c.email === p.customerEmail || c.name === p.customer
      );
      return projectCustomer && managerCustomerIds.includes(projectCustomer.id);
    });
  }
  
  const grid = document.getElementById('projectsGrid');
  
  // Display empty state if no projects
  if (projects.length === 0) {
    grid.innerHTML = `
      <div class="project-card">
        <div class="project-header">
          <h4>No Projects</h4>
        </div>
        <p>Add your first project to get started</p>
      </div>
    `;
    return;
  }
  
  const isAdmin = user.role === 'admin';

  // Render projects as cards with status badges
  grid.innerHTML = projects.map(proj => {
    const realIdx = allProjects.indexOf(proj);
    return `
    <div class="project-card">
      <div class="project-header">
        <h4>${proj.name}</h4>
        <span class="status-badge status-${proj.status}">${proj.status}</span>
      </div>
      <p><strong>Customer:</strong> ${proj.customer}</p>
      <p><strong>Location:</strong> ${proj.location}</p>
      <p><strong>Budget:</strong> ₹${proj.budget}</p>
      ${isAdmin ? `
      <div style="margin-top:15px; display:flex; gap:10px;">
        <button class="action-btn" onclick="editProject(${realIdx})" title="Edit"><i class="fas fa-edit"></i></button>
        <button class="action-btn" onclick="deleteProject(${realIdx})" title="Delete"><i class="fas fa-trash"></i></button>
      </div>` : ''}
    </div>
  `;
  }).join('');
}

/**
 * Show add project form modal
 * Allows admin/manager to create new project
 * Customers cannot create projects
 */
function showAddProject() {
  const user = getCurrentUser();
  if (user.role === 'customer') {
    alert('Customers cannot create projects. Please contact admin.');
    return;
  }

  const customers = getFromStorage(STORAGE_KEYS.customers);

  // For managers: show only their assigned customers as a validated dropdown
  // For admin: show full customer dropdown
  let customerSelectHtml;
  if (user.role === 'manager') {
    const myCustomers = customers.filter(c => c.managerId == user.managerId);
    if (myCustomers.length === 0) {
      customerSelectHtml = `
        <select id="projCustomerId" required style="width:100%;padding:12px;background:#0a0a0a;border:1px solid #333;color:#fff;border-radius:6px;">
          <option value="">-- No assigned customers --</option>
        </select>`;
    } else {
      customerSelectHtml = `
        <select id="projCustomerId" required style="width:100%;padding:12px;background:#0a0a0a;border:1px solid #333;color:#fff;border-radius:6px;">
          <option value="">-- Select Customer --</option>
          ${myCustomers.map(c => `<option value="${c.id}" data-name="${c.name}">${c.name}${c.projectName ? ' (' + c.projectName + ')' : ''}</option>`).join('')}
        </select>`;
    }
  } else {
    // Admin: dropdown of all customers
    customerSelectHtml = `
      <select id="projCustomerId" style="width:100%;padding:12px;background:#0a0a0a;border:1px solid #333;color:#fff;border-radius:6px;">
        <option value="">-- Select Customer (optional) --</option>
        ${customers.map(c => `<option value="${c.id}" data-name="${c.name}">${c.name}${c.projectName ? ' (' + c.projectName + ')' : ''}</option>`).join('')}
      </select>`;
  }

  const modalBody = document.getElementById('modalBody');
  modalBody.innerHTML = `
    <h3 style="color:#c19a6b; margin-bottom:20px;">Add New Project</h3>
    <form onsubmit="saveProject(event)">
      <div class="form-group">
        <label>Project Name</label>
        <input type="text" id="projName" required>
      </div>
      <div class="form-group">
        <label>Customer</label>
        ${customerSelectHtml}
      </div>
      <div class="form-group">
        <label>Location</label>
        <input type="text" id="projLocation" required>
      </div>
      <div class="form-group">
        <label>Budget</label>
        <input type="number" id="projBudget" required>
      </div>
      <div class="form-group">
        <label>Status</label>
        <select id="projStatus" style="width:100%; padding:12px; background:#000; border:1px solid #333; color:#fff; border-radius:6px;">
          <option value="active">Active</option>
          <option value="pending">Pending</option>
          <option value="completed">Completed</option>
        </select>
      </div>
      <button type="submit" class="btn-primary">Save Project</button>
    </form>
  `;

  document.getElementById('modal').style.display = 'block';
}

/**
 * Save new or updated project to storage
 * Handles both add and edit modes
 * @param {Event} event - Form submit event
 */
function saveProject(event) {
  event.preventDefault();

  const editIdEl = document.getElementById('projEditId');
  const editId = editIdEl ? editIdEl.value : '';
  const projects = getFromStorage(STORAGE_KEYS.projects);

  if (editId) {
    // Edit mode — find by id and update
    const index = projects.findIndex(p => String(p.id) === String(editId));
    if (index === -1) { alert('Project not found!'); return; }
    // Customer field may be a select (new form) or text input (old form)
    const custSelEl = document.getElementById('projCustomerId');
    const custNameEl = document.getElementById('projCustomer');
    let customerName = '';
    let customerId = projects[index].customerId || null;
    if (custSelEl && custSelEl.value) {
      customerId = custSelEl.value;
      const opt = custSelEl.options[custSelEl.selectedIndex];
      customerName = opt ? (opt.getAttribute('data-name') || opt.text) : custSelEl.value;
    } else if (custNameEl) {
      customerName = custNameEl.value;
    }
    projects[index] = {
      ...projects[index],
      name:       document.getElementById('projName').value,
      customer:   customerName || projects[index].customer,
      customerId: customerId,
      location:   document.getElementById('projLocation').value,
      budget:     document.getElementById('projBudget').value,
      status:     document.getElementById('projStatus').value
    };
    saveToStorage(STORAGE_KEYS.projects, projects);
    closeModal();
    loadProjects();
    loadDashboardData();
    alert('Project updated successfully!');
  } else {
    // Add mode — resolve customer from dropdown or text input
    const custSelEl = document.getElementById('projCustomerId');
    const custNameEl = document.getElementById('projCustomer');
    let customerName = '';
    let customerId = null;
    if (custSelEl && custSelEl.value) {
      customerId = parseInt(custSelEl.value, 10) || custSelEl.value;
      const opt = custSelEl.options[custSelEl.selectedIndex];
      customerName = opt ? (opt.getAttribute('data-name') || opt.text) : '';
    } else if (custNameEl) {
      customerName = custNameEl.value;
    }
    const project = {
      id:         Date.now(),
      name:       document.getElementById('projName').value,
      customer:   customerName,
      customerId: customerId,
      location:   document.getElementById('projLocation').value,
      budget:     document.getElementById('projBudget').value,
      status:     document.getElementById('projStatus').value
    };
    projects.push(project);
    saveToStorage(STORAGE_KEYS.projects, projects);
    closeModal();
    loadProjects();
    loadDashboardData();
  }
}

/**
 * Show edit project form modal
 * @param {number} index - Project index in full array
 */
function editProject(index) {
  const user = getCurrentUser();
  if (user.role !== 'admin') {
    alert('Only admin can edit projects.');
    return;
  }

  const projects  = getFromStorage(STORAGE_KEYS.projects);
  const customers = getFromStorage(STORAGE_KEYS.customers);
  const proj = projects[index];
  if (!proj) { alert('Project not found.'); return; }

  // Build customer dropdown pre-selecting the current customer
  const custOptions = customers.map(c => {
    const sel = (proj.customerId && String(c.id) === String(proj.customerId)) ||
                (!proj.customerId && c.name === proj.customer) ? 'selected' : '';
    return `<option value="${c.id}" data-name="${c.name}" ${sel}>${c.name}${c.projectName ? ' (' + c.projectName + ')' : ''}</option>`;
  }).join('');

  const modalBody = document.getElementById('modalBody');
  modalBody.innerHTML = `
    <h3 style="color:#c19a6b; margin-bottom:20px;">Edit Project</h3>
    <form onsubmit="saveProject(event)">
      <input type="hidden" id="projEditId" value="${proj.id}">
      <div class="form-group">
        <label>Project Name</label>
        <input type="text" id="projName" value="${proj.name}" required>
      </div>
      <div class="form-group">
        <label>Customer</label>
        <select id="projCustomerId" style="width:100%;padding:12px;background:#0a0a0a;border:1px solid #333;color:#fff;border-radius:6px;">
          <option value="">-- Select Customer (optional) --</option>
          ${custOptions}
        </select>
      </div>
      <div class="form-group">
        <label>Location</label>
        <input type="text" id="projLocation" value="${proj.location}" required>
      </div>
      <div class="form-group">
        <label>Budget</label>
        <input type="number" id="projBudget" value="${proj.budget}" required>
      </div>
      <div class="form-group">
        <label>Status</label>
        <select id="projStatus" style="width:100%; padding:12px; background:#000; border:1px solid #333; color:#fff; border-radius:6px;">
          <option value="active" ${proj.status === 'active' ? 'selected' : ''}>Active</option>
          <option value="pending" ${proj.status === 'pending' ? 'selected' : ''}>Pending</option>
          <option value="completed" ${proj.status === 'completed' ? 'selected' : ''}>Completed</option>
        </select>
      </div>
      <button type="submit" class="btn-primary">Update Project</button>
    </form>
  `;

  document.getElementById('modal').style.display = 'block';
}

/**
 * Delete project from system
 * Requires admin privileges and confirmation
 * @param {number} index - Project index in array
 */
function deleteProject(index) {
  const user = getCurrentUser();
  if (user.role !== 'admin') {
    alert('Only admin can delete projects.');
    return;
  }
  
  if (confirm('Are you sure you want to delete this project?')) {
    const projects = getFromStorage(STORAGE_KEYS.projects);
    projects.splice(index, 1);
    saveToStorage(STORAGE_KEYS.projects, projects);
    loadProjects();
    loadDashboardData();
  }
}

console.log('✓ projects.js loaded');
