// ============ CUSTOMERS MODULE ============

function loadCustomers() {
  const user = getCurrentUser();
  if (user.role !== 'admin' && user.role !== 'manager') {
    alert('Access denied. Only admin and managers can view customers.');
    return;
  }
  
  // Hide Add Customer button for managers
  const btnAddCustomer = document.getElementById('btnAddCustomer');
  if (btnAddCustomer) {
    btnAddCustomer.style.display = user.role === 'admin' ? 'inline-flex' : 'none';
  }
  
  const allCustomers = getFromStorage(STORAGE_KEYS.customers);
  let customers = allCustomers;
  
  // Filter customers for managers to show only assigned ones
  if (user.role === 'manager') {
    customers = allCustomers.filter(c => c.managerId == user.managerId);
  }
  const estimates = getFromStorage(STORAGE_KEYS.estimates);
  const tbody = document.getElementById('customersTableBody');
  
  if (customers.length === 0) {
    tbody.innerHTML = '<tr><td colspan="11" class="no-data">No customers found</td></tr>';
    const completedSection = document.getElementById('completedCustomersSection');
    if (completedSection) completedSection.style.display = 'none';
    return;
  }

  const activeCustomers = [];
  const completedCustomers = [];
  const rejectedCustomers = [];

  customers.forEach((cust, idx) => {
    const realIdx = allCustomers.indexOf(cust);
    const customerEstimates = estimates.filter(est => _estimateMatchesCustomer(est, cust));
    const estimateCount = customerEstimates.length;
    const approvedQuotes = customerEstimates.filter(est => est.status === 'Approved');
    const openQuoteCount = customerEstimates.filter(est => !['Approved', 'Rejected', 'NA', 'Completed'].includes(est.status)).length;
    const quoteStatus = [
      approvedQuotes.length ? `${approvedQuotes.length} approved` : '',
      openQuoteCount ? `${openQuoteCount} open` : ''
    ].filter(Boolean).join(', ') || (estimateCount ? 'No open or approved quotes' : 'No quotes');
    const projectStatus = cust.projectStatus || 'InProgress';
    const statusLabels = { InProgress: 'In Progress', OnHold: 'On Hold' };
    const statusColors = { Draft: '#607D8B', InProgress: '#2196F3', OnHold: '#FF9800', Approved: '#9C27B0', Started: '#00BCD4', Rejected: '#f44336', Completed: '#4CAF50' };
    const statusDisplay = `<span style="color:${statusColors[projectStatus] || '#999'}; font-weight:600;">${statusLabels[projectStatus] || projectStatus}</span><br><small>${quoteStatus}</small>`;
    const approvedRevisions = approvedQuotes.map(est => Number(est.revisionNumber) || 1).sort((left, right) => left - right);
    const revisionLabels = approvedRevisions.map(revision => `Rev #${revision}`).join(', ');
    const approvedTotal = approvedQuotes.reduce((sum, est) => sum + (parseFloat(est.approvedValue === '' ? est.total : est.approvedValue ?? est.total) || 0), 0);
    const totalPaid = approvedQuotes.reduce((sum, est) => sum + (est.payments || []).reduce((paid, payment) => paid + (parseFloat(payment.amount) || 0), 0), 0);
    const remainingBalance = Math.round((approvedTotal - totalPaid) * 100) / 100;
    const balanceDisplay = approvedQuotes.length ? remainingBalance.toLocaleString('en-IN', { style: 'currency', currency: 'INR' }) : '-';
    const allFeedbacks = getFromStorage(STORAGE_KEYS.feedback);
    const unreadCount = allFeedbacks.filter(f => f.customerId === cust.id && !f.read).length;
    const isAdmin = user.role === 'admin';

    if (cust.projectStatus === 'Completed') {
      completedCustomers.push({ cust, realIdx, approvedTotal, revisionLabels, statusDisplay, balanceDisplay });
    } else if (cust.projectStatus === 'Rejected') {
      rejectedCustomers.push({ cust, realIdx, estimateCount, statusDisplay, revisionLabels });
    } else {
      const daysHtml = (() => {
        if (!cust.startedDate) return '-';
        const days = Math.floor((new Date() - new Date(cust.startedDate)) / 86400000);
        const dc = days <= 20 ? '#FFC107' : days <= 30 ? '#4CAF50' : days <= 45 ? '#FF9800' : '#F44336';
        return `<span style="color:${dc}; font-weight:700;">${days}d</span>`;
      })();
      activeCustomers.push(`
      <tr>
        <td>${cust.id || idx + 1}</td>
        <td>${cust.name}</td>
        <td>${cust.phone}</td>
        <td>${cust.projectName || 'N/A'}</td>
        <td>${statusDisplay}</td>
        <td>
          <span style="color:${approvedTotal > 0 ? '#4CAF50' : '#999'}; font-weight:600; font-size:14px;">
            ${approvedTotal > 0 ? '\u20b9' + approvedTotal.toLocaleString('en-IN') : '-'}
          </span>
          ${revisionLabels ? `<br><small>${revisionLabels}</small>` : ''}
        </td>
        <td>${balanceDisplay}</td>
        <td style="white-space:nowrap;">
          <button class="action-btn" onclick="viewCustomer(${realIdx})" title="View" style="position:relative;">
            <i class="fas fa-eye"></i>
            ${unreadCount > 0 ? `<span style="position:absolute; top:-5px; right:-5px; background:#FF4444; color:#fff; border-radius:50%; width:18px; height:18px; font-size:10px; display:flex; align-items:center; justify-content:center; font-weight:bold;">${unreadCount}</span>` : ''}
          </button>
          ${revisionLabels ? `<button class="action-btn" onclick="openCustomerPaymentTracker(${cust.id})" style="margin-left:5px;background:#4CAF50;" title="Payments &amp; Receipts"><i class="fas fa-money-bill-wave"></i></button>` : ''}
          ${isAdmin ? `
          <button class="action-btn" onclick="editCustomer(${realIdx})" style="margin-left:5px;" title="Edit"><i class="fas fa-edit"></i></button>
          <button class="action-btn" onclick="deleteCustomer(${realIdx})" style="margin-left:5px;" title="Delete"><i class="fas fa-trash"></i></button>
          ` : ''}
        </td>
        <td>${cust.managerName || 'N/A'}</td>
        <td>${daysHtml}</td>
        <td>
          <span style="color:#4CAF50; font-weight:600;">${estimateCount}</span>
          ${estimateCount > 0 ? `<button class="action-btn" onclick="downloadCustomerEstimates(${cust.id})" style="padding:4px 8px; font-size:11px; margin-left:5px; background:#FF9800;" title="Download Estimates"><i class="fas fa-download"></i></button>` : ''}
        </td>
      </tr>`);
    }
  });

  tbody.innerHTML = activeCustomers.length > 0 ? activeCustomers.join('') : '<tr><td colspan="11" class="no-data">No active customers</td></tr>';

  // Render completed customers section
  const completedSection = document.getElementById('completedCustomersSection');
  const completedTbody = document.getElementById('completedCustomersTableBody');
  if (completedSection && completedTbody) {
    if (completedCustomers.length > 0) {
      completedSection.style.display = 'block';
      completedTbody.innerHTML = completedCustomers.map(({ cust, realIdx, approvedTotal, revisionLabels, statusDisplay, balanceDisplay }, _ci) => {
        return `
        <tr>
          <td>${cust.id || _ci + 1}</td>
          <td>${cust.name}</td>
          <td>${cust.phone}</td>
          <td>${cust.projectName || 'N/A'}</td>
          <td style="color:#4CAF50;">${cust.endDate || '-'}</td>
          <td style="color:#4CAF50; font-weight:600;">${approvedTotal > 0 ? '\u20b9' + approvedTotal.toLocaleString('en-IN') : '-'}${revisionLabels ? `<br><small>${revisionLabels}</small>` : ''}</td>
          <td>${balanceDisplay}</td>
          <td>${statusDisplay}</td>
          <td>
            <button class="action-btn" onclick="viewCustomer(${realIdx})" title="View"><i class="fas fa-eye"></i></button>
            ${revisionLabels ? `<button class="action-btn" onclick="openCustomerPaymentTracker(${cust.id})" style="margin-left:5px;background:#4CAF50;" title="Payments &amp; Receipts"><i class="fas fa-money-bill-wave"></i></button>` : ''}
            ${user.role === 'admin' ? `<button class="action-btn" onclick="editCustomer(${realIdx})" style="margin-left:5px;" title="Edit"><i class="fas fa-edit"></i></button>` : ''}
          </td>
        </tr>`;
      }).join('');
    } else {
      completedSection.style.display = 'none';
    }
  }

  // Render rejected customers section
  const rejectedSection = document.getElementById('rejectedCustomersSection');
  const rejectedTbody   = document.getElementById('rejectedCustomersTableBody');
  if (rejectedSection && rejectedTbody) {
    if (rejectedCustomers.length > 0) {
      rejectedSection.style.display = 'block';
      rejectedTbody.innerHTML = rejectedCustomers.map(({ cust, realIdx, estimateCount, statusDisplay, revisionLabels }, _ri) => `
        <tr>
          <td>${cust.id || _ri + 1}</td>
          <td>${cust.name}</td>
          <td>${cust.phone}</td>
          <td>${cust.projectName || 'N/A'}</td>
          <td>${statusDisplay}${revisionLabels ? `<br><small>${revisionLabels}</small>` : ''}</td>
          <td>
            <button class="action-btn" onclick="viewCustomer(${realIdx})" title="View"><i class="fas fa-eye"></i></button>
            ${user.role === 'admin' ? `<button class="action-btn" onclick="editCustomer(${realIdx})" style="margin-left:5px;" title="Edit"><i class="fas fa-edit"></i></button>` : ''}
          </td>
          <td>${cust.managerName || 'N/A'}</td>
          <td style="color:#aaa;">${estimateCount}</td>
        </tr>`).join('');
    } else {
      rejectedSection.style.display = 'none';
    }
  }
}

