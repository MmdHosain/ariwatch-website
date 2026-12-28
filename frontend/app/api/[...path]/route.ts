import type { NextRequest } from 'next/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const backendBaseUrl = () =>
  (process.env.INTERNAL_API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000').replace(/\/+$/, '');

const forwardedHeaders = [
  'content-type',
  'authorization',
  'idempotency-key',
  'accept',
  'accept-language',
  'mcp-session-id',
  'mcp-protocol-version',
  'x-forwarded-for',
  'x-forwarded-proto',
  'x-real-ip',
  'user-agent',
  'cf-ipcountry',
  'x-country-code',
];

const skippedResponseHeaders = [
  'content-encoding',
  'content-length',
  'transfer-encoding',
  'connection',
  'keep-alive',
  'set-cookie',
];

// Same-origin API proxy. Browser code calls /api/* on the storefront host, so write
// requests do not depend on the public API CDN forwarding non-GET methods.
async function proxy(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params;
  const target = new URL(`${backendBaseUrl()}/api/${path.map(encodeURIComponent).join('/')}`);
  target.search = request.nextUrl.search;

  const headers = new Headers();
  for (const name of forwardedHeaders) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }

  const method = request.method.toUpperCase();
  const hasBody = method !== 'GET' && method !== 'HEAD';
  let response: Response;
  try {
    response = await fetch(target, {
      method,
      headers,
      body: hasBody ? request.body : undefined,
      duplex: hasBody ? 'half' : undefined,
      redirect: 'manual',
      cache: 'no-store',
      signal: AbortSignal.timeout(120_000),
    } as RequestInit & { duplex?: 'half' });
  } catch {
    return Response.json({ error: 'The store service is temporarily unavailable.' }, { status: 502 });
  }

  const responseHeaders = new Headers();
  response.headers.forEach((value, key) => {
    if (!skippedResponseHeaders.includes(key.toLowerCase())) responseHeaders.set(key, value);
  });
  responseHeaders.set('Cache-Control', 'no-store');

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: responseHeaders,
  });
}

export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
export const HEAD = proxy;
export const OPTIONS = proxy;
