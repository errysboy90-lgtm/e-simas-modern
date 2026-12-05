/**
 * e-Arsip v1.5 Frontend
 * api.js - API Client dengan SWR pattern
 *
 * Handle komunikasi dengan backend GAS
 * Implementasi gas-instant-ux-pro principles
 */

const API = {
  // State
  _inFlight: {},
  _writeEpoch: 0,

  /**
   * Call backend API
   * @param {string} action - Action name (module.method)
   * @param {Object} data - Request payload
   * @param {Object} options - Options { skipAuth, timeout }
   * @returns {Promise<Object>}
   */
  async call(action, data = {}, options = {}) {
    const isWrite = !/^(get|list|fetch|read|boot|status|verifikasi)/i.test(action);

    // Increment write epoch untuk invalidate in-flight cache
    if (isWrite) {
      this._writeEpoch++;
    }

    // Deduplikasi request baca yang sama (gas-instant-ux-pro)
    if (!isWrite && !options.fresh) {
      const cacheKey = `${this._writeEpoch}|${action}|${JSON.stringify(data)}`;
      if (this._inFlight[cacheKey]) {
        return this._inFlight[cacheKey];
      }

      const promise = this._execute(action, data, options);
      this._inFlight[cacheKey] = promise;

      promise
        .then(() => delete this._inFlight[cacheKey])
        .catch(() => delete this._inFlight[cacheKey]);

      return promise;
    }

    return this._execute(action, data, options);
  },

  /**
   * Execute actual API call
   */
  async _execute(action, data, options) {
    const timeout = options.timeout || (action === 'auth.login' ? 25000 : 15000);

    // Buat payload
    const payload = {
      action: action,
      ...data
    };

    // Tambahkan token jika bukan public endpoint
    if (!options.skipAuth) {
      const token = Store.getSession();
      if (token) {
        payload.token = token;
      }
    }

    // Create AbortController untuk timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    try {
      const response = await fetch(CONFIG.API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8' // WAJIB untuk GAS (gas-pro-api)
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
        redirect: 'follow' // Handle 302 redirect dari GAS
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();

      // Handle error dari backend
      if (!result.success) {
        const error = new Error(result.message || 'Terjadi kesalahan');
        error.code = result.error?.code || 'UNKNOWN_ERROR';
        error.result = result;
        throw error;
      }

      // Update activity timestamp (kecuali untuk status check)
      if (action !== 'auth.checkActivity') {
        Store.updateActivity();
      }

      return result;

    } catch (error) {
      clearTimeout(timeoutId);

      if (error.name === 'AbortError') {
        throw new Error('Request timeout. Silakan coba lagi.');
      }

      // Auto-retry untuk read operations (max 2x)
      if (!options._retryCount && !/^(auth|status)/.test(action)) {
        options._retryCount = (options._retryCount || 0) + 1;
        if (options._retryCount < 2) {
          console.log(`Retry ${options._retryCount} for ${action}`);
          await this._delay(1000 * options._retryCount);
          return this._execute(action, data, options);
        }
      }

      throw error;
    }
  },

  /**
   * Helper delay
   */
  _delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  },

  /**
   * GET dengan cache local (SWR pattern)
   */
  async getWithCache(action, data = {}, ttl = 60000) {
    const cacheKey = `api_cache:${action}:${JSON.stringify(data)}`;
    const cached = Store.get(cacheKey);

    if (cached && cached.exp > Date.now()) {
      // Return cached, refresh di background
      this.call(action, data).then(result => {
        Store.set(cacheKey, {
          data: result.data,
          exp: Date.now() + ttl
        });
      }).catch(() => {});

      return { success: true, data: cached.data, cached: true };
    }

    // Fresh fetch
    const result = await this.call(action, data);
    Store.set(cacheKey, {
      data: result.data,
      exp: Date.now() + ttl
    });

    return result;
  },

  /**
   * Public endpoints
   */
  async getStatus() {
    return this.call('status', {}, { skipAuth: true, timeout: 10000 });
  },

  async verifyDocument(kode) {
    return this.call('verifikasi', { kode }, { skipAuth: true });
  }
};

// Export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = API;
}