function showAddCustomer() {
  const user = getCurrentUser();
  if (user.role !== 'admin') {
    alert('Only admin can add customers.');
    return;
  }
  
  // Get managers for dropdown
  const managers = getFromStorage(STORAGE_KEYS.managers);
  const managerOptions = managers.map(m => 
    `<option value="${m.id}">${m.name}</option>`
  ).join('');
  
  const modalBody = document.getElementById('modalBody');
  modalBody.innerHTML = `
    <h3 style="color:#c19a6b; margin-bottom:20px;">Add New Customer</h3>
    <form onsubmit="saveCustomer(event)">
      <input type="hidden" id="custEditId" value="">
      <div class="form-group">
        <label>Customer Name <span style="color:#f44336;">*</span></label>
        <input type="text" id="custName" required placeholder="Enter customer name">
      </div>
      <div class="form-group">
        <label>Phone (10 digits) <span style="color:#f44336;">*</span></label>
        <input type="tel" id="custPhone" pattern="[0-9]{10}" maxlength="10" placeholder="1234567890" title="Please enter exactly 10 digits" required>
      </div>
      <div class="form-group">
        <label>Project Name <span style="color:#f44336;">*</span></label>
        <input type="text" id="custProjectName" required placeholder="Enter project name">
      </div>
      <div class="form-group">
        <label>Flat / Door Number</label>
        <input type="text" id="custFlatNumber" placeholder="NA">
      </div>
      <div class="form-group">
        <label>Project Status</label>
        <select id="custProjectStatus" style="width:100%; padding:12px; background:#0a0a0a; border:1px solid #333; color:#fff; border-radius:6px;">
          <option value="Draft">Draft</option>
          <option value="InProgress">In Progress</option>
          <option value="OnHold">On Hold</option>
          <option value="Approved">Approved</option>
          <option value="Started">Started</option>
          <option value="Rejected">Rejected</option>
          <option value="Completed">Completed</option>
        </select>
      </div>
      <div class="form-group">
        <label>Assign Manager</label>
        <select id="custManagerId" style="width:100%; padding:12px; background:#0a0a0a; border:1px solid #333; color:#fff; border-radius:6px; font-size:14px;">
          <option value="">-- Select Manager --</option>
          ${managerOptions}
        </select>
      </div>
      <button type="submit" class="btn-primary">Save Customer</button>
    </form>
  `;
  
  document.getElementById('modal').style.display = 'block';
}

