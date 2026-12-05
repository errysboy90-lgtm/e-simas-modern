/**
 * e-Arsip v1.5 Frontend
 * dashboard.js - Dashboard Page Logic
 */

// State
let dashboardData = null;

// Initialize
document.addEventListener('DOMContentLoaded', async function() {
  // Check auth
  if (!requireAuth()) return;

  // Load dashboard
  await loadDashboard();

  // Auto refresh setiap 5 menit
  setInterval(() => {
    refreshDashboard(true); // Silent refresh
  }, 5 * 60 * 1000);
});

/**
 * Load dashboard data
 */
async function loadDashboard() {
  try {
    showLoading(true);

    // Call API
    const result = await API.call('dashboard.init');
    dashboardData = result.data;

    // Render user info
    renderUserInfo(dashboardData.user);

    // Render KPIs
    renderKPIs(dashboardData.kpi);

    // Render recent activities
    renderRecentSuratMasuk(dashboardData.recentSuratMasuk);
    renderRecentSuratKeluar(dashboardData.recentSuratKeluar);

    // Update tenggat badge
    updateTenggatBadge(dashboardData.kpi.tenggatMendesak);

    showLoading(false);

  } catch (error) {
    console.error('Load dashboard error:', error);
    alert('Gagal memuat dashboard: ' + error.message);
    showLoading(false);
  }
}

/**
 * Refresh dashboard (silent or with feedback)
 */
async function refreshDashboard(silent = false) {
  if (!silent) {
    showAlert('Memperbarui data...', 'info');
  }

  try {
    await loadDashboard();
    if (!silent) {
      showAlert('Dashboard berhasil diperbarui', 'success');
      setTimeout(() => hideAlert(), 2000);
    }
  } catch (error) {
    if (!silent) {
      showAlert('Gagal memperbarui: ' + error.message, 'error');
    }
  }
}

/**
 * Render user info
 */
function renderUserInfo(user) {
  document.getElementById('userName').textContent = user.nama || user.email;
  document.getElementById('userRole').textContent = getRoleLabel(user.role);

  // Avatar initial
  const initial = (user.nama || user.email).charAt(0).toUpperCase();
  document.getElementById('userAvatar').textContent = initial;
}

/**
 * Render KPIs
 */
function renderKPIs(kpi) {
  document.getElementById('kpiSuratMasuk').textContent = formatNumber(kpi.suratMasukBulanIni);
  document.getElementById('kpiSuratKeluar').textContent = formatNumber(kpi.suratKeluarMenunggu);
  document.getElementById('kpiPaket').textContent = formatNumber(kpi.paketAktif);
  document.getElementById('kpiTenggat').textContent = formatNumber(kpi.tenggatMendesak);

  // Update trends (hide untuk MVP)
  document.getElementById('kpiSuratMasukTrend').style.display = 'none';
  document.getElementById('kpiSuratKeluarTrend').textContent = kpi.suratKeluarMenunggu;
  document.getElementById('kpiPaketTrend').textContent = kpi.paketAktif;

  const tenggatTrend = document.getElementById('kpiTenggatTrend');
  tenggatTrend.textContent = kpi.tenggatMendesak > 0 ? '!' : '✓';
  tenggatTrend.className = kpi.tenggatMendesak > 0 ? 'kpi-trend down' : 'kpi-trend';
}

/**
 * Render recent surat masuk
 */
function renderRecentSuratMasuk(items) {
  const container = document.getElementById('recentSuratMasuk');

  if (!items || items.length === 0) {
    container.innerHTML = '<p class="text-muted" style="text-align: center; padding: 24px;">Belum ada surat masuk</p>';
    return;
  }

  const html = items.map(item => `
    <div style="padding: 12px; border-bottom: 1px solid rgba(30, 107, 255, 0.2); cursor: pointer;" onclick="openSuratMasuk('${item.id}')">
      <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 4px;">
        <div style="font-weight: 500; color: var(--cyan-primary);">${escapeHtml(item.nomor)}</div>
        <span class="badge badge-${getSifatClass(item.sifat)}">${item.sifat}</span>
      </div>
      <div style="font-size: 14px; color: var(--text-primary); margin-bottom: 4px;">${escapeHtml(item.perihal)}</div>
      <div style="font-size: 12px; color: var(--text-muted);">${formatTanggal(item.tanggal)}</div>
    </div>
  `).join('');

  container.innerHTML = html;
}

