export const config = { runtime: 'edge' };

export default async function handler(req: Request): Promise<Response> {
  const backend = process.env.BACKEND_URL;
  if (!backend) {
    return new Response('Missing BACKEND_URL environment variable', { status: 500 });
  }

  const inUrl = new URL(req.url);
  // When routed via vercel.json, the original path is provided via ?path=$1
  // Fallback to stripping the /api prefix from pathname if not provided.
  const capturedPath = inUrl.searchParams.get('path');
  const originalPath = capturedPath ? (capturedPath.startsWith('/') ? capturedPath : '/' + capturedPath)
                                    : inUrl.pathname.replace(/^\/api/, '') || '/';
  const qs = inUrl.searchParams;
  qs.delete('path');
  const queryString = qs.toString();
  const target = backend.replace(/\/$/, '') + originalPath + (queryString ? `?${queryString}` : '');

  // Clone headers and drop hop-by-hop headers
  const headers = new Headers(req.headers);
  headers.delete('host');
  headers.delete('connection');
  headers.delete('keep-alive');
  headers.delete('transfer-encoding');
  headers.delete('upgrade');

  const method = req.method;
  const hasBody = !(method === 'GET' || method === 'HEAD');
  const body = hasBody ? await req.arrayBuffer() : undefined;
  const init: RequestInit = { method, headers, body, redirect: 'manual' };

  try {
    const res = await fetch(target, init);
    // Stream response back as-is
    const outHeaders = new Headers(res.headers);
    const resBody = await res.arrayBuffer();
    return new Response(resBody, {
      status: res.status,
      statusText: res.statusText,
      headers: outHeaders,
    });
  } catch (e: any) {
    return new Response(`Upstream error: ${e?.message || e}`, { status: 502 });
  }
}
