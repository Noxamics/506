// Helper HTTP kecil untuk Cloudflare Worker 506.

export class HttpError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.errors = errors;
  }
}

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
};

export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...JSON_HEADERS, ...headers },
  });
}

export function errorJson(error) {
  const status = error instanceof HttpError ? error.status : 500;
  const body = {
    message:
      error instanceof HttpError
        ? error.message
        : 'Terjadi kesalahan pada server.',
    ...(error instanceof HttpError && error.errors ? { errors: error.errors } : {}),
  };

  if (!(error instanceof HttpError)) {
    console.error('[506-worker] Unhandled error:', error);
  }

  return json(body, status);
}

export async function readJson(request) {
  try {
    return await request.json();
  } catch {
    throw new HttpError(400, 'Body JSON tidak valid.');
  }
}

export function requireMethod(request, ...methods) {
  if (!methods.includes(request.method)) {
    throw new HttpError(404, `Endpoint tidak ditemukan: ${request.method} ${new URL(request.url).pathname}`);
  }
}

export function text(value, status = 200, headers = {}) {
  return new Response(value, {
    status,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
      ...headers,
    },
  });
}
