import { app } from '../../../server/hono/app';

export const prerender = false;

export async function POST({ request }: { request: Request }) {
  const url = new URL(request.url);
  url.pathname = '/api/visualize/insertion-sort';
  const proxyRequest = new Request(url, request);
  return app.fetch(proxyRequest);
}

