import { app } from '../../../server/hono/app';

export const prerender = false;

export async function POST({ request }: { request: Request }) {
  return app.fetch(request);
}