/**
 * Render recent surat keluar
 */
function renderRecentSuratKeluar(items) {
  const container = document.getElementById('recentSuratKeluar');

  if (!items || items.length === 0) {
    container.innerHTML = '<p class="text-muted" style="text-align: center; padding: 24px;">Belum ada surat keluar</p>';
    return;
  }

  const html = items.map(item => `
    <div style="padding: 12px; border-bottom: 1px solid rgba(30, 107, 255, 0.2); cursor: pointer;" onclick="openSuratKeluar('${item.id}')">
      <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 4px;">
        <div style="font-weight: 500; color: var(--blue-primary);">${escapeHtml(item.nomor)}</div>
        <span class="badge badge-${getStatusClass(item.status)}">${getStatusLabel(item.status)}</span>
      </div>
      <div style="font-size: 14px; color: var(--text-primary); margin-bottom: 4px;">${escapeHtml(item.perihal)}</div>
      <div style="font-size: 12px; color: var(--text-muted);">${formatTanggal(item.tanggal)}</div>
    </div>
  `).join('');

  container.innerHTML = html;
}

/**
 * Update tenggat badge
 */
function updateTenggatBadge(count) {
  const badge = document.getElementById('tenggatBadge');
  if (count > 0) {
    badge.textContent = count;
    badge.style.display = 'inline-block';
  } else {
    badge.style.display = 'none';
  }
}

/**
 * Show/hide loading state
 */
function showLoading(show) {
  const loading = document.getElementById('loadingState');
  const content = document.getElementById('dashboardContent');

  if (show) {
    loading.classList.remove('hidden');
    content.classList.add('hidden');
  } else {
    loading.classList.add('hidden');
    content.classList.remove('hidden');
  }
}

/**
 * Navigation helpers
 */
function openSuratMasuk(id) {
  window.location.href = `surat-masuk.html?id=${id}`;
}

function openSuratKeluar(id) {
  window.location.href = `surat-keluar.html?id=${id}`;
}

function toggleUserMenu() {
  if (confirm('Logout dari sistem?')) {
    logout();
  }
}

/**
 * Format helpers
 */
function formatNumber(num) {
  return new Intl.NumberFormat('id-ID').format(num || 0);
}

function formatTanggal(dateStr) {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  return d.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text || '';
  return div.innerHTML;
}

function getRoleLabel(role) {
  const labels = {
    'SUPER_ADMIN': 'Super Admin',
    'ADMIN': 'Administrator',
    'STAF': 'Staf',
    'KEUANGAN': 'Keuangan',
    'PIMPINAN': 'Pimpinan'
  };
  return labels[role] || role;
}

function getSifatClass(sifat) {
  if (sifat === 'RAHASIA') return 'danger';
  if (sifat === 'PENTING') return 'warning';
  return 'cyan';
}

function getStatusClass(status) {
  if (status === 'DIARSIPKAN') return 'success';
  if (status === 'DITANDATANGANI') return 'blue';
  if (status === 'DITERIMA') return 'purple';
  return 'cyan';
}

function getStatusLabel(status) {
  const labels = {
    'NOMOR_DIPESAN': 'Dipesan',
    'DITERIMA': 'Diterima',
    'DITANDATANGANI': 'Ditandatangani',
    'DIARSIPKAN': 'Diarsipkan',
    'BATAL': 'Batal'
  };
  return labels[status] || status;
}
