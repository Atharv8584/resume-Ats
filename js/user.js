/* ═══════════════════════════════════════════════════════════
   USER PANEL LOGIC (user.js)
   ═══════════════════════════════════════════════════════════ */

// Local helpers
function getData(key) {
  const data = localStorage.getItem(key);
  return data ? JSON.parse(data) : (key === KEYS.jobs || key === KEYS.submissions ? [] : {});
}

function saveData(key, data) {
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

function getRandomTip() {
  const tips = [
    'Highlight technical skills prominently at the top of your resume.',
    'Use action verbs like "Developed", "Implemented", and "Designed" to start bullet points.',
    'Quantify your achievements with numbers and metrics whenever possible.',
    'Keep your resume concise - ideally 1-2 pages for early career professionals.',
    'Use consistent formatting with clear sections for easy scanning.',
    'Include relevant keywords from the job description to pass ATS screening.',
    'Add links to your GitHub, portfolio, or professional websites.',
    'Customize your resume for each job application to highlight relevant experience.',
    'Put your most recent and relevant experience first in each section.',
    'Proofread carefully - spelling and grammar mistakes can eliminate your application.'
  ];
  return tips[Math.floor(Math.random() * tips.length)];
}

function showToast(message, type = 'success') {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 4000);
}

function setupLayout() {
  const session = getSession();
  if (!session) {
    window.location.href = '../index.html';
    return;
  }

  // Seed data if needed
  if (!localStorage.getItem(KEYS.jobs)) {
    seedInitialData();
    console.log('✅ Initial data seeded');
  }

  // Log user info for debugging
  console.log('👤 Current user:', session.fullName, `(${session.role})`);
  console.log('💡 Tip: Open browser DevTools (F12) to see upload status');

  const userAvatar = document.querySelector('.user-avatar');
  if (userAvatar) {
    userAvatar.textContent = session.fullName.charAt(0).toUpperCase();
  }

  const topbarUser = document.querySelector('.topbar-user');
  if (topbarUser && !topbarUser.querySelector('.profile-dropdown')) {
    topbarUser.classList.add('profile-menu');
    topbarUser.setAttribute('role', 'button');
    topbarUser.setAttribute('tabindex', '0');
    topbarUser.setAttribute('aria-expanded', 'false');
    topbarUser.setAttribute('aria-label', 'Open profile menu');

    const dropdown = document.createElement('div');
    dropdown.className = 'profile-dropdown';
    dropdown.innerHTML = `
      <div class="profile-dropdown-name">${session.fullName}</div>
      <div class="profile-dropdown-email">${session.email}</div>
      <button type="button" class="btn btn-danger btn-small profile-logout-btn">Logout</button>
    `;
    topbarUser.appendChild(dropdown);

    const closeDropdown = () => {
      topbarUser.classList.remove('open');
      topbarUser.setAttribute('aria-expanded', 'false');
    };

    const toggleDropdown = () => {
      const willOpen = !topbarUser.classList.contains('open');
      topbarUser.classList.toggle('open');
      topbarUser.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    };

    topbarUser.addEventListener('click', (e) => {
      if (e.target.closest('.profile-logout-btn')) {
        logout();
        return;
      }

      if (e.target.closest('.profile-dropdown')) {
        return;
      }

      if (e.target.closest('.user-avatar')) {
        toggleDropdown();
      }
    });

    topbarUser.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggleDropdown();
      }
      if (e.key === 'Escape') {
        closeDropdown();
      }
    });

    document.addEventListener('click', (e) => {
      if (!topbarUser.contains(e.target)) {
        closeDropdown();
      }
    });
  }

  const sidebarLinks = document.querySelectorAll('.sidebar-link');
  const currentPage = document.body.dataset.page;
  
  sidebarLinks.forEach(link => {
    link.classList.remove('active');
    const href = link.getAttribute('href') || link.dataset.page;
    if (href && href.includes(currentPage)) {
      link.classList.add('active');
    }
  });

  const logoutBtn = document.querySelector('.logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', logout);
  }

  const hamburger = document.querySelector('.hamburger');
  const sidebar = document.querySelector('.sidebar');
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

// ═══════════════════════════════════════════════════════════
// DASHBOARD
// ═══════════════════════════════════════════════════════════

