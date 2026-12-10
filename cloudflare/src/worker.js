// Cloudflare Worker 506: API arsip + penyajian build React.
import {
  clearSessionCookie,
  requireUser,
  sessionCookie,
  signSession,
  verifyPassword,
  REMEMBER_DAYS,
  SESSION_HOURS,
} from './auth.js';
import { HttpError, errorJson, json, readJson, requireMethod } from './http.js';
import {
  contentDisposition,
  deleteImage,
  getImage,
  imageResponse,
  maxFilesPerUpload,
  mimeForPath,
  putImage,
  readUploadForm,
  singleDownloadName,
  zipResponse,
} from './images.js';
import {
  serializeAlbum,
  serializeAlbumDetail,
  serializePhoto,
  serializeUser,
} from './serializers.js';
import { getState, nextId, nowIso, saveState } from './state.js';
import { validateAlbum, validateId, validateLogin, validatePhotoIds } from './validators.js';

const loginAttempts = new Map();

function albumPhotos(state, albumId) {
  return state.photos.filter((photo) => Number(photo.albumId) === Number(albumId));
}

function ownedAlbum(state, albumId, userId) {
  const album = state.albums.find((item) => Number(item.id) === Number(albumId));
  if (!album) throw new HttpError(404, 'Album tidak ditemukan.');
  if (Number(album.userId) !== Number(userId)) {
    throw new HttpError(403, 'Anda tidak memiliki akses ke album ini.');
  }
  return album;
}

function ownedPhoto(state, albumId, photoId) {
  const album = state.albums.find((item) => Number(item.id) === Number(albumId));
  if (!album) throw new HttpError(404, 'Album tidak ditemukan.');
  const photo = state.photos.find(
    (item) => Number(item.id) === Number(photoId) && Number(item.albumId) === Number(albumId),
  );
  if (!photo) throw new HttpError(404, 'Foto tidak ditemukan pada album ini.');
  return { album, photo };
}

function sortCreatedDesc(a, b) {
  return String(b.createdAt || '').localeCompare(String(a.createdAt || '')) || Number(b.id) - Number(a.id);
}

function albumWithPhotos(state, album) {
  return serializeAlbum(album, albumPhotos(state, album.id));
}

function photoWithAlbum(photo, album) {
  return serializePhoto({ ...photo, album: { id: album.id, title: album.title, memoryDate: album.memoryDate } });
}

function timelinePhotos(state, userId) {
  const albums = new Map(state.albums.filter((album) => Number(album.userId) === Number(userId)).map((album) => [Number(album.id), album]));
  const photos = state.photos
    .filter((photo) => albums.has(Number(photo.albumId)))
    .map((photo) => ({ photo, album: albums.get(Number(photo.albumId)) }));

  photos.sort((a, b) => {
    const aDate = a.photo.takenAt;
    const bDate = b.photo.takenAt;

    if (aDate === bDate) {
      return sortCreatedDesc(a.photo, b.photo);
    }
    if (!aDate) return -1;
    if (!bDate) return 1;
    return String(bDate).localeCompare(String(aDate)) || sortCreatedDesc(a.photo, b.photo);
  });

  return photos;
}

function checkLoginRate(request) {
  const ip = request.headers.get('cf-connecting-ip') || 'local';
  const now = Date.now();
  const record = loginAttempts.get(ip) || { count: 0, at: now };

  if (now - record.at > 10 * 60 * 1000) {
    record.count = 0;
    record.at = now;
  }

  if (record.count >= 10) {
    throw new HttpError(429, 'Terlalu banyak percobaan. Coba lagi 10 menit lagi.');
  }

  return { ip, record };
}

async function handleLogin(request, env, state) {
  requireMethod(request, 'POST');
  const body = await readJson(request);
  const { email, password, remember } = validateLogin(body);
  const { ip, record } = checkLoginRate(request);
  const user = state.users.find((item) => String(item.email).toLowerCase() === email.toLowerCase());

  const valid = user ? await verifyPassword(user, password, env) : false;
  if (!user || !valid) {
    record.count += 1;
    record.at = Date.now();
    loginAttempts.set(ip, record);
    throw new HttpError(401, 'Email atau kata sandi tidak sesuai.');
  }

  loginAttempts.delete(ip);
  const maxAge = (remember ? REMEMBER_DAYS * 24 : SESSION_HOURS) * 60 * 60;
  const token = await signSession(user.id, maxAge, env);

  return json(
    { message: 'Selamat datang kembali.', user: serializeUser(user) },
    200,
    { 'Set-Cookie': sessionCookie(token, maxAge, env) },
  );
}

