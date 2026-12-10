import { describe, expect, it } from 'vitest';
import {
  ALLOWED_IMAGE_TYPES,
  MAX_FILE_SIZE,
  MAX_FILES,
  validateFiles,
} from './validation.js';

function file(name, type, size = 1000) {
  return { name, type, size, lastModified: 1 };
}

describe('validasi file upload', () => {
  it('menerima JPG, PNG, dan WEBP', () => {
    expect(ALLOWED_IMAGE_TYPES).toEqual(['image/jpeg', 'image/png', 'image/webp']);

    const result = validateFiles([
      file('a.jpg', 'image/jpeg'),
      file('b.png', 'image/png'),
      file('c.webp', 'image/webp'),
    ]);

    expect(result.files).toHaveLength(3);
    expect(result.problems).toEqual([]);
  });

  it('menolak format selain gambar yang didukung', () => {
    const result = validateFiles([file('catatan.txt', 'text/plain')]);

    expect(result.files).toHaveLength(0);
    expect(result.problems).toEqual(['catatan.txt bukan JPG/PNG/WEBP']);
  });

  it('menolak file lebih dari 10 MB', () => {
    const result = validateFiles([
      file('besar.jpg', 'image/jpeg', MAX_FILE_SIZE + 1),
    ]);

    expect(result.files).toHaveLength(0);
    expect(result.problems).toEqual(['besar.jpg lebih dari 10 MB']);
  });

  it('mengabaikan file duplikat', () => {
    const existing = file('sama.jpg', 'image/jpeg');
    const result = validateFiles([{ ...existing }], [existing]);

    expect(result.files).toHaveLength(0);
    expect(result.problems).toEqual([]);
  });

  it('membatasi jumlah foto per unggahan', () => {
    const files = Array.from({ length: MAX_FILES }, (_, index) =>
      file(`foto-${index}.jpg`, 'image/jpeg'),
    );

    const result = validateFiles([...files, file('lebih.jpg', 'image/jpeg')]);

    expect(result.files).toHaveLength(MAX_FILES);
    expect(result.problems).toEqual([`Maksimal ${MAX_FILES} foto sekali unggah`]);
  });

  it('menghilangkan pesan masalah yang sama', () => {
    const result = validateFiles([
      file('notes.txt', 'text/plain'),
      file('notes-2.txt', 'text/plain'),
    ]);

    expect(result.problems).toHaveLength(2);
    expect(new Set(result.problems).size).toBe(2);
  });
});
