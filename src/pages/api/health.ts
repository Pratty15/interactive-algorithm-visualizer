import { app } from '../../server/hono/app';

export const prerender = false;

export async function GET({ request }: { request: Request }) {
  const url = new URL(request.url);
  url.pathname = '/api/health';
  const proxyRequest = new Request(url, request);
  return app.fetch(proxyRequest);
}