function handleLogout(env) {
  return json(
    { message: 'Anda telah keluar.' },
    200,
    { 'Set-Cookie': clearSessionCookie(env) },
  );
}

async function handleMe(request, env, state) {
  requireMethod(request, 'GET');
  const user = await requireUser(request, env, state);
  return json({ user: serializeUser(user) });
}

async function handleHome(request, env, state) {
  requireMethod(request, 'GET');
  const user = await requireUser(request, env, state);
  const albums = state.albums
    .filter((album) => Number(album.userId) === Number(user.id))
    .sort(sortCreatedDesc);
  const visibleIds = new Set(albums.map((album) => Number(album.id)));
  const photos = state.photos.filter((photo) => visibleIds.has(Number(photo.albumId)));

  const recentPhotos = [...photos]
    .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')) || Number(b.id) - Number(a.id))
    .slice(0, 8)
    .map((photo) => photoWithAlbum(photo, albums.find((album) => Number(album.id) === Number(photo.albumId))));

  return json({
    albums: albums.slice(0, 6).map((album) => albumWithPhotos(state, album)),
    albumCount: albums.length,
    photoCount: photos.length,
    recentPhotos,
  });
}

async function handleTimeline(request, env, state) {
  requireMethod(request, 'GET');
  const user = await requireUser(request, env, state);
  const rows = timelinePhotos(state, user.id);
  const groups = new Map();

  for (const { photo, album } of rows) {
    const source = photo.takenAt || photo.createdAt;
    const year = source ? String(new Date(source).getUTCFullYear()) : 'Tanpa tahun';
    if (!groups.has(year)) groups.set(year, []);
    groups.get(year).push(photoWithAlbum(photo, album));
  }

  return json({
    groups: [...groups.entries()].map(([year, photos]) => ({ year, photos })),
    total: rows.length,
  });
}

async function handleAlbums(request, env, state, method) {
  const user = await requireUser(request, env, state);

  if (method === 'GET') {
    const albums = state.albums
      .filter((album) => Number(album.userId) === Number(user.id))
      .sort(sortCreatedDesc);
    const featured = albums.find((album) => Boolean(album.isFeatured)) || null;

    return json({
      albums: albums.map((album) => albumWithPhotos(state, album)),
      featured: featured ? albumWithPhotos(state, featured) : null,
    });
  }

  if (method === 'POST') {
    const data = validateAlbum(await readJson(request));
    const album = {
      id: nextId(state, 'album'),
      userId: Number(user.id),
      title: data.title,
      description: data.description,
      memoryDate: data.memoryDate,
      isFeatured: data.isFeatured,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };

    state.albums.push(album);
    await saveState(env, state);

    return json(
      { message: 'Album berhasil dibuat.', album: serializeAlbumDetail(album, []) },
      201,
    );
  }

  throw new HttpError(404, `Endpoint tidak ditemukan: ${method} /api/albums`);
}

async function handleAlbum(request, env, state, albumId, method) {
  const user = await requireUser(request, env, state);

  if (method === 'GET') {
    const album = ownedAlbum(state, albumId, user.id);
    return json({ album: serializeAlbumDetail(album, albumPhotos(state, album.id)) });
  }

  if (method === 'PUT') {
    const album = ownedAlbum(state, albumId, user.id);
    const data = validateAlbum(await readJson(request));
    album.title = data.title;
    album.description = data.description;
    album.memoryDate = data.memoryDate;
    album.isFeatured = data.isFeatured;
    album.updatedAt = nowIso();
    await saveState(env, state);

    return json({ message: 'Album berhasil diperbarui.', album: albumWithPhotos(state, album) });
  }

  if (method === 'DELETE') {
    const album = ownedAlbum(state, albumId, user.id);
    const photos = albumPhotos(state, album.id);
    state.albums = state.albums.filter((item) => Number(item.id) !== Number(album.id));
    state.photos = state.photos.filter((photo) => Number(photo.albumId) !== Number(album.id));
    await saveState(env, state);

    await Promise.all(photos.map((photo) => deleteImage(env, photo.path).catch((error) => {
      console.error('[506-worker] Gagal menghapus file album:', error);
    })));

    return json({ message: 'Album dan foto di dalamnya berhasil dihapus.' });
  }

  throw new HttpError(404, `Endpoint tidak ditemukan: ${method} /api/albums/${albumId}`);
}

