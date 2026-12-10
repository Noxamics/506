export function toNumber(value) {
  if (value === null || value === undefined) return null;
  if (typeof value === 'bigint') return Number(value);
  return value;
}

export function toDateOnly(value) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString().slice(0, 10);
}

export function toIso(value) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function startOfDayUtc(dateOnly) {
  if (!dateOnly) return null;
  const date = new Date(`${dateOnly}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}
