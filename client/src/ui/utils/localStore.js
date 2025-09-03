const KEY = 'neonraw_token';
export default {
  getToken() {
    try { return localStorage.getItem(KEY); } catch { return null; }
  },
  setToken(t) {
    try { localStorage.setItem(KEY, t); } catch {}
  },
  clear() {
    try { localStorage.removeItem(KEY); } catch {}
  }
};