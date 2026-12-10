export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_FILE_SIZE = 10 * 1024 * 1024;
export const MAX_FILES = 30;

export function validateFiles(fileList, existingFiles = []) {
  const files = [];
  const problems = [];

  Array.from(fileList).forEach((file) => {
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      problems.push(`${file.name} bukan JPG/PNG/WEBP`);
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      problems.push(`${file.name} lebih dari 10 MB`);
      return;
    }

    const duplicate = existingFiles.some(
      (existing) =>
        existing.name === file.name &&
        existing.size === file.size &&
        existing.lastModified === file.lastModified,
    );

    if (duplicate) return;

    if (existingFiles.length + files.length >= MAX_FILES) {
      problems.push(`Maksimal ${MAX_FILES} foto sekali unggah`);
      return;
    }

    files.push(file);
  });

  return { files, problems: [...new Set(problems)] };
}

export function validationMessage(form) {
  const field = form.querySelector(':invalid');
  if (!field) return 'Periksa kembali isian kamu.';

  if (field.dataset.error) return field.dataset.error;
  if (field.validity.valueMissing) return 'Kolom ini wajib diisi.';
  if (field.validity.tooLong) return 'Teks yang dimasukkan terlalu panjang.';
  if (field.validity.typeMismatch) return 'Format isian tidak valid.';

  return field.validationMessage || 'Periksa kembali isian kamu.';
}
