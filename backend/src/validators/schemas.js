import { z } from 'zod';

const idPattern = /^\d+$/;

export const idSchema = z
  .union([z.string().regex(idPattern, 'ID tidak valid.'), z.number().int().positive()])
  .transform((value) => BigInt(value));

export const idArraySchema = z
  .array(
    z
      .union([z.string().regex(idPattern, 'ID foto tidak valid.'), z.number().int().positive()])
      .transform((value) => BigInt(value)),
  )
  .min(1, 'Pilih minimal satu foto.')
  .max(500, 'Terlalu banyak foto dalam satu permintaan.')
  .refine(
    (ids) => new Set(ids.map((id) => id.toString())).size === ids.length,
    { message: 'ID foto tidak boleh duplikat.' },
  );

export const paramsAlbumSchema = z.object({
  albumId: idSchema,
});

export const paramsPhotoSchema = z.object({
  albumId: idSchema,
  photoId: idSchema,
});

export const loginSchema = z.object({
  email: z
    .string({ required_error: 'Email wajib diisi.' })
    .trim()
    .min(1, 'Email wajib diisi.')
    .email('Format email tidak valid.'),
  password: z
    .string({ required_error: 'Kata sandi wajib diisi.' })
    .min(1, 'Kata sandi wajib diisi.'),
  remember: z
    .union([z.boolean(), z.enum(['true', 'false', '1', '0']), z.number()])
    .optional()
    .transform((value) => value === true || value === 1 || value === 'true' || value === '1'),
});

const optionalDate = z
  .union([z.string(), z.null()])
  .optional()
  .transform((value) => {
    if (value === undefined || value === null || value === '') return null;
    return value;
  })
  .refine((value) => value === null || /^\d{4}-\d{2}-\d{2}$/.test(value), {
    message: 'Tanggal tidak valid.',
  });

export const albumBodySchema = z.object({
  title: z
    .string({ required_error: 'Beri album ini sebuah judul.' })
    .trim()
    .min(1, 'Beri album ini sebuah judul.')
    .max(120, 'Judul album terlalu panjang. Maksimal 120 karakter.'),
  description: z
    .union([z.string(), z.null()])
    .optional()
    .transform((value) => {
      const trimmed = typeof value === 'string' ? value.trim() : '';
      return trimmed === '' ? null : trimmed;
    })
    .refine((value) => value === null || value.length <= 2000, {
      message: 'Cerita album terlalu panjang. Maksimal 2.000 karakter.',
    }),
  memoryDate: optionalDate,
  isFeatured: z
    .union([z.boolean(), z.enum(['true', 'false', '1', '0']), z.number()])
    .optional()
    .transform((value) => value === true || value === 1 || value === 'true' || value === '1'),
});

export const photoUploadSchema = z.object({
  captions: z
    .array(z.string().max(500, 'Keterangan foto terlalu panjang. Maksimal 500 karakter.'))
    .optional()
    .default([]),
  takenAt: z
    .array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Tanggal foto tidak valid.'))
    .optional()
    .default([]),
});

export const downloadSchema = z.object({
  photoIds: idArraySchema,
});

export const bulkDeleteSchema = z.object({
  photoIds: idArraySchema,
});