function initDashboard() {
  const session = getSession();
  const submissions = getData(KEYS.submissions);
  const userSubmissions = submissions.filter(s => s.userId === session.id);

  const totalSubmissions = userSubmissions.length;
  const shortlisted = userSubmissions.filter(s => s.status === 'Shortlisted').length;
  const notShortlisted = userSubmissions.filter(s => s.status === 'Not Shortlisted').length;
  const bestScore = userSubmissions.length > 0 ? Math.max(...userSubmissions.map(s => s.score)) : 0;

  document.getElementById('totalSubmissions').textContent = totalSubmissions;
  document.getElementById('shortlisted').textContent = shortlisted;
  document.getElementById('notShortlisted').textContent = notShortlisted;
  document.getElementById('bestScore').textContent = bestScore + '%';

  const tableBody = document.querySelector('#recentTable tbody');
  tableBody.innerHTML = '';

  const recent = userSubmissions.slice(-5).reverse();
  recent.forEach(sub => {
    const row = document.createElement('tr');
    const statusBadgeClass = sub.status === 'Shortlisted' ? 'badge-success' : 'badge-danger';
    row.innerHTML = `
      <td>${sub.jobTitle}</td>
      <td><strong>${sub.score}%</strong></td>
      <td><span class="badge ${statusBadgeClass}">${sub.status}</span></td>
      <td>${formatDate(sub.submittedAt)}</td>
      <td><button class="btn btn-primary btn-small" onclick="window.location.href='result.html?id=${sub.id}'">View</button></td>
    `;
    tableBody.appendChild(row);
  });

  document.getElementById('resumeTip').textContent = getRandomTip();
}

// ═══════════════════════════════════════════════════════════
// UPLOAD PAGE
// ═══════════════════════════════════════════════════════════

function analyzeResume(resumeText, keywords, threshold) {
  const text = resumeText.toLowerCase();
  const matched = [];
  const missing = [];

  keywords.forEach(keyword => {
    const escaped = keyword.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp('\\b' + escaped + '\\b');
    if (regex.test(text)) {
      matched.push(keyword);
    } else {
      missing.push(keyword);
    }
  });

  const score = Math.round((matched.length / keywords.length) * 100);
  const status = score >= threshold ? 'Shortlisted' : 'Not Shortlisted';

  return { matched, missing, score, status };
}

