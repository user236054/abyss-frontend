const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'https://requiring-buzz-lie-confidentiality.trycloudflare.com/api').replace(/\/+$/, '');

export function apiAssetUrl(path) {
  const apiUrl = new URL(API_BASE_URL, window.location.origin);
  const apiPrefix = apiUrl.pathname.replace(/\/api\/?$/, '');
  const assetPath = String(path).replace(/^\/+/, '');
  return new URL(`${apiPrefix}/${assetPath}`, apiUrl.origin).toString();
}

export class ApiError extends Error {
  constructor(message, status, errors = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }
}

export async function apiRequest(path, { method = 'GET', body, token, signal } = {}) {
  const headers = new Headers({ Accept: 'application/json' });

  if (body && !(body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
    signal,
  });
  const responseText = await response.text();
  let payload = null;

  if (responseText) {
    try {
      payload = JSON.parse(responseText);
    } catch {
      payload = { message: responseText };
    }
  }

  if (!response.ok) {
    throw new ApiError(
      payload?.message || `La requête a échoué (${response.status}).`,
      response.status,
      payload?.errors || {},
    );
  }

  return payload;
}
