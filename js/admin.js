/* ═══════════════════════════════════════════════════════════
   ADMIN PANEL LOGIC (admin.js)
   
   This file handles all admin panel functionality.
   DO NOT define KEYS, logout, getSession, or any shared globals here.
   Use adminGetData() and adminSaveData() helper functions defined below.
   ═══════════════════════════════════════════════════════════ */

// ═══════════════════════════════════════════════════════════
// LOCAL HELPERS (Admin panel specific)
// ═══════════════════════════════════════════════════════════

function adminGetData(key) {
  const data = localStorage.getItem(key);
  return data ? JSON.parse(data) : (key === KEYS.jobs || key === KEYS.submissions ? [] : {});
}

function adminSaveData(key, data) {
  localStorage.setItem(key, JSON.stringify(data));
}

function formatDate(timestamp) {
  const date = new Date(timestamp);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function showAdminToast(message, type = 'success') {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  document.body.appendChild(toast);
  
  setTimeout(() => toast.remove(), 4000);
}

function setupAdminLayout() {
  const session = getSession();
  if (!session || session.role !== 'admin') {
    window.location.href = '../index.html';
    return;
  }

  const userEmail = document.querySelector('.admin-topbar-user');
  if (userEmail) {
    userEmail.textContent = session.email;
  }

  const sidebarLinks = document.querySelectorAll('.admin-sidebar-link');
  const currentPage = document.body.dataset.page;
  
  sidebarLinks.forEach(link => {
    link.classList.remove('active');
    const href = link.getAttribute('href') || link.dataset.page;
    if (href && href.includes(currentPage)) {
      link.classList.add('active');
    }
  });

  const logoutBtn = document.querySelector('.admin-logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', logout);
  }

  const hamburger = document.querySelector('.hamburger');
  const sidebar = document.querySelector('.admin-sidebar');
  if (hamburger && sidebar) {
    hamburger.addEventListener('click', () => {
      sidebar.classList.toggle('active');
    });
    document.addEventListener('click', (e) => {
      if (!sidebar.contains(e.target) && !hamburger.contains(e.target)) {
        sidebar.classList.remove('active');
      }
    });
  }
}

