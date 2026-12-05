/**
 * e-Arsip v1.5 Frontend
 * radar-tenggat.js - Radar Tenggat Logic dengan Visual Warning
 */

// State
let tenggatData = null;

// Initialize
document.addEventListener('DOMContentLoaded', async function() {
  if (!requireAuth()) return;
  await loadRadar();

  // Auto refresh setiap 5 menit
  setInterval(() => {
    refreshRadar(true); // Silent
  }, 5 * 60 * 1000);
});

/**
 * Load radar tenggat
 */
async function loadRadar() {
  try {
    const result = await API.call('tenggat.list');
    tenggatData = result.data;

    // Update summary
    document.getElementById('countMerah').textContent = tenggatData.summary.merah;
    document.getElementById('countKuning').textContent = tenggatData.summary.kuning;
    document.getElementById('countHijau').textContent = tenggatData.summary.hijau;

    // Update badge
    const badge = document.getElementById('tenggatBadge');
    if (tenggatData.summary.merah > 0) {
      badge.textContent = tenggatData.summary.merah;
      badge.style.display = 'inline-block';
    } else {
      badge.style.display = 'none';
    }

    // Render sections
    renderSection('merah', tenggatData.grouped.merah);
    renderSection('kuning', tenggatData.grouped.kuning);
    renderSection('hijau', tenggatData.grouped.hijau);

    // Show/hide empty state
    if (tenggatData.summary.total === 0) {
      document.getElementById('emptyState').classList.remove('hidden');
      document.getElementById('sectionMerah').style.display = 'none';
      document.getElementById('sectionKuning').style.display = 'none';
      document.getElementById('sectionHijau').style.display = 'none';
    } else {
      document.getElementById('emptyState').classList.add('hidden');
    }

    document.getElementById('loadingState').classList.add('hidden');
    document.getElementById('radarContent').classList.remove('hidden');

  } catch (error) {
    console.error('Load radar error:', error);
    showAlert('Gagal memuat radar: ' + error.message, 'error');
    document.getElementById('loadingState').classList.add('hidden');
  }
}

/**
 * Refresh radar (silent or with feedback)
 */
async function refreshRadar(silent = false) {
  if (!silent) {
    showAlert('Memperbarui data...', 'info');
  }

  try {
    await loadRadar();
    if (!silent) {
      showAlert('Radar berhasil diperbarui', 'success');
      setTimeout(() => hideAlert(), 2000);
    }
  } catch (error) {
    if (!silent) {
      showAlert('Gagal memperbarui: ' + error.message, 'error');
    }
  }
}

/**
 * Render section tenggat
 */
function renderSection(level, items) {
  const section = document.getElementById('section' + capitalize(level));
  const grid = document.getElementById('grid' + capitalize(level));

  if (!items || items.length === 0) {
    section.style.display = 'none';
    return;
  }

  section.style.display = 'block';

  const html = items.map(item => {
    const icon = getTipeIcon(item.sumberTipe);
    const countdown = item.sisaHari === 0 ? 'Hari Ini!' :
                      item.sisaHari === 1 ? 'Besok' :
                      item.sisaHari + ' hari lagi';

    return `
      <div class="tenggat-card ${level}" onclick="openTenggat('${item.sumberData?.link || '#'}')">
        <div class="tenggat-header">
          <div class="tenggat-tipe">${icon} ${formatTipe(item.sumberTipe)}</div>
          <div class="tenggat-countdown ${level}">${countdown}</div>
        </div>
        <div class="tenggat-nomor">${escapeHtml(item.sumberData?.nomor || '-')}</div>
        <div class="tenggat-perihal">${escapeHtml(item.sumberData?.perihal || '-')}</div>
        <div class="tenggat-footer">
          <div class="tenggat-tanggal">
            📅 ${formatTanggal(item.ditundaHingga || item.tanggalTenggat)}
          </div>
          ${item.ditundaHingga ? '<span style="color: var(--warning);">⏱️ Ditunda</span>' : ''}
        </div>
      </div>
    `;
  }).join('');

  grid.innerHTML = html;
}

/**
 * Open tenggat detail
 */
function openTenggat(link) {
  if (link && link !== '#') {
    window.location.href = link;
  }
}

/**
 * Get tipe icon
 */
function getTipeIcon(tipe) {
  switch (tipe) {
    case 'SURAT_MASUK': return '📨';
    case 'PAKET': return '📋';
    case 'KONTRAK': return '📄';
    case 'LEGALITAS': return '📑';
    case 'PEMINJAMAN': return '📚';
    default: return '📌';
  }
}

/**
 * Format tipe
 */
function formatTipe(tipe) {
  const labels = {
    'SURAT_MASUK': 'Surat Masuk',
    'PAKET': 'Paket Pengadaan',
    'KONTRAK': 'Kontrak',
    'LEGALITAS': 'Dokumen Legalitas',
    'PEMINJAMAN': 'Peminjaman Arsip'
  };
  return labels[tipe] || tipe;
}

/**
 * Format tanggal
 */
function formatTanggal(dateStr) {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  return d.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
}

/**
 * Capitalize first letter
 */
function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

/**
 * Escape HTML
 */
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text || '';
  return div.innerHTML;
}

/**
 * User menu
 */
function toggleUserMenu() {
  if (confirm('Logout dari sistem?')) {
    logout();
  }
}