/**
 * Saves new or updated customer to localStorage
 * CALLS: getFromStorage(), saveToStorage(), closeModal(), loadCustomers()
 * CALLED BY: Form onsubmit in showAddCustomer() or editCustomer()
 * FLOW: Validates email uniqueness → Auto-sets dates if Completed → Saves → Refreshes list
 */
function saveCustomer(event) {
  event.preventDefault();
  
  const editId = document.getElementById('custEditId').value;
  const projectStatus = document.getElementById('custProjectStatus').value || 'Draft';
  const customers = getFromStorage(STORAGE_KEYS.customers);
  const managers = getFromStorage(STORAGE_KEYS.managers);
  
  // Get selected manager
  const managerId = document.getElementById('custManagerId').value;
  const manager = managers.find(m => m.id == managerId);
  const managerName = manager ? manager.name : '';
  
  if (editId) {
    // Edit mode
    const index = customers.findIndex(c => c.id == editId);
    if (index === -1) {
      alert('Customer not found!');
      return;
    }
    
    const prevProjectStatus = customers[index].projectStatus || 'InProgress';
    const today = new Date().toLocaleDateString('en-IN');

    // Auto set end date when Completed
    const endDate = projectStatus === 'Completed' && prevProjectStatus !== 'Completed'
      ? today
      : (customers[index].endDate || '');

    // Record startedDate when status transitions to Started
    const startedDate = customers[index].startedDate || (projectStatus === 'Started' ? new Date().toISOString() : '');

    let updatedEmail = customers[index].email || 'NA';
    let updatedPassword = customers[index].password || 'NA';
    const createLogin = getCurrentUser()?.role === 'admin' && document.getElementById('custCreateLogin')?.checked && (updatedEmail === 'NA' || updatedPassword === 'NA');
    if (createLogin && updatedEmail === 'NA') {
      const nameSlug = document.getElementById('custName').value.trim().toLowerCase().replace(/\s+/g, '.');
      const projSlug = (document.getElementById('custProjectName').value.trim() || customers[index].projectName || '').toLowerCase().replace(/\s+/g, '');
      const base = nameSlug + (projSlug ? '.' + projSlug : '');
      updatedEmail = base;
      for (let suffix = 2; customers.some((customer, position) => position !== index && customer.email?.toLowerCase() === updatedEmail); suffix++) {
        updatedEmail = `${base}.${suffix}`;
      }
    }
    if (createLogin && updatedPassword === 'NA') {
      updatedPassword = Array.from(crypto.getRandomValues(new Uint8Array(8)), byte => byte.toString(16).padStart(2, '0')).join('').toUpperCase();
    }

    // Update customer
    customers[index] = {
      ...customers[index],
      name: document.getElementById('custName').value,
      email: updatedEmail,
      password: updatedPassword,
      phone: document.getElementById('custPhone').value,
      flatNumber: document.getElementById('custFlatNumber').value.trim() || 'NA',
      projectName: document.getElementById('custProjectName').value.trim() || 'NA',
      projectStatus,
      startedDate,
      endDate,
      managerId: managerId,
      managerName: managerName
    };

    saveToStorage(STORAGE_KEYS.customers, customers);
    closeModal();
    loadCustomers();
    loadDashboardData();

    if (createLogin) {
      alert(`Customer updated successfully!\n\nLogin Credentials Generated:\nLogin ID: ${updatedEmail}\nPassword: ${updatedPassword}\n\nPlease note these credentials for the customer.`);
    } else {
      alert('Customer updated successfully!');
    }
  } else {
    // Add mode
    const customer = {
      id: Date.now(),
      name: document.getElementById('custName').value,
      email: 'NA',
      password: 'NA',
      phone: document.getElementById('custPhone').value,
      flatNumber: document.getElementById('custFlatNumber').value.trim() || 'NA',
      projectName: document.getElementById('custProjectName').value.trim() || 'NA',
      projectStatus,
      startedDate: projectStatus === 'Started' ? new Date().toISOString() : '',
      endDate: projectStatus === 'Completed' ? new Date().toLocaleDateString('en-IN') : '',
      managerId: managerId,
      managerName: managerName
    };

    customers.push(customer);
    saveToStorage(STORAGE_KEYS.customers, customers);

    closeModal();
    loadCustomers();
    loadDashboardData();

    alert('Customer added successfully!');
  }
}