function initAdminDashboard() {
  const users = adminGetData(KEYS.users);
  const submissions = adminGetData(KEYS.submissions);
  const jobs = adminGetData(KEYS.jobs);

  const totalUsers = users.filter(u => u.role === 'user').length;
  const totalSubmissions = submissions.length;
  const activeJobs = jobs.filter(j => j.isActive).length;
  const shortlistRate = submissions.length > 0 
    ? Math.round((submissions.filter(s => s.status === 'Shortlisted').length / submissions.length) * 100) 
    : 0;

  document.getElementById('totalUsersCard').textContent = totalUsers;
  document.getElementById('totalSubmissionsCard').textContent = totalSubmissions;
  document.getElementById('activeJobsCard').textContent = activeJobs;
  document.getElementById('shortlistRateCard').textContent = shortlistRate + '%';

  const jobCounts = {};
  submissions.forEach(sub => {
    jobCounts[sub.jobTitle] = (jobCounts[sub.jobTitle] || 0) + 1;
  });

  const topJobs = Object.entries(jobCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const chartContainer = document.getElementById('jobsChart');
  chartContainer.innerHTML = '';
  
  if (topJobs.length === 0) {
    chartContainer.innerHTML = '<p style="color: var(--text-secondary); text-align: center; padding: 20px;">No submissions yet</p>';
  } else {
    const maxCount = Math.max(...topJobs.map(([_, count]) => count));
    topJobs.forEach(([jobTitle, count]) => {
      const percentage = (count / maxCount) * 100;
      const bar = document.createElement('div');
      bar.className = 'chart-bar';
      bar.innerHTML = `
        <div class="chart-label">${jobTitle}</div>
        <div class="chart-bar-fill" style="width: ${percentage}%">${count}</div>
        <div class="chart-value">${count}</div>
      `;
      chartContainer.appendChild(bar);
    });
  }

  const tableBody = document.querySelector('#recentSubmissionsTable tbody');
  tableBody.innerHTML = '';

  const recent = submissions.slice(-10).reverse();
  recent.forEach(sub => {
    const row = document.createElement('tr');
    const statusBadgeClass = sub.status === 'Shortlisted' ? 'badge-success' : 'badge-danger';
    row.innerHTML = `
      <td>${sub.userName}</td>
      <td>${sub.jobTitle}</td>
      <td><strong>${sub.score}%</strong></td>
      <td><span class="badge ${statusBadgeClass}">${sub.status}</span></td>
      <td>${formatDate(sub.submittedAt)}</td>
    `;
    tableBody.appendChild(row);
  });
}

function initAdminJobs() {
  let jobs = adminGetData(KEYS.jobs);
  let editingJobId = null;
  
  const keywordInput = document.getElementById('keywordInput');
  const keywordAddBtn = document.getElementById('keywordAddBtn');
  const keywordChips = document.getElementById('keywordChips');

  function renderKeywordChips(keywords = []) {
    keywordChips.innerHTML = '';
    keywords.forEach((kw, idx) => {
      const chip = document.createElement('div');
      chip.className = 'keyword-chip';
      chip.innerHTML = `${kw} <span class="keyword-chip-close" onclick="removeKeyword(${idx})">×</span>`;
      keywordChips.appendChild(chip);
    });
  }

  window.removeKeyword = (idx) => {
    const currentKeywords = Array.from(keywordChips.querySelectorAll('.keyword-chip')).map(el => el.textContent.trim().slice(0, -1));
    currentKeywords.splice(idx, 1);
    renderKeywordChips(currentKeywords);
  };

  function addKeyword() {
    const keyword = keywordInput.value.trim();
    if (keyword) {
      const currentKeywords = Array.from(keywordChips.querySelectorAll('.keyword-chip')).map(el => el.textContent.trim().slice(0, -1));
      if (!currentKeywords.includes(keyword)) {
        currentKeywords.push(keyword);
        renderKeywordChips(currentKeywords);
      }
      keywordInput.value = '';
    }
  }

  keywordAddBtn.addEventListener('click', addKeyword);
  keywordInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addKeyword();
    }
  });

  // Render job cards
  function renderJobCards() {
    const container = document.getElementById('jobsList');
    container.innerHTML = '';

    jobs.forEach(job => {
      const card = document.createElement('div');
      card.className = 'job-card';
      const statusBadge = job.isActive ? '<span class="badge badge-success">Active</span>' : '<span class="badge badge-danger">Inactive</span>';
      card.innerHTML = `
        <div class="job-card-title">${job.title}</div>
        <div class="job-card-meta">
          <span class="job-card-badge">${job.keywords.length} Skills</span>
          <span class="job-card-badge">${job.threshold}% Threshold</span>
          ${statusBadge}
        </div>
        <div class="job-card-actions">
          <button class="btn btn-primary btn-small" onclick="editJob('${job.id}')">Edit</button>
          <button class="btn btn-secondary btn-small" onclick="toggleJobStatus('${job.id}')">${job.isActive ? 'Deactivate' : 'Activate'}</button>
          <button class="btn btn-danger btn-small" onclick="deleteJob('${job.id}')">Delete</button>
        </div>
      `;
      container.appendChild(card);
    });
  }

  window.editJob = (jobId) => {
    const job = jobs.find(j => j.id === jobId);
    if (job) {
      editingJobId = jobId;
      document.getElementById('jobTitle').value = job.title;
      document.getElementById('jobDescription').value = job.description;
      document.getElementById('jobThreshold').value = job.threshold;
      renderKeywordChips(job.keywords);
      document.querySelector('.form-actions button').textContent = 'Update Job';
      document.querySelector('.job-form').scrollIntoView();
    }
  };

  window.toggleJobStatus = (jobId) => {
    const job = jobs.find(j => j.id === jobId);
    if (job) {
      job.isActive = !job.isActive;
      adminSaveData(KEYS.jobs, jobs);
      renderJobCards();
      showAdminToast(`Job ${job.isActive ? 'activated' : 'deactivated'}`);
    }
  };

  window.deleteJob = (jobId) => {
    if (confirm('Are you sure you want to delete this job?')) {
      jobs = jobs.filter(j => j.id !== jobId);
      adminSaveData(KEYS.jobs, jobs);
      renderJobCards();
      showAdminToast('Job deleted');
    }
  };

  // Save job form
  const jobForm = document.getElementById('jobForm');
  jobForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const title = document.getElementById('jobTitle').value.trim();
    const description = document.getElementById('jobDescription').value.trim();
    const threshold = parseInt(document.getElementById('jobThreshold').value);
    const keywords = Array.from(keywordChips.querySelectorAll('.keyword-chip')).map(el => el.textContent.trim().slice(0, -1));

    if (!title || !description || !threshold || keywords.length === 0) {
      showAdminToast('All fields are required', 'error');
      return;
    }

    if (editingJobId) {
      const job = jobs.find(j => j.id === editingJobId);
      if (job) {
        job.title = title;
        job.description = description;
        job.threshold = threshold;
        job.keywords = keywords;
        editingJobId = null;
      }
    } else {
      jobs.push({
        id: generateId(),
        title,
        description,
        threshold,
        keywords,
        isActive: true,
        createdAt: Date.now()
      });
    }

    adminSaveData(KEYS.jobs, jobs);
    jobForm.reset();
    renderKeywordChips([]);
    document.querySelector('.form-actions button').textContent = 'Add Job';
    renderJobCards();
    showAdminToast(editingJobId ? 'Job updated' : 'Job created');
  });

  renderJobCards();
}

