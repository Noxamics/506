// Validasi request yang meniru pesan Zod backend Express 506.
import { HttpError } from './http.js';

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const ID = /^\d+$/;

export function validateLogin(body) {
  const email = typeof body?.email === 'string' ? body.email.trim() : '';
  const password = typeof body?.password === 'string' ? body.password : '';

  if (!email) throw new HttpError(422, 'Email wajib diisi.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new HttpError(422, 'Format email tidak valid.');
  }
  if (!password) throw new HttpError(422, 'Kata sandi wajib diisi.');

  const remember = [true, 1, '1', 'true'].includes(body?.remember);
  return { email, password, remember };
}

export function validateAlbum(body) {
  const title = typeof body?.title === 'string' ? body.title.trim() : '';
  if (!title) throw new HttpError(422, 'Beri album ini sebuah judul.');
  if (title.length > 120) {
    throw new HttpError(422, 'Judul album terlalu panjang. Maksimal 120 karakter.');
  }

  let description = null;
  if (typeof body?.description === 'string') {
    const trimmed = body.description.trim();
    description = trimmed === '' ? null : trimmed;
  }
  if (description && description.length > 2000) {
    throw new HttpError(422, 'Cerita album terlalu panjang. Maksimal 2.000 karakter.');
  }

  let memoryDate = null;
  if (body?.memoryDate !== undefined && body?.memoryDate !== null && body?.memoryDate !== '') {
    if (typeof body.memoryDate !== 'string' || !DATE_ONLY.test(body.memoryDate)) {
      throw new HttpError(422, 'Tanggal tidak valid.');
    }
    memoryDate = body.memoryDate;
  }

  const isFeatured = [true, 1, '1', 'true'].includes(body?.isFeatured);
  return { title, description, memoryDate, isFeatured };
}

export function validateId(value) {
  if (!ID.test(String(value))) throw new HttpError(422, 'ID tidak valid.');
  return Number(value);
}

export function validatePhotoIds(value) {
  if (!Array.isArray(value) || value.length === 0) {
    throw new HttpError(422, 'Pilih minimal satu foto.');
  }
  if (value.length > 500) {
    throw new HttpError(422, 'Terlalu banyak foto dalam satu permintaan.');
  }

  const ids = value.map((id) => {
    if (!ID.test(String(id))) throw new HttpError(422, 'ID foto tidak valid.');
    return Number(id);
  });

  if (new Set(ids).size !== ids.length) {
    throw new HttpError(422, 'ID foto tidak boleh duplikat.');
  }

  return ids;
}
