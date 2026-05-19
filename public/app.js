const authPage = document.getElementById('authPage');
const dashboardPage = document.getElementById('dashboardPage');
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const complaintForm = document.getElementById('complaintForm');
const listSection = document.getElementById('listSection');
const complaintSection = document.getElementById('complaintSection');
const complaintsBody = document.getElementById('complaintsBody');
const detailModal = document.getElementById('detailModal');
const complaintDetail = document.getElementById('complaintDetail');
const filterCategory = document.getElementById('filterCategory');
const filterStatus = document.getElementById('filterStatus');
const searchLocation = document.getElementById('searchLocation');
const complaintBtn = document.getElementById('complaintBtn');
const listBtn = document.getElementById('listBtn');
const logoutBtn = document.getElementById('logoutBtn');
const closeModal = document.getElementById('closeModal');
const updateStatusBtn = document.getElementById('updateStatusBtn');
const statusUpdateForm = document.getElementById('statusUpdateForm');
const summaryTotal = document.getElementById('summaryTotal');
const summaryPending = document.getElementById('summaryPending');
const summaryProgress = document.getElementById('summaryProgress');
const summaryResolved = document.getElementById('summaryResolved');
const userName = document.getElementById('userName');
const loginTabBtn = document.querySelector('.tab-btn[data-tab="login"]');
const registerTabBtn = document.querySelector('.tab-btn[data-tab="register"]');
const adminLoginForm = document.getElementById('adminLoginForm');
const adminLoginBtn = document.getElementById('adminLoginBtn');
const aiPreview = document.getElementById('aiPreview');
const appLoader = document.getElementById('appLoader');
const apiBaseUrl = globalThis.__API_BASE_URL__ || '';
const complaintStatuses = ['Pending', 'Under Review', 'In Progress', 'Resolved', 'Closed'];

let token = localStorage.getItem('token') || '';
let currentUser = null;
let allComplaints = [];
let selectedComplaint = null;
let activeRequests = 0;
let loaderTimer = null;
let loaderMessage = 'Loading your complaint workspace';

function readStoredUser() {
  try {
    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

currentUser = readStoredUser();

function showLoader() {
  activeRequests += 1;

  const loaderText = appLoader?.querySelector('.loader-copy strong');
  const loaderSubtext = appLoader?.querySelector('.loader-copy p');

  if (loaderText) {
    loaderText.textContent = loaderMessage;
  }

  if (loaderSubtext) {
    loaderSubtext.textContent = 'Fetching data, syncing updates, and preparing the dashboard.';
  }

  if (loaderTimer) {
    return;
  }

  loaderTimer = setTimeout(() => {
    appLoader?.classList.remove('hidden');
    loaderTimer = null;
  }, 120);
}

function hideLoader() {
  activeRequests = Math.max(0, activeRequests - 1);

  if (activeRequests > 0) {
    return;
  }

  if (loaderTimer) {
    clearTimeout(loaderTimer);
    loaderTimer = null;
  }

  appLoader?.classList.add('hidden');
}

function withLoader(message, action) {
  const previousMessage = loaderMessage;
  loaderMessage = message;

  return Promise.resolve()
    .then(action)
    .finally(() => {
      loaderMessage = previousMessage;
    });
}

function api(path, options = {}) {
  const url = path.startsWith('http') ? path : `${apiBaseUrl}${path}`;

  showLoader();

  return fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  }).then(async (response) => {
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const message = data.message || `Request failed with status ${response.status}`;
      throw new Error(message);
    }
    return data;
  }).finally(() => {
    hideLoader();
  });
}

function setAuthTab(tab) {
  const isLogin = tab === 'login';

  loginTabBtn?.classList.toggle('active', isLogin);
  registerTabBtn?.classList.toggle('active', !isLogin);
  loginForm?.classList.toggle('hidden', !isLogin);
  registerForm?.classList.toggle('hidden', isLogin);
}

function showAuthPage() {
  authPage?.classList.remove('hidden');
  dashboardPage?.classList.add('hidden');
  setAuthTab('login');
}

