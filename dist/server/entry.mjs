import { renderers } from './renderers.mjs';
import { c as createExports, s as serverEntrypointModule } from './chunks/_@astrojs-ssr-adapter_DJgUdoig.mjs';
import { manifest } from './manifest_BYDUkz61.mjs';

const serverIslandMap = new Map();;

const _page0 = () => import('./pages/_image.astro.mjs');
const _page1 = () => import('./pages/api/compute.astro.mjs');
const _page2 = () => import('./pages/api/health.astro.mjs');
const _page3 = () => import('./pages/api/visualize/bfs.astro.mjs');
const _page4 = () => import('./pages/api/visualize/bfs-path.astro.mjs');
const _page5 = () => import('./pages/api/visualize/binary-search.astro.mjs');
const _page6 = () => import('./pages/api/visualize/bst-insert.astro.mjs');
const _page7 = () => import('./pages/api/visualize/bubble-sort.astro.mjs');
const _page8 = () => import('./pages/api/visualize/dfs.astro.mjs');
const _page9 = () => import('./pages/api/visualize/dijkstra-shortest-path.astro.mjs');
const _page10 = () => import('./pages/api/visualize/graph-bfs.astro.mjs');
const _page11 = () => import('./pages/api/visualize/graph-dfs.astro.mjs');
const _page12 = () => import('./pages/api/visualize/heap-sort.astro.mjs');
const _page13 = () => import('./pages/api/visualize/insertion-sort.astro.mjs');
const _page14 = () => import('./pages/api/visualize/linked-list.astro.mjs');
const _page15 = () => import('./pages/api/visualize/merge-sort.astro.mjs');
const _page16 = () => import('./pages/api/visualize/queue.astro.mjs');
const _page17 = () => import('./pages/api/visualize/quick-sort.astro.mjs');
const _page18 = () => import('./pages/api/visualize/selection-sort.astro.mjs');
const _page19 = () => import('./pages/api/visualize/stack.astro.mjs');
const _page20 = () => import('./pages/index.astro.mjs');
const pageMap = new Map([
    ["node_modules/astro/dist/assets/endpoint/node.js", _page0],
    ["src/pages/api/compute.ts", _page1],
    ["src/pages/api/health.ts", _page2],
    ["src/pages/api/visualize/bfs.ts", _page3],
    ["src/pages/api/visualize/bfs-path.ts", _page4],
    ["src/pages/api/visualize/binary-search.ts", _page5],
    ["src/pages/api/visualize/bst-insert.ts", _page6],
    ["src/pages/api/visualize/bubble-sort.ts", _page7],
    ["src/pages/api/visualize/dfs.ts", _page8],
    ["src/pages/api/visualize/dijkstra-shortest-path.ts", _page9],
    ["src/pages/api/visualize/graph-bfs.ts", _page10],
    ["src/pages/api/visualize/graph-dfs.ts", _page11],
    ["src/pages/api/visualize/heap-sort.ts", _page12],
    ["src/pages/api/visualize/insertion-sort.ts", _page13],
    ["src/pages/api/visualize/linked-list.ts", _page14],
    ["src/pages/api/visualize/merge-sort.ts", _page15],
    ["src/pages/api/visualize/queue.ts", _page16],
    ["src/pages/api/visualize/quick-sort.ts", _page17],
    ["src/pages/api/visualize/selection-sort.ts", _page18],
    ["src/pages/api/visualize/stack.ts", _page19],
    ["src/pages/index.astro", _page20]
]);

const _manifest = Object.assign(manifest, {
    pageMap,
    serverIslandMap,
    renderers,
    actions: () => import('./noop-entrypoint.mjs'),
    middleware: () => import('./_noop-middleware.mjs')
});
const _args = {
    "mode": "standalone",
    "client": "file:///D:/Projects/algorithm-visualizer/dist/client/",
    "server": "file:///D:/Projects/algorithm-visualizer/dist/server/",
    "host": false,
    "port": 4321,
    "assets": "_astro",
    "experimentalStaticHeaders": false
};
const _exports = createExports(_manifest, _args);
const handler = _exports['handler'];
const startServer = _exports['startServer'];
const options = _exports['options'];
const _start = 'start';
if (Object.prototype.hasOwnProperty.call(serverEntrypointModule, _start)) {
	serverEntrypointModule[_start](_manifest, _args);
}

export { handler, options, pageMap, startServer };
