import { a as app } from '../../chunks/app_DK4kX8KF.mjs';
export { renderers } from '../../renderers.mjs';

const prerender = false;
async function GET({ request }) {
  const url = new URL(request.url);
  url.pathname = "/api/health";
  const proxyRequest = new Request(url, request);
  return app.fetch(proxyRequest);
}

const _page = /*#__PURE__*/Object.freeze(/*#__PURE__*/Object.defineProperty({
  __proto__: null,
  GET,
  prerender
}, Symbol.toStringTag, { value: 'Module' }));

const page = () => _page;

export { page };