// ═══════════════════════════════════════════════════════════
// ADMIN USERS MANAGEMENT
// ═══════════════════════════════════════════════════════════

/**
 * Initialize users management page
 */
function initAdminUsers() {
  let users = adminGetData(KEYS.users);
  const submissions = adminGetData(KEYS.submissions);
  const searchInput = document.getElementById('userSearchInput');

  function renderUsersTable(filteredUsers = null) {
    const tableBody = document.querySelector('#usersTable tbody');
    tableBody.innerHTML = '';

    const displayUsers = filteredUsers || users.filter(u => u.role === 'user');

    displayUsers.forEach((user, idx) => {
      const userSubmissions = submissions.filter(s => s.userId === user.id).length;
      const row = document.createElement('tr');
      const statusBtn = user.isActive 
        ? '<button class="btn btn-danger btn-small" onclick="toggleUserStatus(\'' + user.id + '\')">Deactivate</button>'
        : '<button class="btn btn-success btn-small" onclick="toggleUserStatus(\'' + user.id + '\')">Activate</button>';
      
      row.innerHTML = `
        <td>${idx + 1}</td>
        <td>${user.fullName}</td>
        <td>${user.email}</td>
        <td>${formatDate(user.createdAt)}</td>
        <td>${userSubmissions}</td>
        <td><span class="badge ${user.isActive ? 'badge-success' : 'badge-danger'}">${user.isActive ? 'Active' : 'Inactive'}</span></td>
        <td>
          <div class="user-action-buttons">
            ${statusBtn}
            <button class="btn btn-danger btn-small" onclick="deleteUser('${user.id}')">Delete</button>
          </div>
        </td>
      `;
      tableBody.appendChild(row);
    });
  }

  window.toggleUserStatus = (userId) => {
    const user = users.find(u => u.id === userId);
    if (user) {
      user.isActive = !user.isActive;
      adminSaveData(KEYS.users, users);
      renderUsersTable();
      showAdminToast(`User ${user.isActive ? 'activated' : 'deactivated'}`);
    }
  };

  window.deleteUser = (userId) => {
    if (confirm('Are you sure? This will also delete all their submissions.')) {
      users = users.filter(u => u.id !== userId);
      let submissions = adminGetData(KEYS.submissions);
      submissions = submissions.filter(s => s.userId !== userId);
      adminSaveData(KEYS.users, users);
      adminSaveData(KEYS.submissions, submissions);
      renderUsersTable();
      showAdminToast('User and their submissions deleted');
    }
  };

  // Search
  searchInput.addEventListener('input', (e) => {
    const query = e.target.value.toLowerCase();
    const filtered = users.filter(u => 
      u.role === 'user' && (
        u.fullName.toLowerCase().includes(query) || 
        u.email.toLowerCase().includes(query)
      )
    );
    renderUsersTable(filtered);
  });

  renderUsersTable();
}

