// export const BASE_URL = 'https://pivion.contenifyai.com';


export const BASE_URL = 'https://pivionapi.projectupdate.in';

function friendlyHttpError(status: number): string {
  if (status >= 500) {
    return 'Server is temporarily unavailable. Please try again later.';
  }
  if (status === 404) {
    return 'The requested resource was not found.';
  }
  if (status === 403) {
    return 'You do not have permission to access this.';
  }
  return `Something went wrong. Please try again. (${status})`;
}

// Registered by AppNavigator after store hydration. Called whenever any request
// gets a 401 — auto-logs the user out so stale/expired tokens never silently hang.
let _unauthorizedHandler: (() => void) | null = null;

export function registerUnauthorizedHandler(handler: () => void) {
  _unauthorizedHandler = handler;
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: Record<string, unknown> | unknown[];
  token?: string | null;
};

const sleep = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

// Retry delays for server cold-start recovery (2s, 4s, 6s)
const RETRY_DELAYS_MS = [2000, 4000, 6000];

async function doApiRequest<T>(
  path: string,
  options: RequestOptions,
  attempt: number,
): Promise<T> {
  const {method = 'GET', body, token} = options;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let res: Response;
  try {
    res = await fetch(`${BASE_URL}/v1${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    // Network-level failure (connection refused, timeout, etc.)
    if (attempt < RETRY_DELAYS_MS.length) {
      await sleep(RETRY_DELAYS_MS[attempt]);
      return doApiRequest<T>(path, options, attempt + 1);
    }
    throw new Error('Unable to connect. Please check your internet connection.');
  }

  const text = await res.text();
  let data: Record<string, unknown> = {};
  try {
    data = JSON.parse(text);
  } catch {
    // Server returned non-JSON (plain text, HTML, gateway error, etc.)
    if (res.status === 401) {
      _unauthorizedHandler?.();
      throw new Error('Session expired. Please log in again.');
    }
    // Auto-retry on 5xx — server may be cold-starting
    if (res.status >= 500 && attempt < RETRY_DELAYS_MS.length) {
      await sleep(RETRY_DELAYS_MS[attempt]);
      return doApiRequest<T>(path, options, attempt + 1);
    }
    throw new Error(friendlyHttpError(res.status));
  }

  if (res.status === 401) {
    _unauthorizedHandler?.();
    throw new Error((data?.error as any)?.message ?? 'Session expired. Please log in again.');
  }

  if (!res.ok) {
    // Auto-retry on 5xx — server may be cold-starting
    if (res.status >= 500 && attempt < RETRY_DELAYS_MS.length) {
      await sleep(RETRY_DELAYS_MS[attempt]);
      return doApiRequest<T>(path, options, attempt + 1);
    }
    throw new Error((data?.error as any)?.message ?? `Request failed (${res.status})`);
  }

  return data as T;
}

export async function apiRequest<T = unknown>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  return doApiRequest<T>(path, options, 0);
}

export async function apiUpload<T = unknown>(
  path: string,
  formData: FormData,
  token: string | null,
): Promise<T> {
  const headers: Record<string, string> = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${BASE_URL}/v1${path}`, {
    method: 'POST',
    headers,
    body: formData,
  });

  const text = await res.text();
  let data: Record<string, unknown> = {};
  try {
    data = JSON.parse(text);
  } catch {
    if (res.status === 401) {
      _unauthorizedHandler?.();
      throw new Error('Session expired. Please log in again.');
    }
    throw new Error(friendlyHttpError(res.status));
  }

  if (res.status === 401) {
    _unauthorizedHandler?.();
    throw new Error((data?.error as any)?.message ?? 'Session expired. Please log in again.');
  }

  if (!res.ok) {
    throw new Error((data?.error as any)?.message ?? `Upload failed (${res.status})`);
  }

  return data as T;
}
