export function slugify(value, maxLength = 60) {
  const slug = String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return slug.slice(0, maxLength).replace(/-+$/g, '');
}

export function uniqueFilename(base, extension, usedNames) {
  let name = `${base}.${extension}`;
  let counter = 2;

  while (usedNames.has(name)) {
    name = `${base}-${counter}.${extension}`;
    counter += 1;
  }

  usedNames.add(name);
  return name;
}