// ═══════════════════════════════════════════════════════════
// ADMIN SUBMISSIONS MANAGEMENT
// ═══════════════════════════════════════════════════════════

/**
 * Initialize submissions management page
 */
function initAdminSubmissions() {
  let submissions = adminGetData(KEYS.submissions);
  const jobs = adminGetData(KEYS.jobs);

  const jobFilter = document.getElementById('submissionJobFilter');
  const statusFilter = document.getElementById('submissionStatusFilter');
  const candidateSearch = document.getElementById('candidateSearch');

  // Populate job filter
  jobFilter.innerHTML = '<option value="">All Jobs</option>';
  jobs.forEach(job => {
    const option = document.createElement('option');
    option.value = job.id;
    option.textContent = job.title;
    jobFilter.appendChild(option);
  });

  function renderSubmissionsTable(filtered = null) {
    const tableBody = document.querySelector('#submissionsTable tbody');
    tableBody.innerHTML = '';

    const displaySubmissions = filtered || submissions;

    displaySubmissions.forEach((sub, idx) => {
      const row = document.createElement('tr');
      const statusBadgeClass = sub.status === 'Shortlisted' ? 'badge-success' : 'badge-danger';
      row.innerHTML = `
        <td>${idx + 1}</td>
        <td>${sub.userName}</td>
        <td>${sub.jobTitle}</td>
        <td><strong>${sub.score}%</strong></td>
        <td><span class="badge ${statusBadgeClass}">${sub.status}</span></td>
        <td>${sub.fileName}</td>
        <td>${formatDate(sub.submittedAt)}</td>
        <td><button class="btn btn-primary btn-small" onclick="viewSubmission('${sub.id}')">View</button></td>
      `;
      tableBody.appendChild(row);
    });
  }

  window.viewSubmission = (submissionId) => {
    const submission = submissions.find(s => s.id === submissionId);
    if (submission) {
      const modal = document.getElementById('submissionModal');
      
      // Populate modal
      document.getElementById('submissionCandidate').textContent = submission.userName;
      document.getElementById('submissionEmail').textContent = submission.userEmail;
      document.getElementById('submissionJob').textContent = submission.jobTitle;
      document.getElementById('submissionFile').textContent = submission.fileName;
      document.getElementById('submissionDate').textContent = formatDate(submission.submittedAt);

      // Gauge
      const gaugeContainer = document.getElementById('submissionGaugeContainer');
      gaugeContainer.innerHTML = '';
      const svg = createAdminGaugeSVG(submission.score);
      gaugeContainer.appendChild(svg);

      // Keywords
      const matchedList = document.getElementById('submissionMatchedKeywords');
      matchedList.innerHTML = '';
      submission.matchedKeywords.forEach(kw => {
        const chip = document.createElement('div');
        chip.className = 'chip chip-green';
        chip.innerHTML = `✓ ${kw}`;
        matchedList.appendChild(chip);
      });

      const missingList = document.getElementById('submissionMissingKeywords');
      missingList.innerHTML = '';
      submission.missingKeywords.forEach(kw => {
        const chip = document.createElement('div');
        chip.className = 'chip chip-red';
        chip.innerHTML = `✗ ${kw}`;
        missingList.appendChild(chip);
      });

      modal.classList.add('active');
    }
  };

  // Close modal
  document.getElementById('submissionModal').addEventListener('click', (e) => {
    if (e.target.id === 'submissionModal' || e.target.className === 'modal-close') {
      document.getElementById('submissionModal').classList.remove('active');
    }
  });

  // Filters
  function applyFilters() {
    let filtered = submissions;

    if (jobFilter.value) {
      filtered = filtered.filter(s => s.jobId === jobFilter.value);
    }

    if (statusFilter.value) {
      filtered = filtered.filter(s => s.status === statusFilter.value);
    }

    if (candidateSearch.value) {
      const query = candidateSearch.value.toLowerCase();
      filtered = filtered.filter(s => s.userName.toLowerCase().includes(query));
    }

    renderSubmissionsTable(filtered);
  }

  jobFilter.addEventListener('change', applyFilters);
  statusFilter.addEventListener('change', applyFilters);
  candidateSearch.addEventListener('input', applyFilters);

  // Export CSV
  document.getElementById('exportCsvBtn').addEventListener('click', () => {
    const headers = ['#', 'Candidate', 'Job Role', 'Score', 'Status', 'File', 'Date'];
    const rows = submissions.map((sub, idx) => [
      idx + 1,
      sub.userName,
      sub.jobTitle,
      sub.score + '%',
      sub.status,
      sub.fileName,
      formatDate(sub.submittedAt)
    ]);

    let csv = headers.join(',') + '\n';
    rows.forEach(row => {
      csv += row.map(cell => '"' + cell + '"').join(',') + '\n';
    });

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'submissions_' + new Date().toISOString().split('T')[0] + '.csv';
    a.click();
    URL.revokeObjectURL(url);
    showAdminToast('CSV exported');
  });

  renderSubmissionsTable();
}

