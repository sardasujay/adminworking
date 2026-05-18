// ============================================
// DASHBOARD MODULE
// ============================================
// Purpose: Dashboard statistics display and customer portal interface
//
// Features:
// - Role-based data filtering (admin/manager/customer)
// - Statistics cards (estimates, customers, projects, revenue)
// - Recent activity timeline
// - Customer portal with manager info and feedback system
// - Quick actions for customers
// - Bulk estimate downloads
//
// Dependencies: auth.js (getCurrentUser), storage.js, estimates.js, customers.js
// ============================================

/**
 * Updates the current date display in dashboard header
 * Formats date as "Day, Month Date, Year" (e.g., "Mon, Jan 1, 2024")
 */
function updateCurrentDate() {
  const dateEl = document.getElementById('currentDate');
  if (!dateEl) {
    console.error('currentDate element not found!');
    return;
  }
  const now = new Date();
  const options = { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' };
  dateEl.textContent = now.toLocaleDateString('en-US', options);
}

/**
 * Loads and displays dashboard data based on user role
 * - Admin: All data across system
 * - Manager: Data for assigned customers only
 * - Customer: Own data + manager info section with feedback
 * 
 * CALLS: getCurrentUser(), getFromStorage() [estimates/customers/projects], addManagerInfoSection(), loadRecentActivity()
 * CALLED BY: init.js on page load, navigation.js when switching to dashboard, after login
 * FLOW: Gets user → Filters data by role → Updates stats cards → Shows recent activity → Customer portal if applicable
 * 
 * Applies role-based filtering to estimates, customers, projects
 * Updates statistics cards and recent activity timeline
 */
function loadDashboardData() {
  try {
    const user = getCurrentUser();
    if (!user) {
      console.error('No current user found!');
      return;
    }
    
    let estimates = getFromStorage(STORAGE_KEYS.estimates);
    let customers = getFromStorage(STORAGE_KEYS.customers);
    let projects = getFromStorage(STORAGE_KEYS.projects);
    let managers = getFromStorage(STORAGE_KEYS.managers);
    
    // Filter data based on user role
    if (user.role === 'customer') {
      // Customer sees only their own data using customer ID
      const customerId = user.customerId || null;
      if (customerId) {
        estimates = estimates.filter(e => e.customerId === customerId);
        projects = projects.filter(p => p.customerId === customerId);
        // Add manager info section for customer
        addManagerInfoSection(customerId, managers, customers);
      } else {
        // Fallback for old customer accounts without customerId
        estimates = estimates.filter(e => e.customerEmail === user.email);
        projects = projects.filter(p => p.customerEmail === user.email);
        // Find customer by email for old accounts
        const customer = customers.find(c => c.email === user.email);
        if (customer && customer.id) {
          addManagerInfoSection(customer.id, managers, customers);
        } else {
          // Show basic dashboard without manager info
          addManagerInfoSection(null, managers, customers, user);
        }
      }
      
      // Hide stats grid and recent activity for customers
      const statsGrid = document.getElementById('statsGrid');
      if (statsGrid) statsGrid.style.display = 'none';
      
      const recentActivity = document.querySelector('.content-section');
      if (recentActivity) recentActivity.style.display = 'none';
    } else if (user.role === 'manager') {
      // Manager sees data for customers assigned to them
      const managerCustomerIds = customers
        .filter(c => c.managerId == user.managerId)
        .map(c => c.id);
      
      estimates = estimates.filter(e => managerCustomerIds.includes(e.customerId));
      
      // Filter projects by customer assignment (customerId-first, name fallback for legacy)
      projects = projects.filter(p => {
        if (p.customerId) {
          return managerCustomerIds.includes(p.customerId);
        }
        const projectCustomer = customers.find(c =>
          c.email === p.customerEmail || c.name === p.customer
        );
        return projectCustomer && managerCustomerIds.includes(projectCustomer.id);
      });
      
      // Filter customers to show only assigned ones
      customers = customers.filter(c => c.managerId == user.managerId);
      
      // Hide customer-specific sections for manager
      const managerInfoSection = document.getElementById('managerInfoSection');
      if (managerInfoSection) managerInfoSection.style.display = 'none';
      
      // Show stats grid and recent activity for manager
      const statsGrid = document.getElementById('statsGrid');
      if (statsGrid) statsGrid.style.display = 'grid';
      
      const recentActivity = document.querySelector('.content-section');
      if (recentActivity) recentActivity.style.display = 'block';
    } else {
      // Admin role
      // Hide customer-specific sections for admin
      const managerInfoSection = document.getElementById('managerInfoSection');
      if (managerInfoSection) managerInfoSection.style.display = 'none';
      
      // Show stats grid and recent activity for admin
      const statsGrid = document.getElementById('statsGrid');
      if (statsGrid) statsGrid.style.display = 'grid';
      
      const recentActivity = document.querySelector('.content-section');
      if (recentActivity) recentActivity.style.display = 'block';
    }
    
    // Update stats - check if elements exist first
    const totalEstEl = document.getElementById('totalEstimates');
    const totalCustEl = document.getElementById('totalCustomers');
    const activeProjEl = document.getElementById('activeProjects');
    const totalRevEl = document.getElementById('totalRevenue');
    
    if (totalEstEl) totalEstEl.textContent = estimates.length;
    
    if (totalCustEl) {
      if (user.role === 'admin' || user.role === 'manager') {
        totalCustEl.textContent = customers.length;
      } else {
        totalCustEl.textContent = '-';
      }
    }
    
    // Active Projects should show active/pending/draft estimates, not projects
    if (activeProjEl) {
      const activeEstimates = estimates.filter(e => 
        e.status === 'Draft' || e.status === 'Pending' || e.status === 'Follow Up' || e.status === 'InProgress' || e.status === 'FollowUp' || !e.status
      ).length;
      activeProjEl.textContent = activeEstimates;
    }
    
    // Calculate total revenue from approved and completed estimates only
    // Use approvedValue (contract value) when set by admin, otherwise fall back to estimate total
    const approvedEstimates = estimates.filter(e => e.status === 'Approved' || e.status === 'Completed');
    const totalRevenue = approvedEstimates.reduce((sum, est) => {
      const val = (est.approvedValue !== undefined && est.approvedValue !== null && est.approvedValue !== '')
        ? est.approvedValue : est.total;
      return sum + (parseFloat(val) || 0);
    }, 0);
    if (totalRevEl) totalRevEl.textContent = '₹' + totalRevenue.toLocaleString('en-IN');
    
    // Load recent activity
    loadRecentActivity(estimates, customers, projects);
  } catch (error) {
    console.error('Error in loadDashboardData:', error);
  }
}

/**
 * Displays recent activity timeline with estimates, customers, and projects
 * Shows the 5 most recent activities sorted by creation date
 * 
 * @param {Array} estimates - Array of estimate objects
 * @param {Array} customers - Array of customer objects
 * @param {Array} projects - Array of project objects
 */
function loadRecentActivity(estimates, customers, projects) {
  const activityList = document.getElementById('activityList');
  if (!activityList) {
    console.error('activityList element not found!');
    return;
  }
  
  const activities = [];
  
  // Get recent estimates
  estimates.slice(-5).reverse().forEach(est => {
    let customerName = 'Unknown';
    if (est.customerId) {
      const customer = customers.find(c => c.id === est.customerId);
      if (customer) customerName = customer.name;
    } else if (est.customerName) {
      customerName = est.customerName; // Fallback for old estimates
    }
    
    activities.push({
      icon: 'fa-file-invoice',
      text: `New estimate created for ${customerName} - ₹${est.total}`,
      time: est.date
    });
  });
  
  // Get recent customers
  customers.slice(-3).reverse().forEach(cust => {
    activities.push({
      icon: 'fa-user-plus',
      text: `New customer added: ${cust.name}`,
      time: new Date().toLocaleDateString()
    });
  });
  
  if (activities.length === 0) {
    activityList.innerHTML = '<div class="activity-item"><i class="fas fa-info-circle"></i><p>No recent activity</p></div>';
  } else {
    activityList.innerHTML = activities.slice(0, 8).map(activity => `
      <div class="activity-item">
        <i class="fas ${activity.icon}"></i>
        <div>
          <p>${activity.text}</p>
          <small style="color:#666;">${activity.time}</small>
        </div>
      </div>
    `).join('');
  }
}

/**
 * Creates the customer portal interface with manager information and feedback system
 * Displays assigned manager details, feedback timeline, and quick action buttons
 * 
 * @param {string|null} customerId - ID of the customer, or null for legacy accounts
 * @param {Array} managers - Array of manager objects
 * @param {Array} customers - Array of customer objects
 * @param {Object|null} user - User object for legacy fallback
 */
function addManagerInfoSection(customerId, managers, customers, user = null) {
  // Get customer data
  let customer = null;
  if (customerId) {
    customer = customers.find(c => c.id === customerId);
  } else if (user) {
    // Fallback: try to find by email from user object
    customer = customers.find(c => c.email === user.email);
  }
  
  if (!customer) {
    // Show a basic message if no customer found
    let managerSection = document.getElementById('managerInfoSection');
    if (!managerSection) {
      const dashboardPage = document.getElementById('dashboardPage');
      managerSection = document.createElement('div');
      managerSection.id = 'managerInfoSection';
      managerSection.style.marginBottom = '30px';
      dashboardPage.insertBefore(managerSection, dashboardPage.firstChild);
    }
    
    managerSection.innerHTML = `
      <div style="background:#c19a6b; padding:25px 30px; border-radius:12px; margin-bottom:25px; box-shadow:0 4px 12px rgba(193,154,107,0.2);">
        <h2 style="color:#fff; margin:0; font-size:24px;">
          <i class="fas fa-hand-sparkles"></i> Welcome to Your Customer Portal!
        </h2>
        <p style="color:#f5f5f5; margin:10px 0 0 0;">Please contact admin to complete your profile setup.</p>
      </div>
    `;
    return;
  }
  
  // Get manager data
  const manager = managers.find(m => m.id == customer.managerId);
  
  // Get customer feedback for timeline
  const feedbacks = getFromStorage(STORAGE_KEYS.feedback);
  const customerFeedback = feedbacks.filter(f => f.customerId === customerId).sort((a, b) => b.id - a.id);
  
  // Get estimates count for quick actions
  const estimates = getFromStorage(STORAGE_KEYS.estimates);
  const customerEstimates = estimates.filter(e => e.customerId === customerId);
  
  // Find or create the manager info section
  let managerSection = document.getElementById('managerInfoSection');
  if (!managerSection) {
    // Insert at the top of dashboard page (before or instead of stats grid)
    const dashboardPage = document.getElementById('dashboardPage');
    managerSection = document.createElement('div');
    managerSection.id = 'managerInfoSection';
    managerSection.style.marginBottom = '30px';
    dashboardPage.insertBefore(managerSection, dashboardPage.firstChild);
  }
  
  // Build the welcome banner
  const welcomeHtml = `
    <div style="background:linear-gradient(135deg, #c19a6b 0%, #8b7355 100%); padding:25px 30px; border-radius:12px; margin-bottom:25px; box-shadow:0 4px 12px rgba(193,154,107,0.2);">
      <h2 style="color:#fff; margin:0 0 8px 0; font-size:28px;">
        <i class="fas fa-hand-sparkles"></i> Welcome back, ${customer.name}!
      </h2>
      ${customer.projectName ? `
        <p style="color:#f5f5f5; margin:0; font-size:16px; display:flex; align-items:center; gap:8px;">
          <i class="fas fa-home"></i> 
          <strong>Project:</strong> ${customer.projectName}
          <span style="background:rgba(255,255,255,0.3); padding:3px 12px; border-radius:15px; font-size:13px; margin-left:10px;">
            <i class="fas fa-hammer"></i> ${customer.projectStatus || 'In Progress'}
          </span>
        </p>
      ` : ''}
    </div>
  `;
  
  // Build Quick Actions Panel
  const quickActionsHtml = `
    <div style="background:#0a0a0a; padding:20px; border-radius:10px; border:1px solid #333; margin-bottom:25px;">
      <h3 style="color:#c19a6b; margin:0 0 15px 0; font-size:18px;">
        <i class="fas fa-bolt"></i> Quick Actions
      </h3>
      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(200px, 1fr)); gap:12px;">
        <button onclick="scrollToFeedback()" style="background:#c19a6b; color:#fff; border:none; padding:12px 16px; border-radius:8px; cursor:pointer; font-size:14px; font-weight:bold; display:flex; align-items:center; gap:10px; transition:all 0.3s;">
          <i class="fas fa-question-circle"></i> Need Help?
        </button>
        ${customerEstimates.length > 0 ? `
        <button onclick="downloadAllEstimates()" style="background:#4CAF50; color:#fff; border:none; padding:12px 16px; border-radius:8px; cursor:pointer; font-size:14px; font-weight:bold; display:flex; align-items:center; gap:10px; transition:all 0.3s;">
          <i class="fas fa-download"></i> Download All Estimates
        </button>
        ` : ''}
        ${manager && manager.phone ? `
        <a href="tel:${manager.phone}" style="background:#2196F3; color:#fff; border:none; padding:12px 16px; border-radius:8px; cursor:pointer; font-size:14px; font-weight:bold; display:flex; align-items:center; gap:10px; text-decoration:none; transition:all 0.3s;">
          <i class="fas fa-phone"></i> Contact Manager
        </a>
        ` : ''}
      </div>
    </div>
  `;
  
  // Build manager info card
  let managerCardHtml = '';
  if (manager) {
    managerCardHtml = `
      <div style="background:#111; padding:25px; border-radius:10px; border:1px solid #333; margin-bottom:25px;">
        <h3 style="color:#c19a6b; margin:0 0 20px 0; font-size:20px;">
          <i class="fas fa-user-tie"></i> Your Assigned Manager
        </h3>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:20px;">
          <div style="background:#0a0a0a; padding:15px; border-radius:8px;">
            <p style="color:#888; margin:0 0 8px 0; font-size:13px;">Manager Name</p>
            <p style="color:#c19a6b; font-weight:bold; font-size:18px; margin:0;">
              <i class="fas fa-user-circle"></i> ${manager.name}
            </p>
          </div>
          <div style="background:#0a0a0a; padding:15px; border-radius:8px;">
            <p style="color:#888; margin:0 0 8px 0; font-size:13px;">Contact Number</p>
            <p style="color:#c19a6b; font-weight:bold; font-size:18px; margin:0;">
              <i class="fas fa-phone-alt"></i> 
              <a href="tel:${manager.phone || ''}" style="color:#c19a6b; text-decoration:none;">
                ${manager.phone || 'N/A'}
              </a>
            </p>
          </div>
        </div>
      </div>
    `;
  }
  
  // Build feedback section with timeline
  const feedbackHtml = `
    <div style="background:#111; padding:25px; border-radius:10px; border:1px solid #333;">
      <h3 style="color:#c19a6b; margin:0 0 20px 0; font-size:20px;" id="feedbackSection">
        <i class="fas fa-comments"></i> Communication Center
      </h3>
      
      <!-- Send New Feedback -->
      <div style="background:#0a0a0a; padding:20px; border-radius:8px; margin-bottom:25px;">
        <h4 style="color:#c19a6b; margin:0 0 15px 0; font-size:16px;">
          <i class="fas fa-paper-plane"></i> Send New Message
        </h4>
        <form onsubmit="submitFeedback(event)" style="display:flex; flex-direction:column; gap:12px;">
          <textarea 
            id="feedbackMessage" 
            placeholder="Write your feedback, question, or concern here..." 
            maxlength="1000"
            style="width:100%; min-height:120px; padding:15px; background:#111; border:1px solid #333; color:#fff; border-radius:8px; font-size:14px; resize:vertical; font-family:inherit;"
            required
          ></textarea>
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <small style="color:#888; font-size:12px;">
              <i class="fas fa-info-circle"></i> Maximum 1000 characters
            </small>
            <button type="submit" class="btn-primary" style="background:#c19a6b; padding:12px 24px; border:none; border-radius:8px; color:#fff; font-weight:bold; cursor:pointer; display:flex; align-items:center; gap:8px;">
              <i class="fas fa-paper-plane"></i> Send Message
            </button>
          </div>
        </form>
        <span id="feedbackStatus" style="color:#4CAF50; display:none; margin-top:10px; font-size:14px;">
          <i class="fas fa-check-circle"></i> Message sent successfully!
        </span>
      </div>
      
      <!-- Communication History Timeline -->
      ${customerFeedback.length > 0 ? `
        <div style="border-top:1px solid #333; padding-top:25px;">
          <h4 style="color:#c19a6b; margin:0 0 20px 0; font-size:16px;">
            <i class="fas fa-history"></i> Communication History
          </h4>
          <div style="max-height:500px; overflow-y:auto; padding-right:10px;">
            ${customerFeedback.map(fb => `
              <div style="position:relative; padding-left:30px; margin-bottom:25px; border-left:2px solid #c19a6b;">
                <!-- Timeline Dot -->
                <div style="position:absolute; left:-6px; top:0; width:10px; height:10px; background:#c19a6b; border-radius:50%; box-shadow:0 0 0 3px #0a0a0a;"></div>
                
                <!-- Your Message -->
                <div style="background:#1a1a1a; padding:15px; border-radius:8px; margin-bottom:12px;">
                  <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
                    <span style="color:#4CAF50; font-weight:bold; font-size:13px;">
                      <i class="fas fa-user"></i> You
                    </span>
                    <span style="color:#888; font-size:12px;">
                      <i class="fas fa-clock"></i> ${fb.date}
                    </span>
                  </div>
                  <p style="color:#fff; margin:0; line-height:1.6; font-size:14px;">${fb.message}</p>
                </div>
                
                <!-- Responses -->
                ${fb.responses && fb.responses.length > 0 ? `
                  ${fb.responses.map(resp => `
                    <div style="background:#0d2818; padding:15px; border-radius:8px; margin-left:20px; margin-bottom:8px; border-left:3px solid #4CAF50;">
                      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                        <span style="color:#4CAF50; font-weight:bold; font-size:13px;">
                          <i class="fas fa-reply"></i> ${resp.responderRole === 'admin' ? 'Admin' : 'Manager'} Response
                        </span>
                        <span style="color:#888; font-size:12px;">
                          <i class="fas fa-clock"></i> ${resp.date || 'Just now'}
                        </span>
                      </div>
                      <p style="color:#e0e0e0; margin:0; line-height:1.6; font-size:14px;">${resp.message}</p>
                    </div>
                  `).join('')}
                ` : `
                  <div style="margin-left:20px; padding:10px; background:#1a1a1a; border-radius:6px; border:1px dashed #444;">
                    <small style="color:#888; font-style:italic;">
                      <i class="fas fa-hourglass-half"></i> Waiting for response...
                    </small>
                  </div>
                `}
              </div>
            `).join('')}
          </div>
        </div>
      ` : `
        <div style="border-top:1px solid #333; padding-top:20px;">
          <p style="color:#888; text-align:center; padding:20px;">
            <i class="fas fa-inbox"></i><br>
            No messages yet. Send your first message above!
          </p>
        </div>
      `}
    </div>
  `;
  
  // Combine everything
  managerSection.innerHTML = welcomeHtml + quickActionsHtml + managerCardHtml + feedbackHtml;
}

/**
 * Handles customer feedback form submission
 * Saves feedback to customer record with timestamp and marks as unread
 * Updates UI to show new feedback in timeline
 * 
 * @param {Event} event - Form submit event
 */
function submitFeedback(event) {
  event.preventDefault();
  
  const user = getCurrentUser();
  const message = document.getElementById('feedbackMessage').value.trim();
  
  if (!message) {
    alert('Please enter your feedback message.');
    return;
  }
  
  const customers = getFromStorage(STORAGE_KEYS.customers);
  const customer = customers.find(c => c.id === user.customerId);
  
  if (!customer) {
    alert('Customer data not found!');
    return;
  }
  
  const feedback = {
    id: Date.now(),
    customerId: user.customerId,
    customerName: customer.name,
    customerEmail: customer.email,
    managerId: customer.managerId,
    message: message,
    timestamp: new Date().toISOString(),
    date: new Date().toLocaleDateString(),
    read: false,
    responses: []
  };
  
  const feedbacks = getFromStorage(STORAGE_KEYS.feedback);
  feedbacks.push(feedback);
  saveToStorage(STORAGE_KEYS.feedback, feedbacks);
  
  // Clear form and show success message
  document.getElementById('feedbackMessage').value = '';
  const statusEl = document.getElementById('feedbackStatus');
  statusEl.style.display = 'inline';
  
  // Reload dashboard to show new feedback in timeline
  setTimeout(() => {
    statusEl.style.display = 'none';
    loadDashboardData(); // Refresh to show new feedback
  }, 2000);
}

// Scroll to feedback section
/**
 * Scrolls to the feedback section on the dashboard
 * Used by quick action buttons in customer portal
 */
function scrollToFeedback() {
  const feedbackSection = document.getElementById('feedbackSection');
  if (feedbackSection) {
    feedbackSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    // Focus on textarea
    setTimeout(() => {
      const textarea = document.getElementById('feedbackMessage');
      if (textarea) textarea.focus();
    }, 500);
  }
}

// Download all estimates for customer
/**
 * Downloads all estimates for the current customer as a single Excel file
 * Creates a workbook with separate sheets for each estimate
 * Each sheet contains estimate header and product breakdown
 */
function downloadAllEstimates() {
  const user = getCurrentUser();
  if (!user || user.role !== 'customer') {
    alert('This feature is only available for customers.');
    return;
  }
  
  const estimates = getFromStorage(STORAGE_KEYS.estimates);
  const customerEstimates = estimates.filter(e => e.customerId === user.customerId);
  
  if (customerEstimates.length === 0) {
    alert('No estimates available to download.');
    return;
  }
  
  // Download each estimate
  customerEstimates.forEach((est, idx) => {
    setTimeout(() => {
      downloadEstimateExcel(estimates.indexOf(est));
    }, idx * 500); // Stagger downloads by 500ms
  });
  
  alert(`Downloading ${customerEstimates.length} estimate(s)...`);
}

console.log('✓ dashboard.js loaded');