function viewCustomer(index) {
  const customers = getFromStorage(STORAGE_KEYS.customers);
  const customer = customers[index];
  const estimates = getFromStorage(STORAGE_KEYS.estimates);
  const feedbacks = getFromStorage(STORAGE_KEYS.feedback);
  
  // Get customer estimates by ID
  const customerEstimates = estimates.filter(est => 
    est.customerId === customer.id || est.customerEmail === customer.email || est.customerName === customer.name
  );
  
  // Get customer feedback
  const customerFeedback = feedbacks.filter(f => f.customerId === customer.id);
  
  let feedbackHtml = '';
  if (customerFeedback.length > 0) {
    feedbackHtml = `
      <div style="margin-top:20px; padding-top:20px; border-top:1px solid #333;">
        <h4 style="color:#c19a6b; margin-bottom:15px;"><i class="fas fa-comments"></i> Customer Feedback</h4>
        <div style="max-height:400px; overflow-y:auto;">
          ${customerFeedback.map((fb, fbIdx) => `
            <div style="background:#0a0a0a; padding:15px; border-radius:6px; margin-bottom:15px; border-left:3px solid #c19a6b;">
              <div style="display:flex; justify-content:space-between; margin-bottom:8px;">
                <small style="color:#888;"><i class="fas fa-clock"></i> ${fb.date}</small>
                <small style="color:${fb.read ? '#4CAF50' : '#FF9800'};">
                  <i class="fas fa-circle" style="font-size:8px;"></i> ${fb.read ? 'Read' : 'Unread'}
                </small>
              </div>
              <p style="color:#fff; margin:0 0 10px 0; line-height:1.6;">${fb.message}</p>
              ${fb.responses && fb.responses.length > 0 ? `
                <div style="margin-top:10px; padding-left:15px; border-left:2px solid #444;">
                  ${fb.responses.map((resp, respIdx) => `
                    <div style="margin-top:8px; background:#0d2818; padding:10px; border-radius:4px;">
                      <div style="display:flex; justify-content:space-between; margin-bottom:5px;">
                        <small style="color:#4CAF50; font-weight:bold;"><i class="fas fa-reply"></i> ${resp.responderRole === 'admin' ? 'Admin' : 'Manager'}</small>
                        <small style="color:#888;">${resp.date || 'Just now'}</small>
                      </div>
                      <p style="color:#ddd; margin:0; font-size:14px; line-height:1.5;">${resp.message}</p>
                    </div>
                  `).join('')}
                </div>
              ` : ''}
              <button onclick="replyToFeedback(${customer.id}, ${fb.id})" style="margin-top:10px; background:#c19a6b; color:#fff; border:none; padding:8px 16px; border-radius:6px; cursor:pointer; font-size:13px; font-weight:bold;">
                <i class="fas fa-reply"></i> Reply to Customer
              </button>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  } else {
    feedbackHtml = `
      <div style="margin-top:20px; padding-top:20px; border-top:1px solid #333;">
        <h4 style="color:#c19a6b; margin-bottom:15px;"><i class="fas fa-comments"></i> Customer Feedback</h4>
        <p style="color:#888;">No feedback received yet.</p>
      </div>
    `;
  }
  
  const modalBody = document.getElementById('modalBody');
  modalBody.innerHTML = `
    <h3 style="color:#c19a6b; margin-bottom:20px;">Customer Details</h3>
    <div style="line-height:2;">
      <p><strong>Customer ID:</strong> ${customer.id}</p>
      <p><strong>Name:</strong> ${customer.name}</p>
      <p><strong>Email (Login):</strong> ${customer.email}</p>
      <p><strong>Password:</strong> ${customer.password || 'Not Set'}</p>
      <p><strong>Phone:</strong> ${customer.phone}</p>
      <p><strong>Project Name:</strong> ${customer.projectName || 'N/A'}</p>
      <p><strong>Flat / Door Number:</strong> ${customer.flatNumber || 'N/A'}</p>
      <p><strong>Manager Name:</strong> ${customer.managerName || 'N/A'}</p>
      <p><strong>Estimates:</strong> ${customerEstimates.length}</p>
    </div>
    ${feedbackHtml}
  `;
  
  // Mark all feedback as read
  if (customerFeedback.length > 0) {
    customerFeedback.forEach(fb => fb.read = true);
    saveToStorage(STORAGE_KEYS.feedback, feedbacks);
    // Reload customers table to update unread badge
    loadCustomers();
  }
  
  document.getElementById('modal').style.display = 'block';
}