function initUpload() {
  console.log('🔄 initUpload() called');
  let selectedJob = null;
  let parsedResume = null;
  let currentStep = 1;

  const jobs = getData(KEYS.jobs).filter(j => j.isActive);
  console.log('📋 Jobs loaded:', jobs.length);
  
  const jobSelect = document.getElementById('jobSelect');
  const dropZone = document.getElementById('dropZone');
  const fileInput = document.getElementById('resumeFile');
  const fileInfo = document.getElementById('fileInfo');

  if (!jobSelect) console.error('❌ jobSelect not found');
  if (!dropZone) console.error('❌ dropZone not found');
  if (!fileInput) console.error('❌ resumeFile not found');
  
  if (!jobSelect || !dropZone || !fileInput) {
    console.error('❌ Upload elements not found');
    return;
  }

  console.log('✅ All upload elements found, initializing...');

  // Populate jobs
  jobSelect.innerHTML = '<option value="">Select a Job Role...</option>';
  jobs.forEach(job => {
    const option = document.createElement('option');
    option.value = job.id;
    option.textContent = job.title;
    jobSelect.appendChild(option);
  });

  // ─────────────────────────────────────────────────────────
  // FIX: Use `.upload-section[data-step]` selector so we
  // never accidentally match the stepper circle divs which
  // also carry [data-step] attributes on the same page.
  // ─────────────────────────────────────────────────────────
  function goToStep(step) {
    console.log(`🔄 goToStep(${step}) called`);

    // Hide all upload sections
    document.querySelectorAll('.upload-section').forEach(section => {
      section.classList.remove('active');
      section.classList.add('hidden');
    });

    // Show only the target upload section (NOT stepper circles)
    const targetSection = document.querySelector(`.upload-section[data-step="${step}"]`);
    console.log(`🎯 Target section:`, targetSection);
    if (targetSection) {
      targetSection.classList.add('active');
      targetSection.classList.remove('hidden');
      console.log(`✅ Step ${step} shown - classes:`, targetSection.className);
    } else {
      console.error(`❌ No .upload-section[data-step="${step}"] found!`);
    }

    // Update stepper indicator styles
    document.querySelectorAll('.stepper-item').forEach((item, idx) => {
      const stepNum = idx + 1;
      item.classList.remove('active', 'completed');
      if (stepNum === step) {
        item.classList.add('active');
      } else if (stepNum < step) {
        item.classList.add('completed');
      }
    });

    currentStep = step;
  }

  // Job selection
  jobSelect.addEventListener('change', (e) => {
    console.log('🔽 Job dropdown changed:', e.target.value);
    selectedJob = jobs.find(j => j.id === e.target.value);
    console.log('✅ selectedJob updated:', selectedJob?.title || 'null');
    const descSection = document.getElementById('jobDescription');
    if (selectedJob) {
      descSection.innerHTML = `
        <p>${selectedJob.description}</p>
        <p><strong>This role requires ${selectedJob.keywords.length} skills</strong></p>
      `;
    } else {
      descSection.innerHTML = '';
    }
  });

  // File upload handlers
  ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
    dropZone.addEventListener(eventName, (e) => {
      e.preventDefault();
      e.stopPropagation();
    });
  });

  ['dragenter', 'dragover'].forEach(eventName => {
    dropZone.addEventListener(eventName, () => {
      dropZone.classList.add('dragover');
    });
  });

  ['dragleave', 'drop'].forEach(eventName => {
    dropZone.addEventListener(eventName, () => {
      dropZone.classList.remove('dragover');
    });
  });

  dropZone.addEventListener('drop', (e) => {
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFileSelect(files[0]);
    }
  });

  dropZone.addEventListener('click', () => {
    fileInput.click();
  });

  fileInput.addEventListener('change', (e) => {
    if (e.target.files.length > 0) {
      handleFileSelect(e.target.files[0]);
    }
  });

  function handleFileSelect(file) {
    console.log('File selected:', file.name, file.type, file.size);

    const fileName = file.name.toLowerCase();
    const isValid = fileName.endsWith('.txt') || fileName.endsWith('.pdf') || fileName.endsWith('.docx');

    if (!isValid) {
      showToast('❌ Only .txt, .pdf, and .docx files allowed', 'error');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      showToast('❌ File must be less than 5MB', 'error');
      return;
    }

    showToast('⏳ Parsing resume...', 'success');
    fileInfo.innerHTML = '<div style="color: var(--text-secondary); padding: 10px;">📄 Reading file...</div>';

    if (fileName.endsWith('.txt')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        parsedResume = {
          text: e.target.result,
          name: file.name,
          size: (file.size / 1024).toFixed(2) + ' KB'
        };
        showParsedFile();
      };
      reader.onerror = () => {
        showToast('❌ Error reading text file', 'error');
        fileInfo.innerHTML = '';
      };
      reader.readAsText(file);
    } 
    else if (fileName.endsWith('.pdf')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          pdfjsLib.getDocument(new Uint8Array(e.target.result)).promise
            .then(pdf => {
              let fullText = '';
              const pagePromises = [];

              for (let i = 1; i <= pdf.numPages; i++) {
                pagePromises.push(
                  pdf.getPage(i)
                    .then(page => page.getTextContent())
                    .then(content => {
                      fullText += content.items.map(item => item.str || '').join(' ') + ' ';
                    })
                    .catch(err => console.log('Page error:', err))
                );
              }

              return Promise.all(pagePromises).then(() => fullText);
            })
            .then(text => {
              if (!text || text.trim().length === 0) {
                showToast('❌ No text found in PDF', 'error');
                fileInfo.innerHTML = '';
                return;
              }

              parsedResume = {
                text: text,
                name: file.name,
                size: (file.size / 1024).toFixed(2) + ' KB'
              };
              showParsedFile();
            })
            .catch(err => {
              console.error('PDF error:', err);
              showToast('❌ Error reading PDF', 'error');
              fileInfo.innerHTML = '';
            });
        } catch (err) {
          console.error('PDF error:', err);
          showToast('❌ Error parsing PDF', 'error');
          fileInfo.innerHTML = '';
        }
      };
      reader.onerror = () => {
        showToast('❌ Error reading file', 'error');
        fileInfo.innerHTML = '';
      };
      reader.readAsArrayBuffer(file);
    } 
    else if (fileName.endsWith('.docx')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          mammoth.extractRawText({ arrayBuffer: e.target.result })
            .then(result => {
              if (!result.value || result.value.trim().length === 0) {
                showToast('❌ No text in DOCX', 'error');
                fileInfo.innerHTML = '';
                return;
              }

              parsedResume = {
                text: result.value,
                name: file.name,
                size: (file.size / 1024).toFixed(2) + ' KB'
              };
              showParsedFile();
            })
            .catch(err => {
              console.error('DOCX error:', err);
              showToast('❌ Error reading DOCX', 'error');
              fileInfo.innerHTML = '';
            });
        } catch (err) {
          console.error('DOCX error:', err);
          showToast('❌ Error parsing DOCX', 'error');
          fileInfo.innerHTML = '';
        }
      };
      reader.onerror = () => {
        showToast('❌ Error reading file', 'error');
        fileInfo.innerHTML = '';
      };
      reader.readAsArrayBuffer(file);
    }
  }

  function showParsedFile() {
    fileInfo.innerHTML = `
      <div class="file-info">
        ✅ <strong>${parsedResume.name}</strong> (${parsedResume.size})
      </div>
    `;
    showToast('✅ Resume ready', 'success');
  }

  // Button handlers
  const step1NextBtn = document.getElementById('step1NextBtn');
  const step2PrevBtn = document.getElementById('step2PrevBtn');
  const step2NextBtn = document.getElementById('step2NextBtn');
  const step3PrevBtn = document.getElementById('step3PrevBtn');
  const analyzeBtn = document.getElementById('analyzeBtn');

  if (step1NextBtn) {
    step1NextBtn.addEventListener('click', () => {
      console.log('🔘 Step 1 Next button clicked');
      console.log('📌 Current selectedJob:', selectedJob?.title || 'null');
      if (!selectedJob) {
        showToast('❌ Select a job role', 'error');
        console.warn('⚠️ No job selected!');
        return;
      }
      console.log('✔️ Job selected, navigating to Step 2');
      goToStep(2);
    });
  } else {
    console.error('❌ step1NextBtn element not found!');
  }

  if (step2PrevBtn) {
    step2PrevBtn.addEventListener('click', () => goToStep(1));
  }

  if (step2NextBtn) {
    step2NextBtn.addEventListener('click', () => {
      if (!parsedResume) {
        showToast('❌ Upload a resume file', 'error');
        return;
      }
      document.getElementById('reviewJobTitle').textContent = selectedJob.title;
      document.getElementById('reviewFileName').textContent = parsedResume.name;
      document.getElementById('reviewThreshold').textContent = selectedJob.threshold + '%';
      goToStep(3);
    });
  }

  if (step3PrevBtn) {
    step3PrevBtn.addEventListener('click', () => goToStep(2));
  }

  if (analyzeBtn) {
    analyzeBtn.addEventListener('click', () => {
      if (!selectedJob || !parsedResume) {
        showToast('❌ Complete all steps', 'error');
        return;
      }

      const spinner = document.createElement('div');
      spinner.className = 'spinner-overlay active';
      spinner.innerHTML = '<div style="display: flex; flex-direction: column; align-items: center; gap: 20px;"><div class="spinner"></div><div style="color: white; font-weight: 600;">Analyzing resume...</div></div>';
      document.body.appendChild(spinner);

      analyzeBtn.disabled = true;

      setTimeout(() => {
        spinner.remove();

        try {
          const analysis = analyzeResume(parsedResume.text, selectedJob.keywords, selectedJob.threshold);

          const submission = {
            id: generateId(),
            userId: getSession().id,
            userName: getSession().fullName,
            userEmail: getSession().email,
            jobId: selectedJob.id,
            jobTitle: selectedJob.title,
            fileName: parsedResume.name,
            matchedKeywords: analysis.matched,
            missingKeywords: analysis.missing,
            score: analysis.score,
            status: analysis.status,
            submittedAt: Date.now()
          };

          const submissions = getData(KEYS.submissions);
          submissions.push(submission);
          saveData(KEYS.submissions, submissions);

          showToast('✅ Analysis complete!', 'success');

          setTimeout(() => {
            window.location.href = `result.html?id=${submission.id}`;
          }, 1000);
        } catch (error) {
          console.error('Analysis error:', error);
          showToast('❌ Error analyzing', 'error');
          analyzeBtn.disabled = false;
        }
      }, 1800);
    });
  }
}

