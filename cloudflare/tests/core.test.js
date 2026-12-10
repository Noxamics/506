import assert from 'node:assert/strict';
import test from 'node:test';
import { derivePasswordHash, verifyPassword } from '../src/auth.js';
import {
  detectImage,
  slugify,
  contentDisposition,
} from '../src/images.js';
import {
  serializeAlbum,
  serializeAlbumDetail,
  serializePhoto,
  toDateOnly,
} from '../src/serializers.js';
import {
  validateAlbum,
  validatePhotoIds,
} from '../src/validators.js';

test('PBKDF2 hash cocok dengan password yang sama', async () => {
  const salt = Buffer.from('0123456789abcdef').toString('base64');
  const hash = await derivePasswordHash('meijuni', salt, 1000);

  const user = {
    password: { scheme: 'pbkdf2-sha256', iterations: 1000, salt, hash },
  };

  assert.equal(await verifyPassword(user, 'meijuni', {}), true);
  assert.equal(await verifyPassword(user, 'salah', {}), false);
});

test('serializer album menghitung cover dan jumlah foto', () => {
  const album = {
    id: 3,
    title: 'Coba',
    description: null,
    memoryDate: '2026-05-06',
    isFeatured: false,
    createdAt: '2026-12-07T11:32:21.000Z',
    updatedAt: '2026-12-07T11:32:21.000Z',
  };

  const photos = [
    {
      id: 4,
      albumId: 3,
      path: 'archive/3/b.jpg',
      caption: null,
      takenAt: null,
      sortOrder: 2,
      createdAt: '2026-12-08T00:20:01.000Z',
      updatedAt: '2026-12-08T00:20:01.000Z',
    },
    {
      id: 3,
      albumId: 3,
      path: 'archive/3/a.jpg',
      caption: null,
      takenAt: null,
      sortOrder: 1,
      createdAt: '2026-12-07T11:45:31.000Z',
      updatedAt: '2026-12-07T11:45:31.000Z',
    },
  ];

  const result = serializeAlbum(album, photos);
  assert.equal(result.id, 3);
  assert.equal(result.photosCount, 2);
  assert.equal(result.coverPhotoId, 3);
  assert.equal(result.coverImagePath, '/api/albums/3/photos/3/image');
  assert.equal(result.memoryDate, '2026-05-06');

  const detail = serializeAlbumDetail(album, photos);
  assert.deepEqual(detail.photos.map((photo) => photo.id), [3, 4]);
});

test('serializer foto memakai tanggal dan album', () => {
  const result = serializePhoto({
    id: 1,
    albumId: 1,
    path: 'archive/1/a.jpg',
    caption: null,
    takenAt: '2026-05-06',
    sortOrder: 0,
    createdAt: '2026-12-07T11:27:56.000Z',
    updatedAt: '2026-12-07T11:27:56.000Z',
    album: { id: 1, title: 'First', memoryDate: null },
  });

  assert.equal(result.takenAt, '2026-05-06');
  assert.equal(result.imagePath, '/api/albums/1/photos/1/image');
  assert.equal(result.album.title, 'First');
});

test('toDateOnly menerima DATE dan ISO', () => {
  assert.equal(toDateOnly('2026-05-06'), '2026-05-06');
  assert.equal(toDateOnly('2026-05-06T12:00:00.000Z'), '2026-05-06');
  assert.equal(toDateOnly(null), null);
});

test('deteksi magic bytes gambar', () => {
  assert.equal(detectImage(Uint8Array.from([0xff, 0xd8, 0xff, 0x00])).ext, 'jpg');
  assert.equal(
    detectImage(
      Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    ).ext,
    'png',
  );
  assert.equal(
    detectImage(
      Uint8Array.from([
        0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
      ]),
    ).ext,
    'webp',
  );
  assert.equal(detectImage(Uint8Array.from([1, 2, 3])), null);
});

test('validasi album memakai pesan yang sama', () => {
  assert.deepEqual(validateAlbum({ title: '  Album  ' }), {
    title: 'Album',
    description: null,
    memoryDate: null,
    isFeatured: false,
  });

  assert.throws(() => validateAlbum({ title: '   ' }), /Beri album ini sebuah judul/);
  assert.throws(() => validateAlbum({ title: 'A', memoryDate: '06-05-2026' }), /Tanggal tidak valid/);
});

test('validasi id foto menolak duplikat dan kosong', () => {
  assert.deepEqual(validatePhotoIds(['1', 2]), [1, 2]);
  assert.throws(() => validatePhotoIds([]), /Pilih minimal satu foto/);
  assert.throws(() => validatePhotoIds([1, 1]), /tidak boleh duplikat/);
  assert.throws(() => validatePhotoIds(['x']), /ID foto tidak valid/);
});

test('slug dan content-disposition aman', () => {
  assert.equal(slugify('Sehari di Tepi Laut!'), 'sehari-di-tepi-laut');
  const header = contentDisposition('album-uji.zip');
  assert.match(header, /filename="album-uji.zip"/);
  assert.match(header, /filename\*=UTF-8''album-uji.zip/);
});
