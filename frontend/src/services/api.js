// Alamat backend. Untuk deploy, isi VITE_API_URL (contoh: https://parit-kita-api.vercel.app)
const BASE = (import.meta.env.VITE_API_URL || "http://localhost:5000")
  .replace(/\/+$/, "")
  .replace(/\/api$/, "");

export const API_ORIGIN = BASE;
export const API_ROOT = `${BASE}/api`;
export const API_LAPORAN = `${API_ROOT}/laporan`;
export const API_AUTH = `${API_ROOT}/auth`;

// Header Authorization (token login) untuk endpoint yang butuh akun
export function authHeaders(user, extra = {}) {
  return user?.token ? { ...extra, Authorization: `Bearer ${user.token}` } : extra;
}

// Foto dari backend berupa path relatif (/api/laporan/:id/foto/...); foto eksternal dibiarkan
export function fotoSrc(url) {
  if (!url) return "";
  return url.startsWith("/") ? `${API_ORIGIN}${url}` : url;
}


// Dipanggil bila server menjawab 401 (token kedaluwarsa / tidak cocok): App akan keluar otomatis
export function notifySessionExpired() {
  window.dispatchEvent(new Event("paritkita:session-expired"));
}
