/* ═══════════════════════════════════════════════════════════
   SHARED GLOBALS & AUTH LOGIC (auth.js)
   
   This file is loaded on EVERY page first.
   It defines ALL shared globals and localStorage helpers.
   user.js and admin.js must never redefine KEYS or any shared functions.
   ═══════════════════════════════════════════════════════════ */

// ═══════════════════════════════════════════════════════════
// LOCALSTORAGE KEYS (Defined once, used everywhere)
// ═══════════════════════════════════════════════════════════
const KEYS = {
  users: 'ats_users',
  jobs: 'ats_jobs',
  submissions: 'ats_submissions',
  session: 'ats_session'
};

// ═══════════════════════════════════════════════════════════
// SESSION HELPERS (Shared across all pages)
// ═══════════════════════════════════════════════════════════

/**
 * Get current session from localStorage
 * @returns {object|null} Session object with id, fullName, email, role or null
 */
function getSession() {
  const session = localStorage.getItem(KEYS.session);
  return session ? JSON.parse(session) : null;
}

/**
 * Save session to localStorage
 * @param {object} session - Session object with user details
 */
function saveSession(session) {
  localStorage.setItem(KEYS.session, JSON.stringify(session));
}

/**
 * Clear session (called by logout)
 */
function clearSession() {
  localStorage.removeItem(KEYS.session);
}

/**
 * Logout user - clears session and redirects to login
 */
function logout() {
  clearSession();
  window.location.href = '../index.html';
}

// ═══════════════════════════════════════════════════════════
// USER HELPERS (Shared across all pages)
// ═══════════════════════════════════════════════════════════

/**
 * Get all users from localStorage
 * @returns {array} Array of user objects
 */
function getUsers() {
  const users = localStorage.getItem(KEYS.users);
  return users ? JSON.parse(users) : [];
}

/**
 * Save users to localStorage
 * @param {array} users - Array of user objects
 */
function saveUsers(users) {
  localStorage.setItem(KEYS.users, JSON.stringify(users));
}

// ═══════════════════════════════════════════════════════════
// UTILITY HELPERS
// ═══════════════════════════════════════════════════════════

/**
 * Generate unique ID (timestamp + random)
 * @returns {string} Unique ID
 */
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

/**
 * Seed initial data on first load
 */
function seedInitialData() {
  // Check if data already exists
  if (localStorage.getItem(KEYS.users) && localStorage.getItem(KEYS.jobs)) {
    return; // Already seeded
  }

  // Create initial users
  const users = [
    {
      id: generateId(),
      fullName: 'Devang Patel',
      email: 'devang@gmail.com',
      password: '123',
      role: 'admin',
      createdAt: Date.now(),
      isActive: true
    },
    {
      id: generateId(),
      fullName: 'Demo User',
      email: 'user@example.com',
      password: 'password123',
      role: 'user',
      createdAt: Date.now(),
      isActive: true
    }
  ];

  // Create initial jobs
  const jobs = [
    {
      id: generateId(),
      title: 'Full Stack Developer',
      description: 'Build modern web applications with React and Node.js',
      keywords: ['HTML', 'CSS', 'JavaScript', 'React', 'NodeJS', 'MongoDB', 'Git'],
      threshold: 60,
      isActive: true,
      createdAt: Date.now()
    },
    {
      id: generateId(),
      title: 'Data Analyst',
      description: 'Analyze data and create insightful visualizations',
      keywords: ['Python', 'SQL', 'Excel', 'Tableau', 'Statistics', 'Pandas', 'NumPy'],
      threshold: 55,
      isActive: true,
      createdAt: Date.now()
    },
    {
      id: generateId(),
      title: 'UI/UX Designer',
      description: 'Design beautiful and intuitive user interfaces',
      keywords: ['Figma', 'Adobe XD', 'Wireframing', 'Prototyping', 'CSS', 'HTML'],
      threshold: 60,
      isActive: true,
      createdAt: Date.now()
    },
    {
      id: generateId(),
      title: 'Python Developer',
      description: 'Develop backend services using Python frameworks',
      keywords: ['Python', 'Django', 'Flask', 'SQL', 'Git', 'REST API', 'Docker'],
      threshold: 60,
      isActive: true,
      createdAt: Date.now()
    }
  ];

  // Save to localStorage
  saveUsers(users);
  localStorage.setItem(KEYS.jobs, JSON.stringify(jobs));
  localStorage.setItem(KEYS.submissions, JSON.stringify([]));
}