// ═══════════════════════════════════════════════════════════
// RESULT PAGE
// ═══════════════════════════════════════════════════════════

const skillResources = {
  'HTML': 'https://developer.mozilla.org/en-US/docs/Web/HTML',
  'CSS': 'https://developer.mozilla.org/en-US/docs/Web/CSS',
  'JavaScript': 'https://developer.mozilla.org/en-US/docs/Web/JavaScript',
  'React': 'https://react.dev',
  'NodeJS': 'https://nodejs.org',
  'Python': 'https://python.org',
  'SQL': 'https://www.w3schools.com/sql',
  'Git': 'https://git-scm.com/doc',
  'MongoDB': 'https://docs.mongodb.com',
  'Express': 'https://expressjs.com',
  'Django': 'https://www.djangoproject.com',
  'Flask': 'https://flask.palletsprojects.com',
  'Pandas': 'https://pandas.pydata.org',
  'NumPy': 'https://numpy.org',
  'Tableau': 'https://www.tableau.com/learn',
  'Figma': 'https://www.figma.com/help',
  'Docker': 'https://docs.docker.com'
};

function initResult() {
  const params = new URLSearchParams(window.location.search);
  const submissionId = params.get('id');
  
  if (!submissionId) {
    window.location.href = '/user/dashboard.html';
    return;
  }

  const submissions = getData(KEYS.submissions);
  const submission = submissions.find(s => s.id === submissionId);

  if (!submission) {
    window.location.href = '/user/dashboard.html';
    return;
  }

  document.getElementById('resultJobTitle').textContent = submission.jobTitle;
  document.getElementById('resultJobMeta').textContent = `Submitted on ${formatDate(submission.submittedAt)}`;

  const svg = createGaugeSVG(submission.score);
  document.getElementById('gauge').appendChild(svg);

  const statusEl = document.getElementById('statusBadge');
  if (submission.status === 'Shortlisted') {
    statusEl.className = 'status-badge shortlisted badge badge-success';
    statusEl.innerHTML = '✅ SHORTLISTED';
  } else {
    statusEl.className = 'status-badge not-shortlisted badge badge-danger';
    statusEl.innerHTML = '❌ NOT SHORTLISTED';
  }

  const matchedList = document.getElementById('matchedKeywords');
  matchedList.innerHTML = '';
  submission.matchedKeywords.forEach(kw => {
    const chip = document.createElement('div');
    chip.className = 'chip chip-green';
    chip.innerHTML = `✓ ${kw}`;
    matchedList.appendChild(chip);
  });

  const missingList = document.getElementById('missingKeywords');
  missingList.innerHTML = '';
  submission.missingKeywords.forEach(kw => {
    const chip = document.createElement('div');
    chip.className = 'chip chip-red';
    chip.innerHTML = `✗ ${kw}`;
    missingList.appendChild(chip);
  });

  const progressFill = document.querySelector('.progress-fill');
  setTimeout(() => {
    progressFill.style.width = submission.score + '%';
  }, 100);

  const skillGapList = document.querySelector('.skill-gap-list');
  skillGapList.innerHTML = '';
  let hasResources = false;

  submission.missingKeywords.forEach(kw => {
    if (skillResources[kw]) {
      hasResources = true;
      const item = document.createElement('li');
      item.className = 'skill-gap-item';
      item.innerHTML = `Learn <strong>${kw}</strong> → <a href="${skillResources[kw]}" target="_blank" class="skill-gap-link">View Resources</a>`;
      skillGapList.appendChild(item);
    }
  });

  if (!hasResources) {
    document.querySelector('.skill-gap').style.display = 'none';
  }

  document.getElementById('downloadPdf').addEventListener('click', () => {
    window.print();
  });

  document.getElementById('uploadAnother').addEventListener('click', () => {
    window.location.href = 'upload.html';
  });

  document.getElementById('viewHistory').addEventListener('click', () => {
    window.location.href = 'history.html';
  });
}

