/**
 * e-Arsip v1.5 Frontend
 * detail-paket.js - Detail Paket dengan Progress Tracking
 */

// Tahap paket config
const TAHAP_CONFIG = {
  PROSPEK: { order: 1, label: 'Prospek', icon: '🔍' },
  PENAWARAN: { order: 2, label: 'Penawaran', icon: '📝' },
  NEGOSIASI: { order: 3, label: 'Negosiasi', icon: '🤝' },
  SPK: { order: 4, label: 'SPK/Kontrak', icon: '📄' },
  PENGERJAAN: { order: 5, label: 'Pengerjaan', icon: '🔨' },
  SERAH_TERIMA: { order: 6, label: 'Serah Terima', icon: '📦' },
  PEMBAYARAN: { order: 7, label: 'Pembayaran', icon: '💰' },
  SELESAI: { order: 8, label: 'Selesai', icon: '✅' }
};

// State
let paketData = null;

// Initialize
document.addEventListener('DOMContentLoaded', async function() {
  if (!requireAuth()) return;

  const urlParams = new URLSearchParams(window.location.search);
  const id = urlParams.get('id');

  if (!id) {
    showAlert('ID paket tidak ditemukan', 'error');
    return;
  }

  await loadDetail(id);
});

/**
 * Load detail paket
 */
async function loadDetail(id) {
  try {
    const result = await API.call('paket.detail', { id });
    paketData = result.data;

    // Render header
    renderHeader(paketData.paket);

    // Render stepper
    renderStepper(paketData.paket.tahap, paketData.paket.status);

    // Render checklist
    renderChecklist(paketData.checklist, paketData.progress);

    document.getElementById('loadingState').classList.add('hidden');
    document.getElementById('detailContent').classList.remove('hidden');

  } catch (error) {
    console.error('Load detail error:', error);
    showAlert('Gagal memuat detail: ' + error.message, 'error');
    document.getElementById('loadingState').classList.add('hidden');
  }
}

/**
 * Render header paket
 */
function renderHeader(paket) {
  document.getElementById('paketNama').textContent = paket.nama;
  document.getElementById('paketKode').textContent = paket.kode;
  document.getElementById('paketPemilik').textContent = paket.pemilikPekerjaan || '-';
  document.getElementById('paketNilai').textContent = formatRupiah(paket.nilai);
  document.getElementById('paketPIC').textContent = paket.picInternal || '-';
  document.getElementById('paketTanggal').textContent = formatTanggal(paket.tanggalMulai);
}

/**
 * Render progress stepper
 */
function renderStepper(tahapAktif, status) {
  const container = document.getElementById('stepper');
  container.innerHTML = '';

  Object.keys(TAHAP_CONFIG).forEach(key => {
    const config = TAHAP_CONFIG[key];
    const stepDiv = document.createElement('div');

    let stepClass = 'step';
    let icon = config.order;

    if (status === 'GAGAL') {
      stepDiv.className = 'step failed';
      icon = '✗';
    } else if (key === tahapAktif) {
      stepClass = 'step active';
      icon = config.icon;
    } else if (config.order < TAHAP_CONFIG[tahapAktif].order) {
      stepClass = 'step completed';
      icon = '✓';
    }

    stepDiv.className = stepClass;

    stepDiv.innerHTML = `
      <div class="step-circle">${icon}</div>
      <div class="step-label">${config.label}</div>
    `;

    container.appendChild(stepDiv);
  });
}

/**
 * Render checklist berkas
 */
function renderChecklist(items, progress) {
  const container = document.getElementById('checklistItems');

  if (!items || items.length === 0) {
    container.innerHTML = '<p class="text-muted" style="text-align: center; padding: 24px;">Belum ada checklist berkas</p>';
    return;
  }

  // Update progress bar
  document.getElementById('progressFill').style.width = progress.persen + '%';
  document.getElementById('progressText').textContent = progress.persen + '% (' + progress.lengkap + '/' + progress.total + ')';

  // Render items
  container.innerHTML = items.map(item => {
    const icon = getStatusIcon(item.statusBerkas);
    const wajibBadge = item.wajib === 'YA'
      ? '<span class="badge badge-danger" style="font-size: 10px;">WAJIB</span>'
      : '<span class="badge badge-cyan" style="font-size: 10px;">OPSIONAL</span>';

    return `
      <div class="checklist-item">
        <div class="checklist-icon">${icon}</div>
        <div class="checklist-content">
          <div class="checklist-name">
            ${escapeHtml(item.namaBerkas)}
            ${wajibBadge}
          </div>
          ${item.catatanStaf ? `<div class="checklist-catatan">${escapeHtml(item.catatanStaf)}</div>` : ''}
        </div>
        <select
          class="checklist-status-select"
          data-id="${item.id}"
          onchange="updateChecklistStatus('${item.id}', this.value)"
        >
          <option value="TIDAK_ADA" ${item.statusBerkas === 'TIDAK_ADA' ? 'selected' : ''}>Tidak Ada</option>
          <option value="ADA_COPY" ${item.statusBerkas === 'ADA_COPY' ? 'selected' : ''}>Ada Copy</option>
          <option value="ADA_ASLI" ${item.statusBerkas === 'ADA_ASLI' ? 'selected' : ''}>Ada Asli</option>
          <option value="TIDAK_BERLAKU" ${item.statusBerkas === 'TIDAK_BERLAKU' ? 'selected' : ''}>Tidak Berlaku</option>
        </select>
      </div>
    `;
  }).join('');
}

/**
 * Update status checklist
 */
async function updateChecklistStatus(idChecklist, statusBaru) {
  try {
    showAlert('Menyimpan...', 'info');

    await API.call('paket.updateChecklist', {
      idChecklist: idChecklist,
      statusBerkas: statusBaru
    });

    // Reload untuk update progress
    const urlParams = new URLSearchParams(window.location.search);
    const id = urlParams.get('id');
    await loadDetail(id);

    showAlert('Status berkas berhasil diupdate', 'success');
    setTimeout(() => hideAlert(), 2000);

  } catch (error) {
    console.error('Update checklist error:', error);
    showAlert('Gagal update: ' + error.message, 'error');
  }
}

/**
 * Get status icon
 */
function getStatusIcon(status) {
  switch (status) {
    case 'ADA_ASLI': return '✅';
    case 'ADA_COPY': return '📄';
    case 'TIDAK_BERLAKU': return '➖';
    default: return '⭕';
  }
}

/**
 * Format helpers
 */
function formatRupiah(nilai) {
  if (!nilai) return 'Rp 0';
  return 'Rp ' + new Intl.NumberFormat('id-ID').format(nilai);
}

function formatTanggal(dateStr) {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  return d.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text || '';
  return div.innerHTML;
}

function toggleUserMenu() {
  if (confirm('Logout dari sistem?')) {
    logout();
  }
}