// ═══════════════════════════════════════════════════════════
// LOGIN PAGE INITIALIZATION (auth.html only)
// ═══════════════════════════════════════════════════════════

/**
 * Initialize login/register page
 */
function initAuthPage() {
  seedInitialData(); // Ensure data exists

  const loginForm = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');
  const loginTab = document.getElementById('loginTab');
  const registerTab = document.getElementById('registerTab');
  const loginTabFooter = document.getElementById('loginTabFooter');
  const registerTabFooter = document.getElementById('registerTabFooter');
  const loginTypeTabs = document.getElementById('loginTypeTabs');
  const demoCredentials = document.querySelector('.demo-credentials');
  const demoCredentialsTitle = document.getElementById('demoCredentialsTitle');
  const demoCredentialsValue = document.getElementById('demoCredentialsValue');
  let selectedLoginType = 'admin';
  let activeAuthView = 'login';

  function updateLoginModeUI() {
    if (!demoCredentials) return;
    demoCredentials.classList.remove('hidden');
    if (selectedLoginType === 'user') {
      if (demoCredentialsTitle) demoCredentialsTitle.textContent = 'Demo User Credentials:';
      if (demoCredentialsValue) demoCredentialsValue.textContent = 'user@example.com / password123';
      return;
    }

    if (demoCredentialsTitle) demoCredentialsTitle.textContent = 'Demo Admin Credentials:';
    if (demoCredentialsValue) demoCredentialsValue.textContent = 'devang@gmail.com / 123';
  }

  function switchAuthForm(targetView, directionClass) {
    if (activeAuthView === targetView) return;

    const showLogin = targetView === 'login';
    loginForm.classList.toggle('active', showLogin);
    registerForm.classList.toggle('active', !showLogin);

    const enteringForm = showLogin ? loginForm : registerForm;
    enteringForm.classList.remove('motion-in-left', 'motion-in-right');
    enteringForm.classList.add(directionClass);

    enteringForm.addEventListener('animationend', () => {
      enteringForm.classList.remove(directionClass);
    }, { once: true });

    activeAuthView = targetView;
  }

  function showLoginView() {
    loginTab.classList.add('active');
    registerTab.classList.remove('active');
    if (loginTabFooter && registerTabFooter) {
      loginTabFooter.classList.add('active');
      registerTabFooter.classList.remove('active');
    }
    switchAuthForm('login', 'motion-in-left');
  }

  function showRegisterView() {
    registerTab.classList.add('active');
    loginTab.classList.remove('active');
    if (loginTabFooter && registerTabFooter) {
      registerTabFooter.classList.add('active');
      loginTabFooter.classList.remove('active');
    }
    switchAuthForm('register', 'motion-in-right');
  }

  // Tab switching
  loginTab.addEventListener('click', showLoginView);

  registerTab.addEventListener('click', showRegisterView);

  if (loginTabFooter) {
    loginTabFooter.addEventListener('click', showLoginView);
  }

  if (registerTabFooter) {
    registerTabFooter.addEventListener('click', showRegisterView);
  }

  if (loginTypeTabs) {
    const typeButtons = loginTypeTabs.querySelectorAll('.login-type-tab');
    typeButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        selectedLoginType = btn.dataset.loginType || 'admin';
        typeButtons.forEach((el) => el.classList.remove('active'));
        btn.classList.add('active');
        updateLoginModeUI();
        const loginError = document.getElementById('loginError');
        if (loginError) {
          loginError.classList.remove('show');
          loginError.textContent = '';
        }
      });
    });
  }

  updateLoginModeUI();

  // Login Form
  if (loginForm) {
    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = document.getElementById('loginEmail').value.trim();
      const password = document.getElementById('loginPassword').value;
      const errorMsg = document.getElementById('loginError');
      errorMsg.classList.remove('show');
      errorMsg.textContent = '';

      if (selectedLoginType === 'admin') {
        // Hardcoded admin check
        if (email === 'devang@gmail.com' && password === '123') {
          const session = {
            id: 'admin',
            fullName: 'Devang Patel',
            email: 'devang@gmail.com',
            role: 'admin'
          };
          saveSession(session);
          window.location.href = '/admin/dashboard.html';
          return;
        }

        errorMsg.textContent = 'Invalid admin credentials';
        errorMsg.classList.add('show');
        return;
      }

      // User login flow
      const users = getUsers();
      const user = users.find(u => u.email === email && u.role === 'user');

      if (!user) {
        errorMsg.textContent = 'Invalid email or password';
        errorMsg.classList.add('show');
        return;
      }

      if (!user.isActive) {
        errorMsg.textContent = 'Account is disabled';
        errorMsg.classList.add('show');
        return;
      }

      if (user.password !== password) {
        errorMsg.textContent = 'Invalid email or password';
        errorMsg.classList.add('show');
        return;
      }

      // Login successful
      const session = {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        role: 'user'
      };
      saveSession(session);
      window.location.href = '/user/dashboard.html';
    });
  }

  // Register Form
  if (registerForm) {
    registerForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const fullName = document.getElementById('registerName').value.trim();
      const email = document.getElementById('registerEmail').value.trim();
      const password = document.getElementById('registerPassword').value;
      const confirmPassword = document.getElementById('registerConfirmPassword').value;
      const errorMsg = document.getElementById('registerError');
      const successMsg = document.getElementById('registerSuccess');

      // Clear messages
      errorMsg.classList.remove('show');
      successMsg.classList.remove('show');

      // Validation
      if (!fullName || !email || !password || !confirmPassword) {
        errorMsg.textContent = 'All fields are required';
        errorMsg.classList.add('show');
        return;
      }

      if (password !== confirmPassword) {
        errorMsg.textContent = 'Passwords do not match';
        errorMsg.classList.add('show');
        return;
      }

      if (password.length < 3) {
        errorMsg.textContent = 'Password must be at least 3 characters';
        errorMsg.classList.add('show');
        return;
      }

      // Check email uniqueness
      const users = getUsers();
      if (users.some(u => u.email === email)) {
        errorMsg.textContent = 'Email already registered';
        errorMsg.classList.add('show');
        return;
      }

      // Create new user
      const newUser = {
        id: generateId(),
        fullName,
        email,
        password,
        role: 'user',
        createdAt: Date.now(),
        isActive: true
      };

      users.push(newUser);
      saveUsers(users);

      // Auto-login
      const session = {
        id: newUser.id,
        fullName: newUser.fullName,
        email: newUser.email,
        role: 'user'
      };
      saveSession(session);

      // Show success and redirect
      successMsg.textContent = 'Account created successfully! Redirecting...';
      successMsg.classList.add('show');
      setTimeout(() => {
        window.location.href = '/user/dashboard.html';
      }, 1500);
    });
  }
}

// ═══════════════════════════════════════════════════════════
// INITIALIZE ON PAGE LOAD
// ═══════════════════════════════════════════════════════════

document.addEventListener('DOMContentLoaded', () => {
  // Only run login/register UI logic on auth page
  if (document.body.dataset.page === 'auth') {
    initAuthPage();
  }
});
