import { a as app } from '../../../chunks/app_bhUsc_cX.mjs';
export { renderers } from '../../../renderers.mjs';

const prerender = false;
async function POST({ request }) {
  return app.fetch(request);
}

const _page = /*#__PURE__*/Object.freeze(/*#__PURE__*/Object.defineProperty({
  __proto__: null,
  POST,
  prerender
}, Symbol.toStringTag, { value: 'Module' }));

const page = () => _page;

export { page };