function createGaugeSVG(score) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 200 200');
  svg.setAttribute('class', 'gauge-svg');
  
  let color = '#EF4444';
  if (score >= 40 && score < 70) color = '#F59E0B';
  if (score >= 70) color = '#10B981';

  const bgCircle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  bgCircle.setAttribute('cx', '100');
  bgCircle.setAttribute('cy', '100');
  bgCircle.setAttribute('r', '65');
  bgCircle.setAttribute('fill', 'none');
  bgCircle.setAttribute('stroke', '#E2E8F0');
  bgCircle.setAttribute('stroke-width', '8');
  svg.appendChild(bgCircle);

  const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  circle.setAttribute('cx', '100');
  circle.setAttribute('cy', '100');
  circle.setAttribute('r', '65');
  circle.setAttribute('fill', 'none');
  circle.setAttribute('stroke', color);
  circle.setAttribute('stroke-width', '8');
  circle.setAttribute('transform', 'rotate(-90 100 100)');
  circle.setAttribute('stroke-dasharray', '408');
  circle.setAttribute('stroke-dashoffset', '408');
  circle.setAttribute('stroke-linecap', 'round');
  svg.appendChild(circle);

  const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
  text.setAttribute('x', '100');
  text.setAttribute('y', '110');
  text.setAttribute('text-anchor', 'middle');
  text.setAttribute('font-size', '48');
  text.setAttribute('font-weight', '700');
  text.setAttribute('fill', color);
  text.textContent = '0';
  svg.appendChild(text);

  const targetOffset = 408 * (1 - score / 100);
  setTimeout(() => {
    circle.style.transition = 'stroke-dashoffset 1.2s ease';
    circle.setAttribute('stroke-dashoffset', targetOffset);
  }, 100);

  let currentScore = 0;
  const interval = setInterval(() => {
    currentScore += Math.ceil(score / 60);
    if (currentScore >= score) currentScore = score;
    text.textContent = currentScore;
    if (currentScore >= score) clearInterval(interval);
  }, 10);

  return svg;
}