function replyToFeedback(customerId, feedbackId) {
  const user = getCurrentUser();
  if (user.role !== 'admin' && user.role !== 'manager') {
    alert('Only admin and manager can reply to feedback.');
    return;
  }
  
  const replyText = prompt('Enter your reply to the customer:');
  
  if (!replyText || replyText.trim() === '') {
    return; // User cancelled or entered empty text
  }
  
  const feedbacks = getFromStorage(STORAGE_KEYS.feedback);
  const feedback = feedbacks.find(f => f.id === feedbackId && f.customerId === customerId);
  
  if (!feedback) {
    alert('Feedback not found!');
    return;
  }
  
  // Initialize responses array if it doesn't exist
  if (!feedback.responses) {
    feedback.responses = [];
  }
  
  // Add the reply
  feedback.responses.push({
    id: Date.now(),
    message: replyText.trim(),
    responderRole: user.role,
    responderName: user.name,
    timestamp: new Date().toISOString(),
    date: new Date().toLocaleDateString()
  });
  
  // Mark as read
  feedback.read = true;
  
  // Save back to storage
  saveToStorage(STORAGE_KEYS.feedback, feedbacks);
  
  alert('Reply sent successfully!');
  
  // Close modal and reload to refresh the view
  closeModal();
  loadCustomers();
}