function showDashboard() {
  authPage?.classList.add('hidden');
  dashboardPage?.classList.remove('hidden');
  userName.textContent = currentUser?.role === 'admin' ? 'Admin' : currentUser?.name || 'User';
  complaintBtn?.classList.toggle('hidden', currentUser?.role === 'admin');
  complaintSection?.classList.remove('active');
  complaintSection?.classList.add('hidden');
  listSection?.classList.add('active');
  listSection?.classList.remove('hidden');
  const complaintName = document.getElementById('complaintName');
  const complaintEmail = document.getElementById('complaintEmail');

  if (complaintName && currentUser?.name) {
    complaintName.value = currentUser.name;
    complaintName.readOnly = true;
  }

  if (complaintEmail && currentUser?.email) {
    complaintEmail.value = currentUser.email;
    complaintEmail.readOnly = true;
  }

  updateSummary([]);
  loadComplaints();
}

function canEditComplaint(complaint) {
  return currentUser?.role === 'admin';
}

function updateSummary(complaints) {
  const counts = complaints.reduce(
    (accumulator, complaint) => {
      const status = complaint.status || 'Pending';
      accumulator.total += 1;

      if (status === 'Pending') accumulator.pending += 1;
      if (status === 'In Progress' || status === 'Under Review') accumulator.progress += 1;
      if (status === 'Resolved') accumulator.resolved += 1;

      return accumulator;
    },
    { total: 0, pending: 0, progress: 0, resolved: 0 }
  );

  if (summaryTotal) summaryTotal.textContent = String(counts.total);
  if (summaryPending) summaryPending.textContent = String(counts.pending);
  if (summaryProgress) summaryProgress.textContent = String(counts.progress);
  if (summaryResolved) summaryResolved.textContent = String(counts.resolved);
}

async function login() {
  const email = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;
  const status = document.getElementById('loginStatus');

  try {
    status.textContent = 'Signing in...';
    status.className = 'status subtle';

    const data = await withLoader('Signing you in', () =>
      api('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      })
    );

    token = data.token;
    currentUser = data.user;
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(currentUser));
    status.textContent = 'Login successful!';
    status.className = 'status success';
    showDashboard();
  } catch (error) {
    status.textContent = error.message === 'Invalid credentials'
      ? 'Invalid email or password. Please check your login details.'
      : error.message;
    status.className = 'status error';
  }
}

async function adminLogin() {
  const username = document.getElementById('adminUsername').value.trim();
  const password = document.getElementById('adminPassword').value;
  const status = document.getElementById('adminStatus');

  try {
    status.textContent = 'Signing in...';
    status.className = 'status subtle';

    const data = await withLoader('Signing in as admin', () =>
      api('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      })
    );

    token = data.token;
    currentUser = data.user;
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(currentUser));
    status.textContent = 'Admin login successful!';
    status.className = 'status success';
    showDashboard();
  } catch (error) {
    status.textContent = error.message === 'Invalid credentials'
      ? 'Invalid admin username or password.'
      : error.message;
    status.className = 'status error';
  }
}

async function register() {
  const name = document.getElementById('registerName').value.trim();
  const email = document.getElementById('registerEmail').value.trim();
  const password = document.getElementById('registerPassword').value;
  const status = document.getElementById('registerStatus');

  try {
    const data = await withLoader('Creating your account', () =>
      api('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password }),
      })
    );

    token = data.token;
    currentUser = data.user;
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(currentUser));
    status.textContent = 'Registration successful!';
    status.className = 'status success';
    showDashboard();
  } catch (error) {
    status.textContent = error.message;
    status.className = 'status error';
  }
}

function logout() {
  token = '';
  currentUser = null;
  selectedComplaint = null;
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  showAuthPage();
}

