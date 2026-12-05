/**
 * e-Arsip v1.5 Frontend
 * hasil-pesan-nomor.js - Display Hasil Pesan Nomor dengan QR Code
 */

// Initialize
document.addEventListener('DOMContentLoaded', async function() {
  if (!requireAuth()) return;

  const urlParams = new URLSearchParams(window.location.search);
  const reqId = urlParams.get('id');

  if (!reqId) {
    showAlert('ID pemesanan tidak ditemukan', 'error');
    return;
  }

  await loadHasil(reqId);
});

/**
 * Load hasil pesan nomor
 */
async function loadHasil(reqId) {
  try {
    // Try get from localStorage first (fresh dari form submit)
    let data = Store.get('last_pesan_nomor_' + reqId);

    if (!data) {
      // Fetch from backend
      showAlert('Memuat data...', 'info');

      // TODO: Implement API endpoint untuk retrieve hasil by reqId
      // const result = await API.call('suratKeluar.getHasilPesan', { reqId });
      // data = result.data;

      throw new Error('Data tidak ditemukan. Silakan pesan nomor ulang.');
    }

    // Render results
    renderHasil(data.items || data);

    document.getElementById('loadingState').classList.add('hidden');
    document.getElementById('resultsContainer').classList.remove('hidden');
    document.getElementById('actionButtons').classList.remove('hidden');

    hideAlert();

    // Show success alert
    showAlert(data.items.length + ' nomor surat berhasil dipesan!', 'success');
    setTimeout(() => hideAlert(), 3000);

  } catch (error) {
    console.error('Load hasil error:', error);
    showAlert('Gagal memuat hasil: ' + error.message, 'error');
    document.getElementById('loadingState').classList.add('hidden');
  }
}

/**
 * Render hasil items
 */
function renderHasil(items) {
  const container = document.getElementById('resultsContainer');

  items.forEach((item, index) => {
    const cardDiv = document.createElement('div');
    cardDiv.className = 'result-card';
    cardDiv.innerHTML = `
      <div class="result-header">
        <div class="result-number">Surat #${index + 1} dari ${items.length}</div>
        <span class="badge badge-success">✓ Dipesan</span>
      </div>

      <div class="nomor-surat">
        <span id="nomor_${index}">${escapeHtml(item.nomorSurat)}</span>
        <button class="btn btn-secondary" style="font-size: 13px; padding: 6px 12px;" onclick="copyNomor(${index})">
          📋 Salin
        </button>
      </div>

      <div class="perihal-text">${escapeHtml(item.perihal)}</div>

      <div class="qr-container">
        <div class="qr-code" id="qr_${index}"></div>

        <div class="qr-actions">
          <button class="action-btn" onclick="copyBarcode('${item.qrData.text}')">
            <svg class="action-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/>
            </svg>
            <span>Salin Data Barcode</span>
          </button>

          <button class="action-btn" onclick="downloadQR(${index})">
            <svg class="action-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/>
            </svg>
            <span>Download QR (PNG)</span>
          </button>

          <button class="action-btn" onclick="window.print()">
            <svg class="action-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"/>
            </svg>
            <span>Cetak Halaman Ini</span>
          </button>
        </div>
      </div>

      <div class="info-grid">
        <div class="info-label">Nomor Urut:</div>
        <div class="info-value">${item.nomorUrut}</div>

        <div class="info-label">Status:</div>
        <div class="info-value"><span class="badge badge-cyan">NOMOR_DIPESAN</span></div>

        <div class="info-label">QR Code Info:</div>
        <div class="info-value" style="font-size: 12px; font-family: monospace; word-break: break-all;">${item.qrData.text}</div>
      </div>
    `;

    container.appendChild(cardDiv);

    // Generate QR Code (400x400 px)
    new QRCode(document.getElementById('qr_' + index), {
      text: item.qrData.text,
      width: 400,
      height: 400,
      colorDark: '#000000',
      colorLight: '#ffffff',
      correctLevel: QRCode.CorrectLevel.H
    });
  });
}

/**
 * Copy nomor surat
 */
function copyNomor(index) {
  const nomor = document.getElementById('nomor_' + index).textContent;
  copyToClipboard(nomor);
  showAlert('Nomor surat berhasil disalin: ' + nomor, 'success');
  setTimeout(() => hideAlert(), 2000);
}

/**
 * Copy barcode data
 */
function copyBarcode(data) {
  copyToClipboard(data);
  showAlert('Data barcode berhasil disalin', 'success');
  setTimeout(() => hideAlert(), 2000);
}

/**
 * Download QR sebagai PNG
 */
function downloadQR(index) {
  const qrCanvas = document.querySelector('#qr_' + index + ' canvas');
  if (!qrCanvas) {
    alert('QR code belum siap');
    return;
  }

  const nomor = document.getElementById('nomor_' + index).textContent.replace(/\//g, '-');

  qrCanvas.toBlob(function(blob) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'QR_' + nomor + '.png';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  });

  showAlert('QR code berhasil diunduh', 'success');
  setTimeout(() => hideAlert(), 2000);
}

/**
 * Copy to clipboard helper
 */
function copyToClipboard(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text);
  } else {
    // Fallback for older browsers
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
  }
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
