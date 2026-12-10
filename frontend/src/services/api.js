import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL || '/api';

export const api = axios.create({
  baseURL,
  withCredentials: true,
  timeout: 60000,
  headers: { Accept: 'application/json' },
});

export const apiOrigin = baseURL.startsWith('http')
  ? new URL(baseURL).origin
  : window.location.origin;

export function mediaUrl(pathValue) {
  if (!pathValue) return null;
  if (/^https?:\/\//i.test(pathValue)) return pathValue;
  return `${apiOrigin}${pathValue}`;
}

export function getErrorMessage(error) {
  if (error?.response?.data?.message) return error.response.data.message;
  if (error?.code === 'ERR_NETWORK') {
    return 'Tidak dapat terhubung ke server. Periksa koneksi atau status backend.';
  }
  if (error?.response?.status === 401) {
    return 'Sesi Anda telah berakhir. Silakan masuk kembali.';
  }
  return error?.message || 'Terjadi kesalahan. Coba lagi.';
}

export function filenameFromDisposition(disposition, fallback = 'unduhan') {
  if (!disposition) return fallback;

  const utf8 = disposition.match(/filename\*=UTF-8''([^;]+)/i);
  if (utf8?.[1]) return decodeURIComponent(utf8[1]);

  const plain = disposition.match(/filename="?([^";]+)"?/i);
  return plain?.[1] || fallback;
}

export function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