async function submitComplaint() {
  const name = document.getElementById('complaintName').value.trim();
  const email = document.getElementById('complaintEmail').value.trim();
  const title = document.getElementById('complaintTitle').value.trim();
  const description = document.getElementById('complaintDescription').value.trim();
  const category = document.getElementById('complaintCategory').value;
  const location = document.getElementById('complaintLocation').value.trim();
  const status = document.getElementById('complaintStatus');

  try {
    const data = await withLoader('Submitting your complaint', () =>
      api('/api/complaints', {
        method: 'POST',
        body: JSON.stringify({ name, email, title, description, category, location }),
      })
    );

    complaintForm.reset();
    status.textContent = 'Complaint submitted successfully!';
    status.className = 'status success';

    const analysis = data.complaint?.aiAnalysis;
    if (analysis?.priority) {
      document.getElementById('aiPriority').textContent = analysis.priority;
      document.getElementById('aiDepartment').textContent = analysis.department || '';
      document.getElementById('aiSummary').textContent = analysis.summary || '';
      document.getElementById('aiResponse').textContent = analysis.autoResponse || '';
      aiPreview?.classList.remove('hidden');
    }

    loadComplaints();
  } catch (error) {
    status.textContent = error.message;
    status.className = 'status error';
  }
}

async function loadComplaints() {
  try {
    const params = new URLSearchParams();
    if (filterCategory?.value) params.append('category', filterCategory.value);
    if (filterStatus?.value) params.append('status', filterStatus.value);
    if (searchLocation?.value.trim()) params.append('location', searchLocation.value.trim());

    const url = params.toString() ? `/api/complaints?${params.toString()}` : '/api/complaints';
    const data = await withLoader('Fetching complaints', () => api(url));
    allComplaints = data.complaints || [];
    updateSummary(allComplaints);
    renderComplaints();
  } catch (error) {
    complaintsBody.innerHTML = `<tr><td colspan="8" class="no-data">Error loading complaints: ${error.message}</td></tr>`;
    updateSummary([]);
  }
}

function renderComplaints() {
  if (!allComplaints.length) {
    complaintsBody.innerHTML = '<tr><td colspan="8" class="no-data">No complaints found</td></tr>';
    return;
  }

  complaintsBody.innerHTML = allComplaints
    .map((complaint) => {
      const date = new Date(complaint.createdAt).toLocaleDateString();
      const statusClass = complaint.status.toLowerCase().replace(/\s+/g, '-');
      const priority = complaint.aiAnalysis?.priority || 'N/A';
      const priorityClass = priority.toLowerCase();
      const idShort = complaint._id.slice(0, 8);
      const adminActions = currentUser?.role === 'admin'
        ? `
          <div class="admin-row-actions">
            <select class="row-status-select" id="status-${complaint._id}" aria-label="Update complaint status">
              ${complaintStatuses
                .map((status) => `<option value="${status}" ${status === complaint.status ? 'selected' : ''}>${status}</option>`)
                .join('')}
            </select>
            <button class="action-btn update-btn" type="button" onclick="updateComplaintStatusFromRow('${complaint._id}')">Update</button>
          </div>
        `
        : '';

      return `
        <tr>
          <td>${idShort}</td>
          <td>${complaint.title}</td>
          <td>${complaint.category}</td>
          <td>${complaint.location}</td>
          <td><span class="status-badge ${statusClass}">${complaint.status}</span></td>
          <td><span class="priority-badge ${priorityClass}">${priority}</span></td>
          <td>${date}</td>
          <td>
            <div class="table-actions">
              <button class="action-btn view-btn" type="button" onclick="viewComplaint('${complaint._id}')">View</button>
              ${adminActions}
            </div>
          </td>
        </tr>
      `;
    })
    .join('');
}