/**
 * Create smaller gauge SVG for submission modal
 */
function createAdminGaugeSVG(score) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 160 160');
  svg.setAttribute('class', 'submission-gauge-svg');
  
  let color = '#EF4444';
  if (score >= 40 && score < 70) color = '#F59E0B';
  if (score >= 70) color = '#10B981';

  const bgCircle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  bgCircle.setAttribute('cx', '80');
  bgCircle.setAttribute('cy', '80');
  bgCircle.setAttribute('r', '50');
  bgCircle.setAttribute('fill', 'none');
  bgCircle.setAttribute('stroke', '#E2E8F0');
  bgCircle.setAttribute('stroke-width', '6');
  svg.appendChild(bgCircle);

  const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  circle.setAttribute('cx', '80');
  circle.setAttribute('cy', '80');
  circle.setAttribute('r', '50');
  circle.setAttribute('fill', 'none');
  circle.setAttribute('stroke', color);
  circle.setAttribute('stroke-width', '6');
  circle.setAttribute('transform', 'rotate(-90 80 80)');
  circle.setAttribute('stroke-dasharray', '314');
  circle.setAttribute('stroke-dashoffset', '314');
  circle.setAttribute('stroke-linecap', 'round');
  svg.appendChild(circle);

  const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
  text.setAttribute('x', '80');
  text.setAttribute('y', '90');
  text.setAttribute('text-anchor', 'middle');
  text.setAttribute('font-size', '36');
  text.setAttribute('font-weight', '700');
  text.setAttribute('fill', color);
  text.textContent = score + '%';
  svg.appendChild(text);

  return svg;
}

// ═══════════════════════════════════════════════════════════
// PAGE INITIALIZATION
// ═══════════════════════════════════════════════════════════

document.addEventListener('DOMContentLoaded', () => {
  setupAdminLayout();

  const page = document.body.dataset.page;
  
  if (page === 'admin-dashboard') initAdminDashboard();
  if (page === 'admin-jobs') initAdminJobs();
  if (page === 'admin-users') initAdminUsers();
  if (page === 'admin-submissions') initAdminSubmissions();
});