async function handleUpload(request, env, state, albumId) {
  requireMethod(request, 'POST');
  const user = await requireUser(request, env, state);
  const album = ownedAlbum(state, albumId, user.id);

  if (request.headers.get('content-type')?.includes('application/json')) {
    throw new HttpError(415, 'Upload harus memakai multipart/form-data.');
  }

  const prepared = await readUploadForm(request, env);
  const existing = albumPhotos(state, album.id);
  let sortOrder = existing.reduce((max, photo) => Math.max(max, Number(photo.sortOrder) || 0), -1) + 1;

  if (prepared.length > maxFilesPerUpload(env)) {
    throw new HttpError(422, `Maksimal ${maxFilesPerUpload(env)} foto sekali unggah.`);
  }

  const uploadedKeys = [];
  const photos = [];

  try {
    for (const item of prepared) {
      const key = `uploads/${album.id}/${crypto.randomUUID()}.${item.ext}`;
      await putImage(env, key, item.bytes);
      uploadedKeys.push(key);

      photos.push({
        id: nextId(state, 'photo'),
        albumId: Number(album.id),
        path: key,
        caption: item.caption,
        takenAt: item.takenAt,
        sortOrder,
        createdAt: nowIso(),
        updatedAt: nowIso(),
      });

      sortOrder += 1;
    }

    state.photos.push(...photos);
    await saveState(env, state);
  } catch (error) {
    await Promise.all(uploadedKeys.map((key) => deleteImage(env, key).catch(() => {})));
    throw error;
  }

  return json(
    {
      message: 'Foto berhasil ditambahkan ke album.',
      photos: photos.map((photo) => serializePhoto(photo)),
    },
    201,
  );
}

async function handleImage(request, env, state, albumId, photoId) {
  requireMethod(request, 'GET');
  const user = await requireUser(request, env, state);
  ownedAlbum(state, albumId, user.id);
  const { photo } = ownedPhoto(state, albumId, photoId);
  const bytes = await getImage(env, photo.path);

  if (!bytes) throw new HttpError(404, 'File foto tidak ditemukan di storage.');
  return imageResponse(bytes, photo.path);
}

async function handleDownload(request, env, state, albumId) {
  requireMethod(request, 'POST');
  const user = await requireUser(request, env, state);
  const album = ownedAlbum(state, albumId, user.id);
  const body = await readJson(request);
  const photoIds = validatePhotoIds(body?.photoIds);
  const photos = photoIds.map((id) => {
    const photo = state.photos.find(
      (item) => Number(item.id) === Number(id) && Number(item.albumId) === Number(album.id),
    );
    if (!photo) throw new HttpError(404, 'Beberapa foto tidak ditemukan pada album ini.');
    return photo;
  });

  if (photos.length === 1) {
    const photo = photos[0];
    const bytes = await getImage(env, photo.path);
    if (!bytes) throw new HttpError(404, 'File foto tidak ditemukan di storage.');
    const filename = singleDownloadName(photo);

    return new Response(bytes, {
      headers: {
        'Content-Type': mimeForPath(photo.path),
        'Content-Length': String(bytes.length),
        'Content-Disposition': contentDisposition(filename),
        'Cache-Control': 'no-store',
      },
    });
  }

  return zipResponse(env, album, photos);
}