// ═══════════════════════════════════════════════════════════
// HISTORY PAGE
// ═══════════════════════════════════════════════════════════

function initHistory() {
  const session = getSession();
  const submissions = getData(KEYS.submissions).filter(s => s.userId === session.id);

  const jobFilter = document.getElementById('jobFilter');
  const statusFilter = document.getElementById('statusFilter');
  const sortFilter = document.getElementById('sortFilter');

  const jobs = getData(KEYS.jobs);
  jobFilter.innerHTML = '<option value="">All Jobs</option>';
  jobs.forEach(job => {
    const option = document.createElement('option');
    option.value = job.id;
    option.textContent = job.title;
    jobFilter.appendChild(option);
  });

  function updateTable() {
    let filtered = submissions;

    if (jobFilter.value) {
      filtered = filtered.filter(s => s.jobId === jobFilter.value);
    }

    if (statusFilter.value) {
      filtered = filtered.filter(s => s.status === statusFilter.value);
    }

    if (sortFilter.value === 'newest') {
      filtered.sort((a, b) => b.submittedAt - a.submittedAt);
    } else if (sortFilter.value === 'oldest') {
      filtered.sort((a, b) => a.submittedAt - b.submittedAt);
    } else if (sortFilter.value === 'highest') {
      filtered.sort((a, b) => b.score - a.score);
    } else if (sortFilter.value === 'lowest') {
      filtered.sort((a, b) => a.score - b.score);
    }

    const tableBody = document.querySelector('#historyTable tbody');
    tableBody.innerHTML = '';

    if (filtered.length === 0) {
      document.getElementById('emptyState').classList.remove('hidden');
      document.getElementById('historyTable').classList.add('hidden');
      return;
    }

    document.getElementById('emptyState').classList.add('hidden');
    document.getElementById('historyTable').classList.remove('hidden');

    const bestScore = Math.max(...submissions.map(s => s.score));

    filtered.forEach((sub, idx) => {
      const row = document.createElement('tr');
      if (sub.score === bestScore && bestScore > 0) {
        row.classList.add('highlight');
      }
      const statusBadgeClass = sub.status === 'Shortlisted' ? 'badge-success' : 'badge-danger';
      row.innerHTML = `
        <td>${idx + 1}</td>
        <td>${sub.jobTitle}</td>
        <td>${sub.fileName}</td>
        <td><strong>${sub.score}%</strong></td>
        <td><span class="badge ${statusBadgeClass}">${sub.status}</span></td>
        <td>${formatDate(sub.submittedAt)}</td>
        <td><button class="btn btn-primary btn-small" onclick="window.location.href='result.html?id=${sub.id}'">View</button></td>
      `;
      tableBody.appendChild(row);
    });
  }

  jobFilter.addEventListener('change', updateTable);
  statusFilter.addEventListener('change', updateTable);
  sortFilter.addEventListener('change', updateTable);

  updateTable();
}

// ═══════════════════════════════════════════════════════════
// INITIALIZATION
// ═══════════════════════════════════════════════════════════

document.addEventListener('DOMContentLoaded', () => {
  console.log('🎯 Page loaded:', document.body.dataset.page);
  setupLayout();

  const page = document.body.dataset.page;
  console.log(`📄 Initializing page: ${page}`);
  
  if (page === 'dashboard') { console.log('📊 Running initDashboard()'); initDashboard(); }
  if (page === 'upload') { console.log('📤 Running initUpload()'); initUpload(); }
  if (page === 'result') { console.log('📈 Running initResult()'); initResult(); }
  if (page === 'history') { console.log('📋 Running initHistory()'); initHistory(); }
});