// Fetch wrapper around the NestJS backend — the app's version of frontend/lib/api.ts.
// Differences from the website: the login token is attached automatically from the
// auth store (kept in the phone's encrypted keychain). When it has run out (401), the
// refresh token buys a new one and the request is retried once; only if that fails is
// the user signed out — like the website does when an account is suspended.

import { API_URL } from '../config';

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export type ApiOptions = {
  method?: Method;
  body?: unknown;
  /** Skip the Authorization header even when signed in (public endpoints). */
  anonymous?: boolean;
  signal?: AbortSignal;
  /** Don't try the refresh token on a 401 (the refresh call itself). */
  noRefresh?: boolean;
};

/** Carries the backend's real error message (e.g. "Email already registered"). */
export class ApiError extends Error {
  status: number;
  /** Machine-readable reason, when the backend sends one (e.g. 'EMAIL_NOT_VERIFIED'). */
  code?: string;
  constructor(status: number, message: string, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

// The auth store registers these, so this file doesn't import the store (no cycle).
let getToken: () => string | null = () => null;
let onUnauthorized: () => void = () => {};
let refreshSession: () => Promise<boolean> = async () => false;

export function configureApiAuth(opts: {
  getToken: () => string | null;
  onUnauthorized: () => void;
  /** Gets a new access token with the refresh token; true if it worked. */
  refreshSession: () => Promise<boolean>;
}) {
  getToken = opts.getToken;
  onUnauthorized = opts.onUnauthorized;
  refreshSession = opts.refreshSession;
}

const TIMEOUT_MS = 30_000; // Render's free server can take a while to wake up.

export async function apiFetch<T = unknown>(path: string, opts: ApiOptions = {}): Promise<T> {
  try {
    return await request<T>(path, opts);
  } catch (err) {
    const signedIn = !opts.anonymous && !!getToken();
    if (!(err instanceof ApiError) || err.status !== 401 || !signedIn || opts.noRefresh) throw err;
    if (await refreshSession()) return request<T>(path, { ...opts, noRefresh: true });
    onUnauthorized();
    throw err;
  }
}

async function request<T>(path: string, opts: ApiOptions): Promise<T> {
  const token = opts.anonymous ? null : getToken();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  opts.signal?.addEventListener('abort', () => controller.abort());

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method: opts.method ?? 'GET',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      signal: controller.signal,
    });
  } catch {
    throw new ApiError(0, 'Could not reach the server. Check your internet connection.');
  } finally {
    clearTimeout(timer);
  }

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    let message = text;
    let code: string | undefined;
    try {
      const parsed = JSON.parse(text);
      message = Array.isArray(parsed?.message) ? parsed.message.join(', ') : (parsed?.message ?? text);
      code = typeof parsed?.code === 'string' ? parsed.code : undefined;
    } catch {
      // body wasn't JSON — keep the raw text
    }
    // A suspended / removed account (403 on /users/me) ends the session. A 401 is handled in
    // apiFetch: refresh first, sign out only if that fails too.
    if (token && res.status === 403 && path === '/users/me') onUnauthorized();
    if (token && res.status === 401 && opts.noRefresh) onUnauthorized();
    throw new ApiError(res.status, message || `Request failed (${res.status})`, code);
  }

  // DELETEs that return nothing send an empty body.
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

/** Builds "?a=1&b=2" from an object, skipping empty values. */
export function toQuery(params: Record<string, string | number | boolean | undefined | null>): string {
  const qs = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
    .join('&');
  return qs ? `?${qs}` : '';
}
