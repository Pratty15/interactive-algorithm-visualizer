import 'piccolore';
import { o as decodeKey } from './chunks/astro/server_D8lp7jSv.mjs';
import 'clsx';
import { N as NOOP_MIDDLEWARE_FN } from './chunks/astro-designed-error-pages_Cj9HbhRN.mjs';
import 'es-module-lexer';

function sanitizeParams(params) {
  return Object.fromEntries(
    Object.entries(params).map(([key, value]) => {
      if (typeof value === "string") {
        return [key, value.normalize().replace(/#/g, "%23").replace(/\?/g, "%3F")];
      }
      return [key, value];
    })
  );
}
function getParameter(part, params) {
  if (part.spread) {
    return params[part.content.slice(3)] || "";
  }
  if (part.dynamic) {
    if (!params[part.content]) {
      throw new TypeError(`Missing parameter: ${part.content}`);
    }
    return params[part.content];
  }
  return part.content.normalize().replace(/\?/g, "%3F").replace(/#/g, "%23").replace(/%5B/g, "[").replace(/%5D/g, "]");
}
function getSegment(segment, params) {
  const segmentPath = segment.map((part) => getParameter(part, params)).join("");
  return segmentPath ? "/" + segmentPath : "";
}
function getRouteGenerator(segments, addTrailingSlash) {
  return (params) => {
    const sanitizedParams = sanitizeParams(params);
    let trailing = "";
    if (addTrailingSlash === "always" && segments.length) {
      trailing = "/";
    }
    const path = segments.map((segment) => getSegment(segment, sanitizedParams)).join("") + trailing;
    return path || "/";
  };
}

function deserializeRouteData(rawRouteData) {
  return {
    route: rawRouteData.route,
    type: rawRouteData.type,
    pattern: new RegExp(rawRouteData.pattern),
    params: rawRouteData.params,
    component: rawRouteData.component,
    generate: getRouteGenerator(rawRouteData.segments, rawRouteData._meta.trailingSlash),
    pathname: rawRouteData.pathname || void 0,
    segments: rawRouteData.segments,
    prerender: rawRouteData.prerender,
    redirect: rawRouteData.redirect,
    redirectRoute: rawRouteData.redirectRoute ? deserializeRouteData(rawRouteData.redirectRoute) : void 0,
    fallbackRoutes: rawRouteData.fallbackRoutes.map((fallback) => {
      return deserializeRouteData(fallback);
    }),
    isIndex: rawRouteData.isIndex,
    origin: rawRouteData.origin
  };
}

function deserializeManifest(serializedManifest) {
  const routes = [];
  for (const serializedRoute of serializedManifest.routes) {
    routes.push({
      ...serializedRoute,
      routeData: deserializeRouteData(serializedRoute.routeData)
    });
    const route = serializedRoute;
    route.routeData = deserializeRouteData(serializedRoute.routeData);
  }
  const assets = new Set(serializedManifest.assets);
  const componentMetadata = new Map(serializedManifest.componentMetadata);
  const inlinedScripts = new Map(serializedManifest.inlinedScripts);
  const clientDirectives = new Map(serializedManifest.clientDirectives);
  const serverIslandNameMap = new Map(serializedManifest.serverIslandNameMap);
  const key = decodeKey(serializedManifest.key);
  return {
    // in case user middleware exists, this no-op middleware will be reassigned (see plugin-ssr.ts)
    middleware() {
      return { onRequest: NOOP_MIDDLEWARE_FN };
    },
    ...serializedManifest,
    assets,
    componentMetadata,
    inlinedScripts,
    clientDirectives,
    routes,
    serverIslandNameMap,
    key
  };
}

const manifest = deserializeManifest({"hrefRoot":"file:///D:/Projects/algorithm-visualizer/","cacheDir":"file:///D:/Projects/algorithm-visualizer/node_modules/.astro/","outDir":"file:///D:/Projects/algorithm-visualizer/dist/","srcDir":"file:///D:/Projects/algorithm-visualizer/src/","publicDir":"file:///D:/Projects/algorithm-visualizer/public/","buildClientDir":"file:///D:/Projects/algorithm-visualizer/dist/client/","buildServerDir":"file:///D:/Projects/algorithm-visualizer/dist/server/","adapterName":"@astrojs/node","routes":[{"file":"","links":[],"scripts":[],"styles":[],"routeData":{"type":"page","component":"_server-islands.astro","params":["name"],"segments":[[{"content":"_server-islands","dynamic":false,"spread":false}],[{"content":"name","dynamic":true,"spread":false}]],"pattern":"^\\/_server-islands\\/([^/]+?)\\/?$","prerender":false,"isIndex":false,"fallbackRoutes":[],"route":"/_server-islands/[name]","origin":"internal","_meta":{"trailingSlash":"ignore"}}},{"file":"index.html","links":[],"scripts":[],"styles":[],"routeData":{"route":"/","isIndex":true,"type":"page","pattern":"^\\/$","segments":[],"params":[],"component":"src/pages/index.astro","pathname":"/","prerender":true,"fallbackRoutes":[],"distURL":[],"origin":"project","_meta":{"trailingSlash":"ignore"}}},{"file":"","links":[],"scripts":[],"styles":[],"routeData":{"type":"endpoint","isIndex":false,"route":"/_image","pattern":"^\\/_image\\/?$","segments":[[{"content":"_image","dynamic":false,"spread":false}]],"params":[],"component":"node_modules/astro/dist/assets/endpoint/node.js","pathname":"/_image","prerender":false,"fallbackRoutes":[],"origin":"internal","_meta":{"trailingSlash":"ignore"}}},{"file":"","links":[],"scripts":[],"styles":[],"routeData":{"route":"/api/compute","isIndex":false,"type":"endpoint","pattern":"^\\/api\\/compute\\/?$","segments":[[{"content":"api","dynamic":false,"spread":false}],[{"content":"compute","dynamic":false,"spread":false}]],"params":[],"component":"src/pages/api/compute.ts","pathname":"/api/compute","prerender":false,"fallbackRoutes":[],"distURL":[],"origin":"project","_meta":{"trailingSlash":"ignore"}}},{"file":"","links":[],"scripts":[],"styles":[],"routeData":{"route":"/api/health","isIndex":false,"type":"endpoint","pattern":"^\\/api\\/health\\/?$","segments":[[{"content":"api","dynamic":false,"spread":false}],[{"content":"health","dynamic":false,"spread":false}]],"params":[],"component":"src/pages/api/health.ts","pathname":"/api/health","prerender":false,"fallbackRoutes":[],"distURL":[],"origin":"project","_meta":{"trailingSlash":"ignore"}}},{"file":"","links":[],"scripts":[],"styles":[],"routeData":{"route":"/api/visualize/bfs","isIndex":false,"type":"endpoint","pattern":"^\\/api\\/visualize\\/bfs\\/?$","segments":[[{"content":"api","dynamic":false,"spread":false}],[{"content":"visualize","dynamic":false,"spread":false}],[{"content":"bfs","dynamic":false,"spread":false}]],"params":[],"component":"src/pages/api/visualize/bfs.ts","pathname":"/api/visualize/bfs","prerender":false,"fallbackRoutes":[],"distURL":[],"origin":"project","_meta":{"trailingSlash":"ignore"}}},{"file":"","links":[],"scripts":[],"styles":[],"routeData":{"route":"/api/visualize/binary-search","isIndex":false,"type":"endpoint","pattern":"^\\/api\\/visualize\\/binary-search\\/?$","segments":[[{"content":"api","dynamic":false,"spread":false}],[{"content":"visualize","dynamic":false,"spread":false}],[{"content":"binary-search","dynamic":false,"spread":false}]],"params":[],"component":"src/pages/api/visualize/binary-search.ts","pathname":"/api/visualize/binary-search","prerender":false,"fallbackRoutes":[],"distURL":[],"origin":"project","_meta":{"trailingSlash":"ignore"}}},{"file":"","links":[],"scripts":[],"styles":[],"routeData":{"route":"/api/visualize/bst-insert","isIndex":false,"type":"endpoint","pattern":"^\\/api\\/visualize\\/bst-insert\\/?$","segments":[[{"content":"api","dynamic":false,"spread":false}],[{"content":"visualize","dynamic":false,"spread":false}],[{"content":"bst-insert","dynamic":false,"spread":false}]],"params":[],"component":"src/pages/api/visualize/bst-insert.ts","pathname":"/api/visualize/bst-insert","prerender":false,"fallbackRoutes":[],"distURL":[],"origin":"project","_meta":{"trailingSlash":"ignore"}}},{"file":"","links":[],"scripts":[],"styles":[],"routeData":{"route":"/api/visualize/bubble-sort","isIndex":false,"type":"endpoint","pattern":"^\\/api\\/visualize\\/bubble-sort\\/?$","segments":[[{"content":"api","dynamic":false,"spread":false}],[{"content":"visualize","dynamic":false,"spread":false}],[{"content":"bubble-sort","dynamic":false,"spread":false}]],"params":[],"component":"src/pages/api/visualize/bubble-sort.ts","pathname":"/api/visualize/bubble-sort","prerender":false,"fallbackRoutes":[],"distURL":[],"origin":"project","_meta":{"trailingSlash":"ignore"}}},{"file":"","links":[],"scripts":[],"styles":[],"routeData":{"route":"/api/visualize/dfs","isIndex":false,"type":"endpoint","pattern":"^\\/api\\/visualize\\/dfs\\/?$","segments":[[{"content":"api","dynamic":false,"spread":false}],[{"content":"visualize","dynamic":false,"spread":false}],[{"content":"dfs","dynamic":false,"spread":false}]],"params":[],"component":"src/pages/api/visualize/dfs.ts","pathname":"/api/visualize/dfs","prerender":false,"fallbackRoutes":[],"distURL":[],"origin":"project","_meta":{"trailingSlash":"ignore"}}},{"file":"","links":[],"scripts":[],"styles":[],"routeData":{"route":"/api/visualize/dijkstra-shortest-path","isIndex":false,"type":"endpoint","pattern":"^\\/api\\/visualize\\/dijkstra-shortest-path\\/?$","segments":[[{"content":"api","dynamic":false,"spread":false}],[{"content":"visualize","dynamic":false,"spread":false}],[{"content":"dijkstra-shortest-path","dynamic":false,"spread":false}]],"params":[],"component":"src/pages/api/visualize/dijkstra-shortest-path.ts","pathname":"/api/visualize/dijkstra-shortest-path","prerender":false,"fallbackRoutes":[],"distURL":[],"origin":"project","_meta":{"trailingSlash":"ignore"}}},{"file":"","links":[],"scripts":[],"styles":[],"routeData":{"route":"/api/visualize/graph-bfs","isIndex":false,"type":"endpoint","pattern":"^\\/api\\/visualize\\/graph-bfs\\/?$","segments":[[{"content":"api","dynamic":false,"spread":false}],[{"content":"visualize","dynamic":false,"spread":false}],[{"content":"graph-bfs","dynamic":false,"spread":false}]],"params":[],"component":"src/pages/api/visualize/graph-bfs.ts","pathname":"/api/visualize/graph-bfs","prerender":false,"fallbackRoutes":[],"distURL":[],"origin":"project","_meta":{"trailingSlash":"ignore"}}},{"file":"","links":[],"scripts":[],"styles":[],"routeData":{"route":"/api/visualize/graph-dfs","isIndex":false,"type":"endpoint","pattern":"^\\/api\\/visualize\\/graph-dfs\\/?$","segments":[[{"content":"api","dynamic":false,"spread":false}],[{"content":"visualize","dynamic":false,"spread":false}],[{"content":"graph-dfs","dynamic":false,"spread":false}]],"params":[],"component":"src/pages/api/visualize/graph-dfs.ts","pathname":"/api/visualize/graph-dfs","prerender":false,"fallbackRoutes":[],"distURL":[],"origin":"project","_meta":{"trailingSlash":"ignore"}}},{"file":"","links":[],"scripts":[],"styles":[],"routeData":{"route":"/api/visualize/insertion-sort","isIndex":false,"type":"endpoint","pattern":"^\\/api\\/visualize\\/insertion-sort\\/?$","segments":[[{"content":"api","dynamic":false,"spread":false}],[{"content":"visualize","dynamic":false,"spread":false}],[{"content":"insertion-sort","dynamic":false,"spread":false}]],"params":[],"component":"src/pages/api/visualize/insertion-sort.ts","pathname":"/api/visualize/insertion-sort","prerender":false,"fallbackRoutes":[],"distURL":[],"origin":"project","_meta":{"trailingSlash":"ignore"}}},{"file":"","links":[],"scripts":[],"styles":[],"routeData":{"route":"/api/visualize/linked-list","isIndex":false,"type":"endpoint","pattern":"^\\/api\\/visualize\\/linked-list\\/?$","segments":[[{"content":"api","dynamic":false,"spread":false}],[{"content":"visualize","dynamic":false,"spread":false}],[{"content":"linked-list","dynamic":false,"spread":false}]],"params":[],"component":"src/pages/api/visualize/linked-list.ts","pathname":"/api/visualize/linked-list","prerender":false,"fallbackRoutes":[],"distURL":[],"origin":"project","_meta":{"trailingSlash":"ignore"}}},{"file":"","links":[],"scripts":[],"styles":[],"routeData":{"route":"/api/visualize/queue","isIndex":false,"type":"endpoint","pattern":"^\\/api\\/visualize\\/queue\\/?$","segments":[[{"content":"api","dynamic":false,"spread":false}],[{"content":"visualize","dynamic":false,"spread":false}],[{"content":"queue","dynamic":false,"spread":false}]],"params":[],"component":"src/pages/api/visualize/queue.ts","pathname":"/api/visualize/queue","prerender":false,"fallbackRoutes":[],"distURL":[],"origin":"project","_meta":{"trailingSlash":"ignore"}}},{"file":"","links":[],"scripts":[],"styles":[],"routeData":{"route":"/api/visualize/quick-sort","isIndex":false,"type":"endpoint","pattern":"^\\/api\\/visualize\\/quick-sort\\/?$","segments":[[{"content":"api","dynamic":false,"spread":false}],[{"content":"visualize","dynamic":false,"spread":false}],[{"content":"quick-sort","dynamic":false,"spread":false}]],"params":[],"component":"src/pages/api/visualize/quick-sort.ts","pathname":"/api/visualize/quick-sort","prerender":false,"fallbackRoutes":[],"distURL":[],"origin":"project","_meta":{"trailingSlash":"ignore"}}},{"file":"","links":[],"scripts":[],"styles":[],"routeData":{"route":"/api/visualize/selection-sort","isIndex":false,"type":"endpoint","pattern":"^\\/api\\/visualize\\/selection-sort\\/?$","segments":[[{"content":"api","dynamic":false,"spread":false}],[{"content":"visualize","dynamic":false,"spread":false}],[{"content":"selection-sort","dynamic":false,"spread":false}]],"params":[],"component":"src/pages/api/visualize/selection-sort.ts","pathname":"/api/visualize/selection-sort","prerender":false,"fallbackRoutes":[],"distURL":[],"origin":"project","_meta":{"trailingSlash":"ignore"}}},{"file":"","links":[],"scripts":[],"styles":[],"routeData":{"route":"/api/visualize/stack","isIndex":false,"type":"endpoint","pattern":"^\\/api\\/visualize\\/stack\\/?$","segments":[[{"content":"api","dynamic":false,"spread":false}],[{"content":"visualize","dynamic":false,"spread":false}],[{"content":"stack","dynamic":false,"spread":false}]],"params":[],"component":"src/pages/api/visualize/stack.ts","pathname":"/api/visualize/stack","prerender":false,"fallbackRoutes":[],"distURL":[],"origin":"project","_meta":{"trailingSlash":"ignore"}}}],"base":"/","trailingSlash":"ignore","compressHTML":true,"componentMetadata":[["D:/Projects/algorithm-visualizer/src/pages/index.astro",{"propagation":"none","containsHead":true}]],"renderers":[],"clientDirectives":[["idle","(()=>{var l=(n,t)=>{let i=async()=>{await(await n())()},e=typeof t.value==\"object\"?t.value:void 0,s={timeout:e==null?void 0:e.timeout};\"requestIdleCallback\"in window?window.requestIdleCallback(i,s):setTimeout(i,s.timeout||200)};(self.Astro||(self.Astro={})).idle=l;window.dispatchEvent(new Event(\"astro:idle\"));})();"],["load","(()=>{var e=async t=>{await(await t())()};(self.Astro||(self.Astro={})).load=e;window.dispatchEvent(new Event(\"astro:load\"));})();"],["media","(()=>{var n=(a,t)=>{let i=async()=>{await(await a())()};if(t.value){let e=matchMedia(t.value);e.matches?i():e.addEventListener(\"change\",i,{once:!0})}};(self.Astro||(self.Astro={})).media=n;window.dispatchEvent(new Event(\"astro:media\"));})();"],["only","(()=>{var e=async t=>{await(await t())()};(self.Astro||(self.Astro={})).only=e;window.dispatchEvent(new Event(\"astro:only\"));})();"],["visible","(()=>{var a=(s,i,o)=>{let r=async()=>{await(await s())()},t=typeof i.value==\"object\"?i.value:void 0,c={rootMargin:t==null?void 0:t.rootMargin},n=new IntersectionObserver(e=>{for(let l of e)if(l.isIntersecting){n.disconnect(),r();break}},c);for(let e of o.children)n.observe(e)};(self.Astro||(self.Astro={})).visible=a;window.dispatchEvent(new Event(\"astro:visible\"));})();"]],"entryModules":{"\u0000noop-middleware":"_noop-middleware.mjs","\u0000virtual:astro:actions/noop-entrypoint":"noop-entrypoint.mjs","\u0000@astro-page:src/pages/api/compute@_@ts":"pages/api/compute.astro.mjs","\u0000@astro-page:src/pages/api/health@_@ts":"pages/api/health.astro.mjs","\u0000@astro-page:src/pages/api/visualize/bfs@_@ts":"pages/api/visualize/bfs.astro.mjs","\u0000@astro-page:src/pages/api/visualize/binary-search@_@ts":"pages/api/visualize/binary-search.astro.mjs","\u0000@astro-page:src/pages/api/visualize/bst-insert@_@ts":"pages/api/visualize/bst-insert.astro.mjs","\u0000@astro-page:src/pages/api/visualize/bubble-sort@_@ts":"pages/api/visualize/bubble-sort.astro.mjs","\u0000@astro-page:src/pages/api/visualize/dfs@_@ts":"pages/api/visualize/dfs.astro.mjs","\u0000@astro-page:src/pages/api/visualize/dijkstra-shortest-path@_@ts":"pages/api/visualize/dijkstra-shortest-path.astro.mjs","\u0000@astro-page:src/pages/api/visualize/graph-bfs@_@ts":"pages/api/visualize/graph-bfs.astro.mjs","\u0000@astro-page:src/pages/api/visualize/graph-dfs@_@ts":"pages/api/visualize/graph-dfs.astro.mjs","\u0000@astro-page:src/pages/api/visualize/insertion-sort@_@ts":"pages/api/visualize/insertion-sort.astro.mjs","\u0000@astro-page:src/pages/api/visualize/linked-list@_@ts":"pages/api/visualize/linked-list.astro.mjs","\u0000@astro-page:src/pages/api/visualize/queue@_@ts":"pages/api/visualize/queue.astro.mjs","\u0000@astro-page:src/pages/api/visualize/quick-sort@_@ts":"pages/api/visualize/quick-sort.astro.mjs","\u0000@astro-page:src/pages/api/visualize/selection-sort@_@ts":"pages/api/visualize/selection-sort.astro.mjs","\u0000@astro-page:src/pages/api/visualize/stack@_@ts":"pages/api/visualize/stack.astro.mjs","\u0000@astro-page:src/pages/index@_@astro":"pages/index.astro.mjs","\u0000@astrojs-ssr-virtual-entry":"entry.mjs","\u0000@astro-renderers":"renderers.mjs","\u0000@astro-page:node_modules/astro/dist/assets/endpoint/node@_@js":"pages/_image.astro.mjs","\u0000@astrojs-ssr-adapter":"_@astrojs-ssr-adapter.mjs","\u0000@astrojs-manifest":"manifest_BaPmQH45.mjs","D:/Projects/algorithm-visualizer/node_modules/unstorage/drivers/fs-lite.mjs":"chunks/fs-lite_COtHaKzy.mjs","D:/Projects/algorithm-visualizer/node_modules/astro/dist/assets/services/sharp.js":"chunks/sharp_CTaP7kxR.mjs","D:/Projects/algorithm-visualizer/src/pages/index.astro?astro&type=script&index=0&lang.ts":"_astro/index.astro_astro_type_script_index_0_lang.KQYZ7A9h.js","D:/Projects/algorithm-visualizer/src/components/MainVisualizer3D":"_astro/MainVisualizer3D.C5wt9I_O.js","@astrojs/react/client.js":"_astro/client.Dc9Vh3na.js","astro:scripts/before-hydration.js":""},"inlinedScripts":[],"assets":["/_astro/index.C8BeIsRq.css","/_astro/client.Dc9Vh3na.js","/_astro/index.astro_astro_type_script_index_0_lang.KQYZ7A9h.js","/_astro/index.DiEladB3.js","/_astro/MainVisualizer3D.C5wt9I_O.js","/index.html"],"buildFormat":"directory","checkOrigin":true,"allowedDomains":[],"actionBodySizeLimit":1048576,"serverIslandNameMap":[],"key":"BwPNdzN2bFAsIht5oXo6WULpCB+zzVKB1TK+bV5X2gM=","sessionConfig":{"driver":"fs-lite","options":{"base":"D:\\Projects\\algorithm-visualizer\\node_modules\\.astro\\sessions"}}});
if (manifest.sessionConfig) manifest.sessionConfig.driverModule = () => import('./chunks/fs-lite_COtHaKzy.mjs');

export { manifest };