async function handleDeletePhoto(request, env, state, albumId, photoId) {
  requireMethod(request, 'DELETE');
  const user = await requireUser(request, env, state);
  ownedAlbum(state, albumId, user.id);
  const { photo } = ownedPhoto(state, albumId, photoId);

  state.photos = state.photos.filter((item) => Number(item.id) !== Number(photo.id));
  await saveState(env, state);
  await deleteImage(env, photo.path).catch((error) => {
    console.error('[506-worker] Gagal menghapus file foto:', error);
  });

  return json({ message: 'Foto berhasil dihapus.' });
}

async function handleBulkDelete(request, env, state, albumId) {
  requireMethod(request, 'DELETE');
  const user = await requireUser(request, env, state);
  const album = ownedAlbum(state, albumId, user.id);
  const body = await readJson(request);
  const photoIds = validatePhotoIds(body?.photoIds);
  const photos = photoIds.map((id) => {
    const photo = state.photos.find(
      (item) => Number(item.id) === Number(id) && Number(item.albumId) === Number(album.id),
    );
    if (!photo) throw new HttpError(404, 'Beberapa foto tidak ditemukan pada album ini.');
    return photo;
  });

  const ids = new Set(photos.map((photo) => Number(photo.id)));
  state.photos = state.photos.filter((photo) => !ids.has(Number(photo.id)));
  await saveState(env, state);

  await Promise.all(photos.map((photo) => deleteImage(env, photo.path).catch((error) => {
    console.error('[506-worker] Gagal menghapus file foto:', error);
  })));

  return json({ message: `${photos.length} foto berhasil dihapus.`, count: photos.length });
}

async function handleApi(request, env, url) {
  const path = url.pathname;

  if (path === '/api/health') {
    requireMethod(request, 'GET');
    return json({ status: 'ok', service: '506-api', timestamp: new Date().toISOString() });
  }

  if (path === '/api/auth/login') {
    const state = await getState(env);
    return handleLogin(request, env, state);
  }

  if (path === '/api/auth/logout') {
    requireMethod(request, 'POST');
    return handleLogout(env);
  }

  const state = await getState(env);

  if (path === '/api/auth/me') return handleMe(request, env, state);
  if (path === '/api/home') return handleHome(request, env, state);
  if (path === '/api/timeline') return handleTimeline(request, env, state);
  if (path === '/api/albums') return handleAlbums(request, env, state, request.method);

  const photosMatch = /^\/api\/albums\/([^/]+)\/photos$/.exec(path);
  if (photosMatch) return handleUpload(request, env, state, validateId(photosMatch[1]));

  const downloadMatch = /^\/api\/albums\/([^/]+)\/photos\/download$/.exec(path);
  if (downloadMatch) return handleDownload(request, env, state, validateId(downloadMatch[1]));

  const bulkMatch = /^\/api\/albums\/([^/]+)\/photos\/bulk$/.exec(path);
  if (bulkMatch) return handleBulkDelete(request, env, state, validateId(bulkMatch[1]));

  const imageMatch = /^\/api\/albums\/([^/]+)\/photos\/([^/]+)\/image$/.exec(path);
  if (imageMatch) {
    return handleImage(
      request,
      env,
      state,
      validateId(imageMatch[1]),
      validateId(imageMatch[2]),
    );
  }

  const photoMatch = /^\/api\/albums\/([^/]+)\/photos\/([^/]+)$/.exec(path);
  if (photoMatch) {
    return handleDeletePhoto(
      request,
      env,
      state,
      validateId(photoMatch[1]),
      validateId(photoMatch[2]),
    );
  }

  const albumMatch = /^\/api\/albums\/([^/]+)$/.exec(path);
  if (albumMatch) {
    return handleAlbum(request, env, state, validateId(albumMatch[1]), request.method);
  }

  throw new HttpError(404, `Endpoint tidak ditemukan: ${request.method} ${path}`);
}

async function serveAssets(request, env) {
  const response = await env.ASSETS.fetch(request);
  const headers = new Headers(response.headers);
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Referrer-Policy', 'same-origin');
  headers.set('X-Frame-Options', 'DENY');
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    try {
      if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
        return await handleApi(request, env, url);
      }

      return await serveAssets(request, env);
    } catch (error) {
      return errorJson(error);
    }
  },
};
