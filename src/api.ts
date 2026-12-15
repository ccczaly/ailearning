type Csrf = { headerName: string; token: string };
let csrf: Csrf | undefined;
let session = new AbortController();
let verification: Promise<void> | undefined;

// Focus and visibilitychange can fire together. Hold requests until the current account is known.
export function verifySession(restore: () => Promise<void>) {
  return verification ??= restore().finally(() => { verification = undefined; });
}
export function resetSession() {
  session.abort();
  session = new AbortController();
  clearCsrf();
}
export class ApiError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string) { super(code); this.status = status; this.code = code; }
}
export function clearCsrf() { csrf = undefined; }
export async function refreshCsrf() {
  const { signal } = session;
  if (verification) await verification;
  signal.throwIfAborted();
  const response = await fetch('/api/auth/csrf', { credentials: 'same-origin', cache: 'no-store', signal });
  if (!response.ok) throw new ApiError(response.status, 'CSRF_UNAVAILABLE');
  const token = await response.json() as Csrf;
  signal.throwIfAborted();
  csrf = token;
  return csrf;
}
export async function api<T>(path: string, options: RequestInit = {}, notifyExpiry = true): Promise<T> {
  const signal = options.signal ? AbortSignal.any([session.signal, options.signal]) : session.signal;
  const headers = new Headers(options.headers);
  if (options.method && !['GET', 'HEAD', 'OPTIONS'].includes(options.method.toUpperCase())) {
    const token = csrf ?? await refreshCsrf();
    headers.set(token.headerName, token.token);
  }
  if (path !== '/me' && verification) await verification;
  signal.throwIfAborted();
  const response = await fetch(`/api${path}`, { ...options, headers, credentials: 'same-origin', cache: 'no-store', signal });
  signal.throwIfAborted();
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    signal.throwIfAborted();
    if (data.code === 'CSRF_INVALID') clearCsrf();
    if (response.status === 401 && notifyExpiry) window.dispatchEvent(new Event('auth-expired'));
    throw new ApiError(response.status, data.code ?? 'REQUEST_FAILED');
  }
  const value = response.status === 204 ? undefined as T : await response.json() as T;
  signal.throwIfAborted();
  return value;
}
