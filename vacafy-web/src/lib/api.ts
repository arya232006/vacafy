// src/lib/api.ts
export function getApiBase(): string {
  const win = globalThis as any;
  try {
    if (typeof window !== 'undefined') {
      // Allow explicit override via env-injected public vars if present
      const fromEnv = (win.process?.env?.NEXT_PUBLIC_API_BASE || (import.meta as any)?.env?.VITE_API_BASE) as string | undefined;
      if (fromEnv) return fromEnv;
      return (
        win.__VACAFY_API_BASE__ ||
        localStorage.getItem('VACAFY_API_BASE') ||
        window.location.origin
      );
    }
  } catch {}
  // Fallback for non-browser contexts
  return 'http://127.0.0.1:8000';
}

export function getToken(): string | null {
  return localStorage.getItem('vacafy_token');
}

export function setToken(token: string) {
  localStorage.setItem('vacafy_token', token);
}

export function clearToken() {
  localStorage.removeItem('vacafy_token');
}

export async function apiFetch(path: string, init: RequestInit = {}) {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init.headers as any),
  };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  // Robust dev detection: Vite's flag or dev-like port
  // In Vite, import.meta.env.DEV is true only in the dev server; use proxy only then.
  const isDev = typeof import.meta !== 'undefined' && (import.meta as any).env?.DEV === true;
  // In dev, always go through the Vite proxy (/api). In prod, prefer relative /api to hit Vercel route, unless API base was explicitly set.
  const base = getApiBase();
  const useRelativeApi = !isDev && (base === window.location.origin);
  const url = isDev || useRelativeApi ? `/api${path}` : `${base}${path}`;
  const fallbackUrl = !isDev ? undefined : `${getApiBase()}${path}`;
  try {
    let res: Response;
    try {
      res = await fetch(url, { ...init, headers });
    } catch (err) {
      // If the dev proxy is unavailable, fall back to direct base URL
      if (fallbackUrl) {
        res = await fetch(fallbackUrl, { ...init, headers });
      } else {
        throw err;
      }
    }
    if (!res.ok) {
      let detail: any = undefined;
      try {
        const ct = res.headers.get('content-type') || '';
        if (ct.includes('application/json')) {
          const body = await res.json();
          detail = body?.detail || JSON.stringify(body);
        } else {
          detail = (await res.text()).slice(0, 300);
        }
      } catch {}
      const prefix = `${res.status} ${res.statusText}`;
      const msg = detail ? `${prefix}: ${detail}` : `${prefix}: Request failed`;
      throw new Error(msg);
    }
    return res.json();
  } catch (e: any) {
    // Network or parsing error
    const msg = e?.message ? `Network error: ${e.message}` : 'Network error while contacting API';
    throw new Error(msg);
  }
}