function viewComplaint(id) {
  const complaint = allComplaints.find((item) => item._id === id);
  if (!complaint) return;

  selectedComplaint = complaint;
  document.getElementById('newStatus').value = complaint.status;
  const editable = canEditComplaint(complaint);
  statusUpdateForm?.classList.toggle('hidden', !editable);
  updateStatusBtn.disabled = !editable;

  const analysis = complaint.aiAnalysis || {};
  complaintDetail.innerHTML = `
    <div class="detail-row"><div class="detail-label">Complaint ID</div><div class="detail-value">${complaint._id}</div></div>
    <div class="detail-row"><div class="detail-label">Title</div><div class="detail-value">${complaint.title}</div></div>
    <div class="detail-row"><div class="detail-label">Description</div><div class="detail-value">${complaint.description}</div></div>
    <div class="detail-row"><div class="detail-label">Name</div><div class="detail-value">${complaint.name}</div></div>
    <div class="detail-row"><div class="detail-label">Email</div><div class="detail-value">${complaint.email}</div></div>
    <div class="detail-row"><div class="detail-label">Category</div><div class="detail-value">${complaint.category}</div></div>
    <div class="detail-row"><div class="detail-label">Location</div><div class="detail-value">${complaint.location}</div></div>
    <div class="detail-row"><div class="detail-label">Status</div><div class="detail-value">${complaint.status}</div></div>
    <div class="detail-row"><div class="detail-label">Filed Date</div><div class="detail-value">${new Date(complaint.createdAt).toLocaleString()}</div></div>
    ${analysis.priority ? `
      <div style="margin-top: 24px; padding-top: 24px; border-top: 2px solid var(--border);">
        <h3 style="margin-bottom: 16px; color: var(--dark);">AI Analysis</h3>
        <div class="detail-row"><div class="detail-label">Priority</div><div class="detail-value"><span class="priority-badge ${analysis.priority.toLowerCase()}">${analysis.priority}</span></div></div>
        <div class="detail-row"><div class="detail-label">Recommended Department</div><div class="detail-value">${analysis.department || ''}</div></div>
        <div class="detail-row"><div class="detail-label">Summary</div><div class="detail-value">${analysis.summary || ''}</div></div>
        <div class="detail-row"><div class="detail-label">Auto Response</div><div class="detail-value">${analysis.autoResponse || ''}</div></div>
      </div>
    ` : ''}
  `;

  detailModal.classList.add('active');
}

async function updateComplaintStatus() {
  if (!selectedComplaint) return;

  const newStatus = document.getElementById('newStatus').value;
  try {
    await withLoader('Updating complaint status', () =>
      api(`/api/complaints/${selectedComplaint._id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: newStatus }),
      })
    );

    selectedComplaint.status = newStatus;
    detailModal.classList.remove('active');
    loadComplaints();
  } catch (error) {
    alert(`Error updating status: ${error.message}`);
  }
}

async function updateComplaintStatusFromRow(id) {
  const complaint = allComplaints.find((item) => item._id === id);
  const statusSelect = document.getElementById(`status-${id}`);

  if (!complaint || !statusSelect) return;

  try {
    const data = await withLoader('Updating complaint status', () =>
      api(`/api/complaints/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: statusSelect.value }),
      })
    );

    complaint.status = data.complaint?.status || statusSelect.value;
    renderComplaints();
    updateSummary(allComplaints);
  } catch (error) {
    alert(`Error updating status: ${error.message}`);
  }
}

loginForm.addEventListener('submit', (event) => {
  event.preventDefault();
  login();
});

registerForm.addEventListener('submit', (event) => {
  event.preventDefault();
  register();
});

complaintForm.addEventListener('submit', (event) => {
  event.preventDefault();
  submitComplaint();
});

loginTabBtn?.addEventListener('click', () => setAuthTab('login'));
registerTabBtn?.addEventListener('click', () => setAuthTab('register'));
adminLoginForm?.addEventListener('submit', (event) => {
  event.preventDefault();
  adminLogin();
});

complaintBtn.addEventListener('click', () => {
  complaintSection.classList.remove('hidden');
  complaintSection.classList.add('active');
  listSection.classList.add('hidden');
  listSection.classList.remove('active');
  aiPreview?.classList.add('hidden');
});

listBtn.addEventListener('click', () => {
  complaintSection.classList.add('hidden');
  complaintSection.classList.remove('active');
  listSection.classList.remove('hidden');
  listSection.classList.add('active');
  loadComplaints();
});

logoutBtn.addEventListener('click', logout);
closeModal.addEventListener('click', () => detailModal.classList.remove('active'));
updateStatusBtn.addEventListener('click', updateComplaintStatus);
detailModal.addEventListener('click', (event) => {
  if (event.target === detailModal) {
    detailModal.classList.remove('active');
  }
});

filterCategory.addEventListener('change', loadComplaints);
filterStatus.addEventListener('change', loadComplaints);
searchLocation.addEventListener('input', () => setTimeout(loadComplaints, 300));

globalThis.addEventListener('DOMContentLoaded', () => {
  appLoader?.classList.add('hidden');

  if (token && currentUser) {
    showDashboard();
    return;
  }

  showAuthPage();
});
