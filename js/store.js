/**
 * e-Arsip v1.5 Frontend
 * store.js - LocalStorage Manager
 *
 * Handle LocalStorage operations dengan versioning
 */

const Store = {
  // Keys
  KEYS: {
    SESSION: CONFIG.SESSION_KEY,
    CACHE_PREFIX: CONFIG.CACHE_VERSION + ':',
    USER: 'user',
    BOOT: 'boot',
    LAST_ACTIVITY: 'last_activity',
    REMEMBER_ME: 'remember_me'
  },

  /**
   * Set item ke localStorage dengan cache version
   */
  set(key, value) {
    try {
      const storageKey = this.KEYS.CACHE_PREFIX + key;
      localStorage.setItem(storageKey, JSON.stringify(value));
      return true;
    } catch (e) {
      console.error('Store.set error:', e);
      return false;
    }
  },

  /**
   * Get item dari localStorage
   */
  get(key) {
    try {
      const storageKey = this.KEYS.CACHE_PREFIX + key;
      const value = localStorage.getItem(storageKey);
      return value ? JSON.parse(value) : null;
    } catch (e) {
      console.error('Store.get error:', e);
      return null;
    }
  },

  /**
   * Remove item dari localStorage
   */
  remove(key) {
    try {
      const storageKey = this.KEYS.CACHE_PREFIX + key;
      localStorage.removeItem(storageKey);
      return true;
    } catch (e) {
      console.error('Store.remove error:', e);
      return false;
    }
  },

  /**
   * Clear semua item dengan cache version
   */
  clear() {
    try {
      const prefix = this.KEYS.CACHE_PREFIX;
      const keys = Object.keys(localStorage);
      keys.forEach(key => {
        if (key.startsWith(prefix)) {
          localStorage.removeItem(key);
        }
      });
      return true;
    } catch (e) {
      console.error('Store.clear error:', e);
      return false;
    }
  },

  /**
   * Set session token
   */
  setSession(token) {
    this.set(this.KEYS.SESSION, token);
  },

  /**
   * Get session token
   */
  getSession() {
    return this.get(this.KEYS.SESSION);
  },

  /**
   * Remove session token
   */
  clearSession() {
    this.remove(this.KEYS.SESSION);
    this.remove(this.KEYS.USER);
    this.remove(this.KEYS.BOOT);
  },

  /**
   * Set user data
   */
  setUser(user) {
    this.set(this.KEYS.USER, user);
  },

  /**
   * Get user data
   */
  getUser() {
    return this.get(this.KEYS.USER);
  },

  /**
   * Update last activity timestamp
   */
  updateActivity() {
    this.set(this.KEYS.LAST_ACTIVITY, Date.now());
  },

  /**
   * Get last activity timestamp
   */
  getLastActivity() {
    return this.get(this.KEYS.LAST_ACTIVITY) || Date.now();
  },

  /**
   * Check if session is idle
   */
  isIdle() {
    const lastActivity = this.getLastActivity();
    const idleTime = Date.now() - lastActivity;
    return idleTime > CONFIG.IDLE_TIMEOUT;
  }
};

// Export untuk digunakan di file lain
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Store;
}
