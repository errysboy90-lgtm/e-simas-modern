/**
 * e-Arsip v1.5 Frontend
 * config.js - Konfigurasi API Endpoint
 *
 * PENTING: Isi GAS_URL dengan Web App URL dari deployment backend
 */

const GAS_URL = 'https://script.google.com/macros/s/AKfycbwjyJ3snohaECdoavsRzoJwMf3B_Q8uUwPC81K5vrg-Nfl0-kn18WkIKD0XNFf6o4c0/exec';

// Jangan ubah konfigurasi di bawah ini
const CONFIG = {
  API_URL: GAS_URL,
  APP_NAME: 'e-Arsip',
  APP_VERSION: '1.5.0',
  CACHE_VERSION: 'v1.5',
  SESSION_KEY: 'earsip_session',
  IDLE_TIMEOUT: 15 * 60 * 1000, // 15 menit dalam ms
  WARNING_BEFORE_LOGOUT: 60 * 1000 // 1 menit sebelum logout
};

// Export untuk digunakan di file lain
if (typeof module !== 'undefined' && module.exports) {
  module.exports = CONFIG;
}
