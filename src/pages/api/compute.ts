import { app } from '../../server/hono/app';

export const prerender = false;

export async function GET() {
  return new Response('Method Not Allowed', { status: 405 });
}

export async function POST({ request }: { request: Request }) {
  const url = new URL(request.url);
  url.pathname = '/api/compute';
  const proxyRequest = new Request(url, request);
  return app.fetch(proxyRequest);
}

