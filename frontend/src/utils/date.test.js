import { describe, expect, it } from 'vitest';
import { formatDateLong, formatDateShort, padNumber, yearOf } from './date.js';

describe('format tanggal Indonesia', () => {
  it('memformat tanggal pendek tanpa pergeseran timezone', () => {
    expect(formatDateShort('2026-05-06')).toBe('06 Mei 2026');
    expect(formatDateShort('2026-12-07T00:00:00.000Z')).toBe('07 Des 2026');
  });

  it('memformat tanggal panjang', () => {
    expect(formatDateLong('2026-05-06')).toBe('06 Mei 2026');
    expect(formatDateLong('2026-08-17')).toBe('17 Agustus 2026');
  });

  it('menangani nilai kosong', () => {
    expect(formatDateShort(null)).toBeNull();
    expect(formatDateLong(undefined)).toBeNull();
  });

  it('mengambil tahun dan padding angka', () => {
    expect(yearOf('2024-01-01')).toBe('2024');
    expect(padNumber(5)).toBe('05');
    expect(padNumber(12)).toBe('12');
  });
});
