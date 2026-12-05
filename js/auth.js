/**
 * e-Arsip v1.5 Frontend
 * auth.js - Authentication Client
 *
 * Handle login, logout, session management, auto-logout idle
 */

// Initialize
document.addEventListener('DOMContentLoaded', function() {
  initLoginForm();
  initPasswordToggle();
  initIdleDetector();
});

/**
 * Initialize login form
 */
function initLoginForm() {
  const form = document.getElementById('loginForm');
  if (!form) return;

  form.addEventListener('submit', async function(e) {
    e.preventDefault();

    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;
    const rememberMe = document.getElementById('rememberMe').checked;

    if (!username || !password) {
      showAlert('Username dan password wajib diisi', 'error');
      return;
    }

    await handleLogin(username, password, rememberMe);
  });
}

/**
 * Handle login process
 */
async function handleLogin(username, password, rememberMe) {
  const submitBtn = document.getElementById('submitBtn');
  const btnText = document.getElementById('btnText');
  const btnLoading = document.getElementById('btnLoading');

  // Set loading state
  submitBtn.disabled = true;
  btnText.classList.add('hidden');
  btnLoading.classList.remove('hidden');
  hideAlert();

  try {
    const result = await API.call('auth.login', {
      username: username,
      password: password
    }, { skipAuth: true, timeout: 25000 });

    // Login berhasil
    const { token, user, requirePasswordChange } = result.data;

    // Simpan session
    Store.setSession(token);
    Store.setUser(user);
    Store.updateActivity();

    if (rememberMe) {
      Store.set(Store.KEYS.REMEMBER_ME, true);
    }

    // Cek apakah wajib ganti password
    if (requirePasswordChange) {
      showAlert('Login berhasil! Anda akan diarahkan ke halaman ganti password...', 'success');
      setTimeout(() => {
        window.location.href = 'change-password.html';
      }, 1500);
      return;
    }

    // Redirect ke dashboard
    showAlert('Login berhasil! Mengalihkan ke dashboard...', 'success');
    setTimeout(() => {
      window.location.href = 'dashboard.html';
    }, 1000);

  } catch (error) {
    console.error('Login error:', error);

    let message = error.message || 'Terjadi kesalahan saat login';

    // Handle specific error codes
    if (error.code === 'UNAUTHORIZED') {
      message = 'Username atau password salah';
    } else if (error.code === 'ACCOUNT_LOCKED') {
      message = 'Akun terkunci. Silakan coba lagi nanti.';
    } else if (error.code === 'FORBIDDEN') {
      message = 'Akun Anda telah dinonaktifkan';
    }

    showAlert(message, 'error');

    // Reset button
    submitBtn.disabled = false;
    btnText.classList.remove('hidden');
    btnLoading.classList.add('hidden');
  }
}

/**
 * Initialize password visibility toggle
 */
function initPasswordToggle() {
  const toggleBtn = document.getElementById('togglePassword');
  const passwordInput = document.getElementById('password');
  const eyeIcon = document.getElementById('eyeIcon');
  const eyeSlashIcon = document.getElementById('eyeSlashIcon');

  if (!toggleBtn || !passwordInput) return;

  toggleBtn.addEventListener('click', function() {
    if (passwordInput.type === 'password') {
      passwordInput.type = 'text';
      eyeIcon.classList.add('hidden');
      eyeSlashIcon.classList.remove('hidden');
    } else {
      passwordInput.type = 'password';
      eyeIcon.classList.remove('hidden');
      eyeSlashIcon.classList.add('hidden');
    }
  });
}

/**
 * Initialize idle detector (auto-logout 15 menit)
 */
function initIdleDetector() {
  let warningShown = false;
  let warningTimeout;
  let logoutTimeout;

  // Check idle status every 30 detik
  setInterval(() => {
    const session = Store.getSession();
    if (!session) return;

    const lastActivity = Store.getLastActivity();
    const idleTime = Date.now() - lastActivity;

    // Warning 1 menit sebelum logout (14 menit)
    if (idleTime > CONFIG.IDLE_TIMEOUT - CONFIG.WARNING_BEFORE_LOGOUT && !warningShown) {
      warningShown = true;
      showIdleWarning();
    }

    // Auto logout setelah 15 menit
    if (idleTime > CONFIG.IDLE_TIMEOUT) {
      handleAutoLogout();
    }
  }, 30000); // Check setiap 30 detik

  // Reset activity pada user interaction
  const events = ['mousedown', 'keydown', 'scroll', 'touchstart'];
  events.forEach(event => {
    document.addEventListener(event, () => {
      if (Store.getSession()) {
        Store.updateActivity();
        warningShown = false;
      }
    }, { passive: true });
  });
}

/**
 * Show idle warning
 */
function showIdleWarning() {
  if (confirm('Sesi Anda akan berakhir dalam 1 menit karena tidak aktif. Klik OK untuk tetap login.')) {
    Store.updateActivity();
  }
}

/**
 * Handle auto logout
 */
function handleAutoLogout() {
  Store.clearSession();
  alert('Sesi Anda telah berakhir karena tidak aktif selama 15 menit. Silakan login kembali.');
  window.location.href = 'login.html';
}

/**
 * Logout function
 */
async function logout() {
  try {
    await API.call('auth.logout');
  } catch (e) {
    // Silent fail
  }
  Store.clearSession();
  window.location.href = 'login.html';
}

/**
 * Check if user is authenticated
 */
function isAuthenticated() {
  const token = Store.getSession();
  const user = Store.getUser();
  return !!(token && user);
}

/**
 * Redirect if not authenticated
 */
function requireAuth() {
  if (!isAuthenticated()) {
    window.location.href = 'login.html';
    return false;
  }
  return true;
}

/**
 * Show alert message
 */
function showAlert(message, type = 'info') {
  const alertBox = document.getElementById('alertBox');
  if (!alertBox) return;

  alertBox.textContent = message;
  alertBox.className = `alert ${type}`;
  alertBox.classList.remove('hidden');

  // Auto hide setelah 5 detik untuk success
  if (type === 'success') {
    setTimeout(() => hideAlert(), 5000);
  }
}

/**
 * Hide alert message
 */
function hideAlert() {
  const alertBox = document.getElementById('alertBox');
  if (alertBox) {
    alertBox.classList.add('hidden');
  }
}

// Export functions
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    logout,
    isAuthenticated,
    requireAuth,
    showAlert,
    hideAlert
  };
}
