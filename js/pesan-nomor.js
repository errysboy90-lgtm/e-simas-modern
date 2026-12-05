/**
 * e-Arsip v1.5 Frontend
 * pesan-nomor.js - Pesan Nomor Surat Logic
 */

// State
let suratCount = 0;
let jenisSuratList = [];

// Initialize
document.addEventListener('DOMContentLoaded', async function() {
  if (!requireAuth()) return;

  await loadJenisSurat();
  addSuratItem(); // Add first item

  // Form submit
  document.getElementById('pesanNomorForm').addEventListener('submit', handleSubmit);
});

/**
 * Load jenis surat dari backend
 */
async function loadJenisSurat() {
  try {
    // For MVP, use static data
    // TODO: Load from API (pengaturan.jenisSurat)
    jenisSuratList = [
      { id: 'SPN', kode: 'SPN', nama: 'Surat Penawaran' },
      { id: 'SPP', kode: 'SPP', nama: 'Surat Permintaan Penawaran' },
      { id: 'PO', kode: 'PO', nama: 'Purchase Order' },
      { id: 'SPK', kode: 'SPK', nama: 'Surat Perintah Kerja' },
      { id: 'KTR', kode: 'KTR', nama: 'Kontrak' },
      { id: 'BAP', kode: 'BAP', nama: 'Berita Acara Pemeriksaan' },
      { id: 'BAST', kode: 'BAST', nama: 'Berita Acara Serah Terima' },
      { id: 'SJ', kode: 'SJ', nama: 'Surat Jalan' },
      { id: 'INV', kode: 'INV', nama: 'Faktur/Invoice' },
      { id: 'SK', kode: 'SK', nama: 'Surat Keluar Umum' }
    ];
  } catch (error) {
    console.error('Load jenis surat error:', error);
  }
}

/**
 * Add surat item to form
 */
function addSuratItem() {
  if (suratCount >= 20) {
    alert('Maksimal 20 surat per batch');
    return;
  }

  suratCount++;
  const container = document.getElementById('suratList');

  const itemDiv = document.createElement('div');
  itemDiv.className = 'surat-item';
  itemDiv.id = 'surat-' + suratCount;

  const jenisOptions = jenisSuratList.map(j =>
    `<option value="${j.id}">${j.kode} — ${j.nama}</option>`
  ).join('');

  itemDiv.innerHTML = `
    <div class="surat-item-header">
      <div class="surat-item-number">Surat #${suratCount}</div>
      ${suratCount > 1 ? `<button type="button" class="remove-btn" onclick="removeSuratItem(${suratCount})">Hapus</button>` : ''}
    </div>

    <div class="form-row">
      <div class="form-group">
        <label class="form-label">Jenis Surat *</label>
        <select class="input" name="jenis_${suratCount}" required>
          <option value="">Pilih jenis surat</option>
          ${jenisOptions}
        </select>
      </div>

      <div class="form-group">
        <label class="form-label">Tanggal Surat *</label>
        <input type="date" class="input" name="tanggal_${suratCount}" required value="${getTodayDate()}">
      </div>
    </div>

    <div class="form-row-full">
      <div class="form-group">
        <label class="form-label">Perihal / Hal *</label>
        <input type="text" class="input" name="perihal_${suratCount}" placeholder="Contoh: Penawaran Harga Barang X" required>
      </div>
    </div>

    <div class="form-row">
      <div class="form-group">
        <label class="form-label">Tujuan</label>
        <input type="text" class="input" name="tujuan_${suratCount}" placeholder="Contoh: PT. Nama Perusahaan">
      </div>

      <div class="form-group">
        <label class="form-label">Sifat</label>
        <select class="input" name="sifat_${suratCount}">
          <option value="BIASA">Biasa</option>
          <option value="PENTING">Penting</option>
          <option value="RAHASIA">Rahasia</option>
        </select>
      </div>
    </div>
  `;

  container.appendChild(itemDiv);

  // Update add button state
  document.getElementById('addMoreBtn').disabled = suratCount >= 20;
}

/**
 * Remove surat item
 */
function removeSuratItem(id) {
  const item = document.getElementById('surat-' + id);
  if (item) {
    item.remove();
  }

  // Renumber remaining items
  const items = document.querySelectorAll('.surat-item');
  suratCount = items.length;

  items.forEach((item, index) => {
    const newNumber = index + 1;
    item.id = 'surat-' + newNumber;
    item.querySelector('.surat-item-number').textContent = 'Surat #' + newNumber;
  });

  document.getElementById('addMoreBtn').disabled = false;
}

/**
 * Handle form submit
 */
async function handleSubmit(e) {
  e.preventDefault();

  const submitBtn = document.getElementById('submitBtn');
  const btnText = document.getElementById('btnText');
  const btnLoading = document.getElementById('btnLoading');

  submitBtn.disabled = true;
  btnText.classList.add('hidden');
  btnLoading.classList.remove('hidden');
  hideAlert();

  try {
    // Collect form data
    const items = [];
    const formData = new FormData(e.target);

    for (let i = 1; i <= suratCount; i++) {
      const jenisId = formData.get('jenis_' + i);
      if (!jenisId) continue; // Skip if removed

      items.push({
        idJenis: jenisId,
        perihal: formData.get('perihal_' + i),
        tanggalSurat: formData.get('tanggal_' + i),
        tujuan: formData.get('tujuan_' + i) || '',
        sifat: formData.get('sifat_' + i) || 'BIASA',
        idPaket: ''
      });
    }

    if (items.length === 0) {
      throw new Error('Minimal 1 surat harus diisi');
    }

    // Generate reqId
    const reqId = generateUUID();

    // Call API
    const result = await API.call('suratKeluar.pesanNomor', {
      reqId: reqId,
      items: items
    });

    // Save to IndexedDB for offline access
    Store.set('last_pesan_nomor_' + reqId, result.data);

    // Redirect to result page
    window.location.href = 'hasil-pesan-nomor.html?id=' + reqId;

  } catch (error) {
    console.error('Pesan nomor error:', error);
    showAlert('Gagal memesan nomor: ' + error.message, 'error');

    submitBtn.disabled = false;
    btnText.classList.remove('hidden');
    btnLoading.classList.add('hidden');
  }
}

/**
 * Helpers
 */
function getTodayDate() {
  return new Date().toISOString().split('T')[0];
}

function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

function toggleUserMenu() {
  if (confirm('Logout dari sistem?')) {
    logout();
  }
}
