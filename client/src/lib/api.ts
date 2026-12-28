const API_BASE = '/api';

// Authentication uses HttpOnly cookies strictly (never localStorage JWT tokens).
export function clearLegacyStoredToken() {
  try {
    localStorage.removeItem('qlh_auth_token');
  } catch {
    // Ignore storage errors
  }
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function api<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  const isFormData = options.body instanceof FormData;
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };
  if (!isFormData && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(data.error || `Request failed (${res.status})`, res.status);
  }
  return data as T;
}

export async function fetchAuthorizedFileBlobUrl(fileId: number): Promise<string> {
  const res = await fetch(`${API_BASE}/submissions/files/${fileId}`, {
    credentials: 'include',
  });
  if (!res.ok) {
    throw new ApiError('Failed to load file preview.', res.status);
  }
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}