function editCustomer(index) {
  const user = getCurrentUser();
  if (user.role !== 'admin') {
    alert('Only admin can edit customers.');
    return;
  }
  
  const customers = getFromStorage(STORAGE_KEYS.customers);
  const customer = customers[index];
  
  // Get managers for dropdown
  const managers = getFromStorage(STORAGE_KEYS.managers);
  const managerOptions = managers.map(m => 
    `<option value="${m.id}" ${m.id == customer.managerId ? 'selected' : ''}>${m.name}</option>`
  ).join('');
  
  const modalBody = document.getElementById('modalBody');
  modalBody.innerHTML = `
    <h3 style="color:#c19a6b; margin-bottom:20px;">Edit Customer</h3>
    <form onsubmit="saveCustomer(event)">
      <input type="hidden" id="custEditId" value="${customer.id}">
      <div class="form-group">
        <label>Customer Name <span style="color:#f44336;">*</span></label>
        <input type="text" id="custName" value="${customer.name}" required placeholder="Enter customer name">
      </div>
      <div class="form-group">
        <label>Phone (10 digits) <span style="color:#f44336;">*</span></label>
        <input type="tel" id="custPhone" value="${customer.phone}" pattern="[0-9]{10}" maxlength="10" placeholder="1234567890" title="Please enter exactly 10 digits" required>
      </div>
      <div class="form-group">
        <label>Login ID</label>
        <input type="text" id="custEmail" value="${customer.email || 'NA'}" readonly style="width:100%; padding:12px; background:#111; border:1px solid #444; color:${customer.email && customer.email !== 'NA' ? '#4CAF50' : '#666'}; border-radius:6px; cursor:default;">
      </div>
      <div class="form-group">
        <label>Password</label>
        <input type="text" id="custPassword" value="${customer.password || 'NA'}" readonly style="width:100%; padding:12px; background:#111; border:1px solid #444; color:${customer.password && customer.password !== 'NA' ? '#4CAF50' : '#666'}; border-radius:6px; cursor:default;">
      </div>
      ${!customer.email || customer.email === 'NA' || !customer.password || customer.password === 'NA' ? `<div class="form-group">
        <label><input type="checkbox" id="custCreateLogin"> Create customer login</label>
      </div>` : ''}
      <div class="form-group">
        <label>Project Name</label>
        <input type="text" id="custProjectName" value="${customer.projectName || ''}" placeholder="Enter project name">
      </div>
      <div class="form-group">
        <label>Flat / Door Number</label>
        <input type="text" id="custFlatNumber" value="${customer.flatNumber || ''}" placeholder="e.g., B-204">
      </div>
      <div class="form-group">
        <label>Project Status</label>
        <select id="custProjectStatus" style="width:100%; padding:12px; background:#0a0a0a; border:1px solid #333; color:#fff; border-radius:6px;">
          <option value="Draft" ${customer.projectStatus === 'Draft' ? 'selected' : ''}>Draft</option>
          <option value="InProgress" ${(customer.projectStatus || 'InProgress') === 'InProgress' ? 'selected' : ''}>In Progress</option>
          <option value="OnHold" ${customer.projectStatus === 'OnHold' ? 'selected' : ''}>On Hold</option>
          <option value="Approved" ${customer.projectStatus === 'Approved' ? 'selected' : ''}>Approved</option>
          <option value="Started" ${customer.projectStatus === 'Started' ? 'selected' : ''}>Started</option>
          <option value="Rejected" ${customer.projectStatus === 'Rejected' ? 'selected' : ''}>Rejected</option>
          <option value="Completed" ${customer.projectStatus === 'Completed' ? 'selected' : ''}>Completed</option>
        </select>
      </div>
      <div class="form-group">
        <label>Assign Manager</label>
        <select id="custManagerId" style="width:100%; padding:12px; background:#0a0a0a; border:1px solid #333; color:#fff; border-radius:6px; font-size:14px;">
          <option value="">-- Select Manager --</option>
          ${managerOptions}
        </select>
      </div>
      <p style="color:#666;font-size:12px;margin-bottom:12px;"><span style="color:#f44336;">*</span> Required fields. All other fields default to NA if left blank.</p>
      <button type="submit" class="btn-primary">Update Customer</button>
    </form>
  `;
  
  document.getElementById('modal').style.display = 'block';
}

function deleteCustomer(index) {
  const user = getCurrentUser();
  if (user.role !== 'admin') {
    alert('Only admin can delete customers.');
    return;
  }
  
  if (confirm('Are you sure you want to delete this customer? The data will be archived and not permanently deleted.')) {
    const customers = getFromStorage(STORAGE_KEYS.customers);
    const deletedCustomers = getFromStorage(STORAGE_KEYS.deletedCustomers);
    
    // Move customer to deleted storage with deletion timestamp
    const customerToDelete = customers[index];
    customerToDelete.deletedAt = new Date().toISOString();
    customerToDelete.deletedBy = user.username;
    
    deletedCustomers.push(customerToDelete);
    customers.splice(index, 1);
    
    saveToStorage(STORAGE_KEYS.customers, customers);
    saveToStorage(STORAGE_KEYS.deletedCustomers, deletedCustomers);
    
    loadCustomers();
    loadDashboardData();
    
    alert('Customer archived successfully. Data is preserved in deleted customers storage.');
  }
}

console.log('✓ customers.js loaded');
