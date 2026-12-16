export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

// Held strictly in JS memory — never stored in localStorage or sessionStorage
let inMemoryToken: string | null = null;
let onBlockedHandler: ((message: string) => void) | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryToken;
}

export function setOnBlockedHandler(handler: ((message: string) => void) | null): void {
  onBlockedHandler = handler;
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  formData?: FormData;
  signal?: AbortSignal;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, formData, signal } = options;
  const headers: Record<string, string> = {
    'X-Requested-With': 'XMLHttpRequest',
  };

  if (inMemoryToken) {
    headers.Authorization = `Bearer ${inMemoryToken}`;
  }

  let fetchBody: BodyInit | undefined;
  if (formData) {
    fetchBody = formData;
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    fetchBody = JSON.stringify(body);
  }

  let response: Response;
  try {
    response = await fetch(path, {
      method,
      headers,
      body: fetchBody,
      credentials: 'include',
      signal,
    });
  } catch (err) {
    if ((err as Error)?.name === 'AbortError') {
      throw err;
    }
    throw new ApiError('Unable to reach the server. Please check your connection.', 0);
  }

  let data: unknown = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const payload = (data && typeof data === 'object' ? data : {}) as {
      message?: string;
      code?: string;
    };
    const message = payload.message || `Request failed (${response.status}).`;
    if (response.status === 403 && payload.code === 'USER_BLOCKED' && onBlockedHandler) {
      inMemoryToken = null;
      onBlockedHandler(message);
    }
    throw new ApiError(message, response.status, payload.code);
  }

  return data as T;
}

export async function uploadImageFile(file: File): Promise<{ url: string; provider: string }> {
  const allowed = ['image/png', 'image/jpeg', 'image/webp'];
  if (!allowed.includes(file.type)) {
    throw new ApiError('Please select a PNG, JPEG, or WebP image file.', 400);
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new ApiError('Image file must be 5 MB or smaller.', 400);
  }
  const formData = new FormData();
  formData.append('image', file);
  return apiRequest<{ url: string; provider: string }>('/api/uploads/image', {
    method: 'POST',
    formData,
  });
}
