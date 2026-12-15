import { NextRequest } from 'next/server';
import { sanitizeBackendSetCookies } from '@/lib/auth/cookies';

/**
 * Remote-API dev mode proxy.
 *
 * When API_PROXY_TARGET is set (dev:remote script + .env.remote), the browser
 * client uses a same-origin base URL ('' + '/api') and this route forwards
 * /api/* to the deployed API. That keeps cookie auth working from localhost:
 * no cross-origin CORS, no SameSite=Lax blocking, and the backend's
 * Domain=.dev.semble.so cookies are rewritten onto localhost via
 * sanitizeBackendSetCookies. Static routes (/api/auth/me, /api/auth/logout)
 * take precedence over this catch-all.
 *
 * The Origin header is deliberately NOT forwarded: the deployed API's CORS
 * allowlist rejects localhost origins, and same-origin browser requests
 * don't need CORS headers on the response anyway.
 */

const FORWARD_REQUEST_HEADERS = [
  'content-type',
  'accept',
  'cookie',
  'authorization',
  'x-api-key',
  'x-semble-client',
];

const FORWARD_RESPONSE_HEADERS = ['content-type', 'cache-control'];

async function proxy(
  request: NextRequest,
  ctx: { params: Promise<{ path?: string[] }> },
): Promise<Response> {
  const target = process.env.API_PROXY_TARGET?.replace(/\/$/, '');
  if (!target) {
    return Response.json(
      { message: 'API proxy not configured' },
      { status: 404 },
    );
  }

  const { path = [] } = await ctx.params;
  const url = `${target}/api/${path.map(encodeURIComponent).join('/')}${request.nextUrl.search}`;

  const headers = new Headers();
  for (const name of FORWARD_REQUEST_HEADERS) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }

  const hasBody = request.method !== 'GET' && request.method !== 'HEAD';
  const upstream = await fetch(url, {
    method: request.method,
    headers,
    body: hasBody ? await request.arrayBuffer() : undefined,
  });

  const responseHeaders = new Headers();
  for (const name of FORWARD_RESPONSE_HEADERS) {
    const value = upstream.headers.get(name);
    if (value) responseHeaders.set(name, value);
  }
  for (const cookie of upstream.headers.getSetCookie()) {
    responseHeaders.append('Set-Cookie', cookie);
  }

  // Pass the body through unread so streamed responses (canvas snapshots)
  // aren't buffered.
  return sanitizeBackendSetCookies(
    new Response(upstream.body, {
      status: upstream.status,
      headers: responseHeaders,
    }),
  );
}

export { proxy as GET, proxy as POST, proxy as PUT, proxy as DELETE };
