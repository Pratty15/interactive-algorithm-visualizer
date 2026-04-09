import { a as app } from '../../chunks/app_bhUsc_cX.mjs';
export { renderers } from '../../renderers.mjs';

const prerender = false;
async function GET() {
  return new Response("Method Not Allowed", { status: 405 });
}
async function POST({ request }) {
  const url = new URL(request.url);
  url.pathname = "/api/compute";
  const proxyRequest = new Request(url, request);
  return app.fetch(proxyRequest);
}

const _page = /*#__PURE__*/Object.freeze(/*#__PURE__*/Object.defineProperty({
  __proto__: null,
  GET,
  POST,
  prerender
}, Symbol.toStringTag, { value: 'Module' }));

const page = () => _page;

export { page };
