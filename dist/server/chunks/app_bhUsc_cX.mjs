import { Hono } from 'hono';
import { createClient } from '@libsql/client';
import PocketBase from 'pocketbase';

function getTursoEnv() {
  return {
    url: process.env.TURSO_DATABASE_URL ?? process.env.LIBSQL_DATABASE_URL ?? "",
    authToken: process.env.TURSO_AUTH_TOKEN ?? process.env.LIBSQL_AUTH_TOKEN ?? ""
  };
}
function getTursoClient() {
  const { url, authToken } = getTursoEnv();
  if (!url) return null;
  const client = createClient({
    url,
    authToken: authToken || void 0
  });
  return client;
}
async function recordFibRun$1(n, result) {
  const client = getTursoClient();
  if (!client) {
    return { ok: false, reason: "Turso not configured" };
  }
  const id = typeof globalThis?.crypto?.randomUUID === "function" ? globalThis.crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const createdAt = Math.floor(Date.now() / 1e3);
  await client.execute?.({
    sql: `CREATE TABLE IF NOT EXISTS fib_runs (
      id TEXT PRIMARY KEY,
      n INTEGER NOT NULL,
      result INTEGER NOT NULL,
      created_at INTEGER NOT NULL
    );`,
    args: []
  });
  await client.execute?.({
    sql: `INSERT INTO fib_runs (id, n, result, created_at) VALUES (?, ?, ?, ?);`,
    args: [id, n, result, createdAt]
  });
  return { ok: true, id };
}

function getPocketBaseClient() {
  const url = process.env.POCKETBASE_URL ?? "";
  if (!url) return null;
  const pb = new PocketBase(url);
  return pb;
}
async function recordFibRun(n, result) {
  const pb = getPocketBaseClient();
  if (!pb) return { ok: false, reason: "PocketBase not configured" };
  const collectionName = process.env.POCKETBASE_COLLECTION ?? "fib_runs";
  try {
    await pb.collection(collectionName).create({
      n,
      result
    });
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      reason: err?.message || String(err)
    };
  }
}

const app = new Hono();
function fibJS(n) {
  if (n <= 0) return 0;
  if (n === 1) return 1;
  let a = 0;
  let b = 1;
  for (let i = 1; i < n; i++) {
    const next = a + b;
    a = b;
    b = next;
  }
  return b;
}
function clampInt(value, min, max, fallback) {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.floor(n)));
}
function safeJSONForScript(value) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
function generateBubbleSortFrames(arrInput) {
  const arr = [...arrInput];
  const n = arr.length;
  const frames = [];
  const initial = [...arr];
  const pushFrame = (frame) => {
    frames.push({
      arr: frame.arr ? [...frame.arr] : [...arr],
      compare: frame.compare,
      swapped: frame.swapped,
      sortedIndices: [...frame.sortedIndices]
    });
  };
  let sortedBoundary = 0;
  for (let i = 0; i < n; i++) {
    sortedBoundary = i;
    for (let j = 0; j < n - 1 - i; j++) {
      const sortedIndices2 = [];
      for (let k = n - sortedBoundary; k < n; k++) sortedIndices2.push(k);
      pushFrame({ compare: [j, j + 1], sortedIndices: sortedIndices2 });
      if (arr[j] > arr[j + 1]) {
        const tmp = arr[j];
        arr[j] = arr[j + 1];
        arr[j + 1] = tmp;
        pushFrame({ swapped: [j, j + 1], compare: [j, j + 1], sortedIndices: sortedIndices2 });
      }
    }
    const sortedIndices = [];
    for (let k = n - (i + 1); k < n; k++) sortedIndices.push(k);
    pushFrame({ sortedIndices });
  }
  return { initial, frames };
}
function generateSelectionSortFrames(arrInput) {
  const arr = [...arrInput];
  const n = arr.length;
  const frames = [];
  const initial = [...arr];
  const pushFrame = (frame) => {
    frames.push({
      arr: frame.arr ? [...frame.arr] : [...arr],
      compare: frame.compare,
      swapped: frame.swapped,
      sortedIndices: [...frame.sortedIndices]
    });
  };
  const sortedIndicesBase = (endExclusive) => {
    const out = [];
    for (let i = 0; i < endExclusive; i++) out.push(i);
    return out;
  };
  for (let i = 0; i < n; i++) {
    let minIdx = i;
    pushFrame({ sortedIndices: sortedIndicesBase(i) });
    for (let j = i + 1; j < n; j++) {
      pushFrame({ compare: [minIdx, j], sortedIndices: sortedIndicesBase(i) });
      if (arr[j] < arr[minIdx]) {
        minIdx = j;
        pushFrame({ compare: [minIdx, j], sortedIndices: sortedIndicesBase(i) });
      }
    }
    if (minIdx !== i) {
      const tmp = arr[i];
      arr[i] = arr[minIdx];
      arr[minIdx] = tmp;
      pushFrame({ swapped: [i, minIdx], compare: [i, minIdx], sortedIndices: sortedIndicesBase(i) });
    }
    pushFrame({ sortedIndices: sortedIndicesBase(i + 1) });
  }
  return { initial, frames };
}
function generateInsertionSortFrames(arrInput) {
  const arr = [...arrInput];
  const n = arr.length;
  const frames = [];
  const initial = [...arr];
  const pushFrame = (frame) => {
    frames.push({
      arr: frame.arr ? [...frame.arr] : [...arr],
      compare: frame.compare,
      swapped: frame.swapped,
      sortedIndices: [...frame.sortedIndices]
    });
  };
  const sortedPrefix = (endExclusive) => {
    const out = [];
    for (let i = 0; i < endExclusive; i++) out.push(i);
    return out;
  };
  pushFrame({ sortedIndices: sortedPrefix(1) });
  for (let i = 1; i < n; i++) {
    const key = arr[i];
    let j = i - 1;
    pushFrame({ compare: [j, j + 1], sortedIndices: sortedPrefix(i) });
    while (j >= 0 && arr[j] > key) {
      arr[j + 1] = arr[j];
      pushFrame({
        swapped: [j, j + 1],
        compare: [j, j + 1],
        sortedIndices: sortedPrefix(i)
      });
      j--;
    }
    arr[j + 1] = key;
    pushFrame({ sortedIndices: sortedPrefix(i + 1) });
  }
  return { initial, frames };
}
app.get("/api/health", (c) => {
  return c.json({
    ok: true,
    now: Date.now()
  });
});
app.post("/api/compute", async (c) => {
  let nRaw = void 0;
  try {
    const body = await c.req.parseBody();
    if (body && typeof body.get === "function") {
      nRaw = body.get("n");
    } else if (body && typeof body === "object") {
      nRaw = body.n;
    }
  } catch {
    const text = await c.req.text().catch(() => "");
    const params = new URLSearchParams(text);
    nRaw = params.get("n") ?? void 0;
  }
  const nNum = typeof nRaw === "string" ? Number(nRaw) : typeof nRaw === "number" ? nRaw : NaN;
  const n = Number.isFinite(nNum) ? Math.max(0, Math.floor(nNum)) : 10;
  const safeN = Math.min(n, 40);
  const result = fibJS(safeN);
  const [tursoRes, pocketBaseRes] = await Promise.all([
    recordFibRun$1(safeN, result).catch(() => ({ ok: false, reason: "Turso write failed" })),
    recordFibRun(safeN, result).catch(() => ({ ok: false, reason: "PocketBase write failed" }))
  ]);
  const status = [];
  if (tursoRes?.ok) status.push("Saved to Turso");
  else status.push("Turso not used");
  if (pocketBaseRes?.ok) status.push("Saved to PocketBase");
  else status.push("PocketBase not used");
  const html = `
    <p><strong>fib(${safeN})</strong> = ${result}</p>
    <p>${status.join(" • ")}</p>
  `;
  return c.html(html);
});
app.post("/api/visualize/bubble-sort", async (c) => {
  const form = await c.req.parseBody().catch(() => null);
  const nRaw = form && typeof form.get === "function" ? form.get("n") : void 0;
  const n = clampInt(nRaw ?? form?.n, 5, 25, 15);
  const arr = [];
  for (let i = 0; i < n; i++) {
    const v = 5 + Math.floor(Math.random() * 25);
    arr.push(v);
  }
  const payload = generateBubbleSortFrames(arr);
  const json = safeJSONForScript({
    algo: "bubble-sort",
    n,
    ...payload
  });
  return c.html(
    `<div id="frames-json-root" data-algo="bubble-sort" data-frames='${json}'></div>`
  );
});
app.post("/api/visualize/selection-sort", async (c) => {
  const form = await c.req.parseBody().catch(() => null);
  const nRaw = form && typeof form.get === "function" ? form.get("n") : void 0;
  const n = clampInt(nRaw ?? form?.n, 5, 25, 15);
  const arr = [];
  for (let i = 0; i < n; i++) arr.push(5 + Math.floor(Math.random() * 25));
  const payload = generateSelectionSortFrames(arr);
  const json = safeJSONForScript({ algo: "selection-sort", n, ...payload });
  return c.html(`<div id="frames-json-root" data-algo="selection-sort" data-frames='${json}'></div>`);
});
app.post("/api/visualize/insertion-sort", async (c) => {
  const form = await c.req.parseBody().catch(() => null);
  const nRaw = form && typeof form.get === "function" ? form.get("n") : void 0;
  const n = clampInt(nRaw ?? form?.n, 5, 25, 15);
  const arr = [];
  for (let i = 0; i < n; i++) arr.push(5 + Math.floor(Math.random() * 25));
  const payload = generateInsertionSortFrames(arr);
  const json = safeJSONForScript({ algo: "insertion-sort", n, ...payload });
  return c.html(`<div id="frames-json-root" data-algo="insertion-sort" data-frames='${json}'></div>`);
});
function generateGraphStructure(nodeCount) {
  const nodes = [];
  const radius = 120;
  const centerX = 150;
  const centerY = 150;
  for (let i = 0; i < nodeCount; i++) {
    const angle = i / nodeCount * 2 * Math.PI;
    const x = centerX + radius * Math.cos(angle);
    const y = centerY + radius * Math.sin(angle);
    nodes.push({ id: i, x, y });
  }
  const edges = [];
  const maxEdgesPerNode = Math.min(3, Math.max(nodeCount - 1, 2));
  const edgesSet = /* @__PURE__ */ new Set();
  for (let i = 0; i < nodeCount; i++) {
    const connectTo = Math.min(maxEdgesPerNode, nodeCount - 1);
    for (let j = 0; j < connectTo; j++) {
      let target = (i + j + 1) % nodeCount;
      if (target === i) target = (target + 1) % nodeCount;
      const edgeKey = [Math.min(i, target), Math.max(i, target)].join("-");
      if (!edgesSet.has(edgeKey)) {
        edgesSet.add(edgeKey);
        edges.push({ from: i, to: target });
      }
    }
  }
  return { nodes, edges };
}
function generateBfsGraphFrames(nodeCount) {
  const { nodes, edges } = generateGraphStructure(nodeCount);
  const start = 0;
  const visited = /* @__PURE__ */ new Set();
  const queue = [];
  const frames = [];
  const pushFrame = (current) => {
    frames.push({
      nodes,
      edges,
      visited: Array.from(visited),
      queue: [...queue],
      current
    });
  };
  pushFrame();
  queue.push(start);
  visited.add(start);
  pushFrame(start);
  while (queue.length > 0) {
    const current = queue.shift();
    pushFrame(current);
    const neighbors = [];
    for (const edge of edges) {
      if (edge.from === current && !visited.has(edge.to)) {
        neighbors.push(edge.to);
      } else if (edge.to === current && !visited.has(edge.from)) {
        neighbors.push(edge.from);
      }
    }
    for (const neighbor of neighbors) {
      if (!visited.has(neighbor)) {
        visited.add(neighbor);
        queue.push(neighbor);
        pushFrame(neighbor);
      }
    }
  }
  pushFrame();
  return { nodes, edges, frames };
}
function generateDfsGraphFrames(nodeCount) {
  const { nodes, edges } = generateGraphStructure(nodeCount);
  const start = 0;
  const visited = /* @__PURE__ */ new Set();
  const stack = [];
  const frames = [];
  const pushFrame = (current) => {
    frames.push({
      nodes,
      edges,
      visited: Array.from(visited),
      queue: [...stack],
      // Reuse queue field for stack display
      current
    });
  };
  pushFrame();
  stack.push(start);
  pushFrame(start);
  while (stack.length > 0) {
    const current = stack.pop();
    if (!visited.has(current)) {
      visited.add(current);
      pushFrame(current);
      const neighbors = [];
      for (const edge of edges) {
        if (edge.from === current && !visited.has(edge.to)) {
          neighbors.push(edge.to);
        } else if (edge.to === current && !visited.has(edge.from)) {
          neighbors.push(edge.from);
        }
      }
      for (let i = neighbors.length - 1; i >= 0; i--) {
        if (!visited.has(neighbors[i])) {
          stack.push(neighbors[i]);
          pushFrame(neighbors[i]);
        }
      }
    }
  }
  pushFrame();
  return { nodes, edges, frames };
}
function generateBfsPathFrames(w, h, obstacleDensity) {
  const total = w * h;
  const start = 0;
  const goal = total - 1;
  const obstacles = /* @__PURE__ */ new Set();
  const maxObstacles = Math.floor(total * obstacleDensity);
  while (obstacles.size < maxObstacles) {
    const idx = Math.floor(Math.random() * total);
    if (idx === start || idx === goal) continue;
    obstacles.add(idx);
  }
  const visited = /* @__PURE__ */ new Set();
  const frontier = /* @__PURE__ */ new Set();
  const parent = /* @__PURE__ */ new Map();
  const frames = [];
  const pushFrame = (frame) => {
    frames.push({
      visited: Array.from(frame.visited ?? visited),
      frontier: Array.from(frame.frontier ?? frontier),
      current: frame.current,
      pathPrefix: frame.pathPrefix
    });
  };
  visited.add(start);
  frontier.add(start);
  parent.set(start, void 0);
  pushFrame({ current: start, visited, frontier });
  const q = [start];
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1]
  ];
  let found = false;
  while (q.length) {
    const current = q.shift();
    frontier.delete(current);
    pushFrame({ current, visited, frontier });
    if (current === goal) {
      found = true;
      break;
    }
    const cx = current % w;
    const cy = Math.floor(current / w);
    for (const [dx, dy] of dirs) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
      const ni = ny * w + nx;
      if (obstacles.has(ni)) continue;
      if (visited.has(ni)) continue;
      visited.add(ni);
      frontier.add(ni);
      parent.set(ni, current);
      q.push(ni);
      pushFrame({ current: ni, visited, frontier });
    }
  }
  let path = [];
  if (found && parent.has(goal)) {
    const rev = [];
    let cur = goal;
    while (typeof cur === "number") {
      rev.push(cur);
      cur = parent.get(cur);
    }
    path = rev.reverse();
  }
  if (path.length) {
    for (let i = 0; i < path.length; i++) {
      pushFrame({ pathPrefix: path.slice(0, i + 1), current: path[i], visited, frontier });
    }
  }
  return {
    w,
    h,
    start,
    goal,
    obstacles: Array.from(obstacles),
    frames,
    path
  };
}
function generateBstInsertFrames(count) {
  const inserts = [];
  const used = /* @__PURE__ */ new Set();
  while (inserts.length < count) {
    const v = 1 + Math.floor(Math.random() * 99);
    if (used.has(v)) continue;
    used.add(v);
    inserts.push(v);
  }
  const nodes = /* @__PURE__ */ new Map();
  let nextId = 1;
  let rootId = void 0;
  const getInorder = () => {
    const out = [];
    const visit = (id) => {
      if (id == null) return;
      visit(nodes.get(id)?.left);
      out.push(id);
      visit(nodes.get(id)?.right);
    };
    visit(rootId);
    return out;
  };
  const getDepths = () => {
    const out = /* @__PURE__ */ new Map();
    const visit = (id, depth) => {
      if (id == null) return;
      out.set(id, depth);
      visit(nodes.get(id)?.left, depth + 1);
      visit(nodes.get(id)?.right, depth + 1);
    };
    visit(rootId, 0);
    return out;
  };
  const snapshot = (highlightIds, insertedId) => {
    const inorder = getInorder();
    const depths = getDepths();
    const xSpacing = 0.95;
    const ySpacing = 0.85;
    const z = 0;
    const nodePositions = [];
    const leftEdges = [];
    for (let i = 0; i < inorder.length; i++) {
      const id = inorder[i];
      const node = nodes.get(id);
      const x = (i - (inorder.length - 1) / 2) * xSpacing;
      const y = (depths.get(id) ?? 0) * ySpacing;
      nodePositions.push({ id, value: node.value, x, y, z });
      if (node.left != null) leftEdges.push({ from: id, to: node.left });
      if (node.right != null) leftEdges.push({ from: id, to: node.right });
    }
    return {
      nodes: nodePositions,
      edges: leftEdges,
      highlightIds,
      insertedId
    };
  };
  const frames = [];
  frames.push({
    nodes: [],
    edges: [],
    highlightIds: []
  });
  for (const v of inserts) {
    if (rootId == null) {
      const id = nextId++;
      nodes.set(id, { id, value: v });
      rootId = id;
      frames.push(snapshot([id], id));
      continue;
    }
    let cur = rootId;
    while (true) {
      frames.push(snapshot([cur]));
      const node = nodes.get(cur);
      if (v < node.value) {
        if (node.left == null) {
          const id = nextId++;
          nodes.set(id, { id, value: v });
          node.left = id;
          frames.push(snapshot([id, cur], id));
          break;
        }
        cur = node.left;
      } else {
        if (node.right == null) {
          const id = nextId++;
          nodes.set(id, { id, value: v });
          node.right = id;
          frames.push(snapshot([id, cur], id));
          break;
        }
        cur = node.right;
      }
    }
  }
  return { inserts, frames };
}
app.post("/api/visualize/bfs", async (c) => {
  const form = await c.req.parseBody().catch(() => null);
  const countRaw = form && typeof form.get === "function" ? form.get("count") : void 0;
  const count = clampInt(countRaw ?? form?.count, 5, 10, 7);
  const payload = generateBfsGraphFrames(count);
  const json = safeJSONForScript({ algo: "bfs", ...payload });
  return c.html(`<div id="frames-json-root" data-algo="bfs" data-frames='${json}'></div>`);
});
app.post("/api/visualize/dfs", async (c) => {
  const form = await c.req.parseBody().catch(() => null);
  const countRaw = form && typeof form.get === "function" ? form.get("count") : void 0;
  const count = clampInt(countRaw ?? form?.count, 5, 10, 7);
  const payload = generateDfsGraphFrames(count);
  const json = safeJSONForScript({ algo: "dfs", ...payload });
  return c.html(`<div id="frames-json-root" data-algo="dfs" data-frames='${json}'></div>`);
});
app.post("/api/visualize/bfs-path", async (c) => {
  const form = await c.req.parseBody().catch(() => null);
  const wRaw = form && typeof form.get === "function" ? form.get("w") : void 0;
  const hRaw = form && typeof form.get === "function" ? form.get("h") : void 0;
  const dRaw = form && typeof form.get === "function" ? form.get("obstacleDensity") : void 0;
  const w = clampInt(wRaw ?? form?.w, 5, 12, 10);
  const h = clampInt(hRaw ?? form?.h, 5, 12, 10);
  const density = (() => {
    const n = typeof dRaw === "string" ? Number(dRaw) : typeof dRaw === "number" ? dRaw : Number(form?.obstacleDensity);
    if (!Number.isFinite(n)) return 0.2;
    return Math.max(0, Math.min(0.45, n));
  })();
  const payload = generateBfsPathFrames(w, h, density);
  const json = safeJSONForScript({ algo: "bfs-path", ...payload });
  return c.html(`<div id="frames-json-root" data-algo="bfs-path" data-frames='${json}'></div>`);
});
app.post("/api/visualize/bst-insert", async (c) => {
  const form = await c.req.parseBody().catch(() => null);
  const countRaw = form && typeof form.get === "function" ? form.get("count") : void 0;
  const count = clampInt(countRaw ?? form?.count, 3, 14, 10);
  const payload = generateBstInsertFrames(count);
  const json = safeJSONForScript({ algo: "bst-insert", ...payload });
  return c.html(`<div id="frames-json-root" data-algo="bst-insert" data-frames='${json}'></div>`);
});
function generateDijkstraFrames(nodeCount) {
  const n = nodeCount;
  const { nodes, edges } = generateGraphStructure(n);
  const weightedEdges = edges.map((e) => ({ ...e, weight: 1 + Math.floor(Math.random() * 9) }));
  const adj = Array.from({ length: n }, () => []);
  for (const e of weightedEdges) {
    adj[e.from].push({ to: e.to, weight: e.weight });
    adj[e.to].push({ to: e.from, weight: e.weight });
  }
  const start = 0;
  const goal = n - 1;
  const dist = Array.from({ length: n }, () => Number.POSITIVE_INFINITY);
  const parent = Array.from({ length: n }, () => -1);
  const visited = /* @__PURE__ */ new Set();
  const frontier = /* @__PURE__ */ new Set([start]);
  const frames = [];
  const pq = [{ node: start, d: 0 }];
  dist[start] = 0;
  const pushFrame = (current, pathPrefix) => {
    const record = {};
    for (let i = 0; i < n; i++) record[i] = dist[i];
    frames.push({
      visited: Array.from(visited),
      frontier: Array.from(frontier),
      current,
      distances: record,
      pathPrefix
    });
  };
  pushFrame(start);
  while (pq.length) {
    pq.sort((a, b) => a.d - b.d);
    const { node: cur } = pq.shift();
    if (visited.has(cur)) continue;
    visited.add(cur);
    frontier.delete(cur);
    pushFrame(cur);
    if (cur === goal) break;
    for (const nx of adj[cur]) {
      if (visited.has(nx.to)) continue;
      const cand = dist[cur] + nx.weight;
      if (cand < dist[nx.to]) {
        dist[nx.to] = cand;
        parent[nx.to] = cur;
        frontier.add(nx.to);
        pq.push({ node: nx.to, d: cand });
        const chain = [];
        let p = nx.to;
        while (p !== -1) {
          chain.push(p);
          p = parent[p];
        }
        pushFrame(nx.to, chain.reverse());
      }
    }
  }
  const path = [];
  if (Number.isFinite(dist[goal])) {
    let p = goal;
    while (p !== -1) {
      path.push(p);
      p = parent[p];
    }
    path.reverse();
    for (let i = 0; i < path.length; i++) {
      pushFrame(path[i], path.slice(0, i + 1));
    }
  }
  return { nodes, edges: weightedEdges, start, goal, frames, path, shortestDistance: dist[goal] };
}
app.post("/api/visualize/dijkstra-shortest-path", async (c) => {
  const form = await c.req.parseBody().catch(() => null);
  const countRaw = form && typeof form.get === "function" ? form.get("count") ?? form.get("nodeCount") : void 0;
  const count = clampInt(countRaw ?? form?.count ?? form?.nodeCount, 5, 12, 8);
  const payload = generateDijkstraFrames(count);
  const json = safeJSONForScript({ algo: "dijkstra-shortest-path", ...payload });
  return c.html(`<div id="frames-json-root" data-algo="dijkstra-shortest-path" data-frames='${json}'></div>`);
});
function generateDfsFrames(w, h, obstacleDensity) {
  const total = w * h;
  const start = 0;
  const goal = total - 1;
  const obstacles = /* @__PURE__ */ new Set();
  const maxObstacles = Math.floor(total * obstacleDensity);
  while (obstacles.size < maxObstacles) {
    const idx = Math.floor(Math.random() * total);
    if (idx === start || idx === goal) continue;
    obstacles.add(idx);
  }
  const visited = /* @__PURE__ */ new Set();
  const stack = [];
  const parent = /* @__PURE__ */ new Map();
  const frames = [];
  const pushFrame = (current) => {
    frames.push({
      visited: Array.from(visited),
      frontier: Array.from(stack),
      current,
      pathPrefix: void 0
    });
  };
  stack.push(start);
  pushFrame();
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  while (stack.length > 0) {
    const current = stack[stack.length - 1];
    if (!visited.has(current)) {
      visited.add(current);
      parent.set(current, current === start ? void 0 : parent.get(current));
      pushFrame(current);
      if (current === goal) break;
      const cx = current % w;
      const cy = Math.floor(current / w);
      for (const [dx, dy] of dirs) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
        const ni = ny * w + nx;
        if (!obstacles.has(ni) && !visited.has(ni)) {
          if (!stack.includes(ni)) {
            stack.push(ni);
            parent.set(ni, current);
          }
        }
      }
    } else {
      stack.pop();
    }
  }
  let path = [];
  if (visited.has(goal)) {
    const rev = [];
    let cur = goal;
    while (typeof cur === "number") {
      rev.push(cur);
      cur = parent.get(cur);
      if (cur === void 0) break;
    }
    path = rev.reverse();
    for (let i = 0; i < path.length; i++) {
      frames.push({
        visited: Array.from(visited),
        frontier: [],
        current: path[i],
        pathPrefix: path.slice(0, i + 1)
      });
    }
  }
  return {
    w,
    h,
    start,
    goal,
    obstacles: Array.from(obstacles),
    frames,
    path
  };
}
app.post("/api/visualize/graph-dfs", async (c) => {
  const form = await c.req.parseBody().catch(() => null);
  const wRaw = form && typeof form.get === "function" ? form.get("w") : void 0;
  const hRaw = form && typeof form.get === "function" ? form.get("h") : void 0;
  const dRaw = form && typeof form.get === "function" ? form.get("obstacleDensity") : void 0;
  const w = clampInt(wRaw ?? form?.w, 5, 12, 10);
  const h = clampInt(hRaw ?? form?.h, 5, 12, 10);
  const density = (() => {
    const n = typeof dRaw === "string" ? Number(dRaw) : typeof dRaw === "number" ? dRaw : Number(form?.obstacleDensity);
    if (!Number.isFinite(n)) return 0.2;
    return Math.max(0, Math.min(0.45, n));
  })();
  const payload = generateDfsFrames(w, h, density);
  const json = safeJSONForScript({ algo: "dfs", ...payload });
  return c.html(`<div id="frames-json-root" data-algo="dfs" data-frames='${json}'></div>`);
});
app.post("/api/visualize/dfs", async (c) => {
  const form = await c.req.parseBody().catch(() => null);
  const wRaw = form && typeof form.get === "function" ? form.get("w") : void 0;
  const hRaw = form && typeof form.get === "function" ? form.get("h") : void 0;
  const dRaw = form && typeof form.get === "function" ? form.get("obstacleDensity") : void 0;
  const w = clampInt(wRaw ?? form?.w, 5, 12, 10);
  const h = clampInt(hRaw ?? form?.h, 5, 12, 10);
  const density = (() => {
    const n = typeof dRaw === "string" ? Number(dRaw) : typeof dRaw === "number" ? dRaw : Number(form?.obstacleDensity);
    if (!Number.isFinite(n)) return 0.2;
    return Math.max(0, Math.min(0.45, n));
  })();
  const payload = generateDfsFrames(w, h, density);
  const json = safeJSONForScript({ algo: "dfs", ...payload });
  return c.html(`<div id="frames-json-root" data-algo="dfs" data-frames='${json}'></div>`);
});
function generateLinkedListFrames(count) {
  const nodes = [];
  const frames = [];
  for (let i = 0; i < count; i++) {
    const value = 10 + Math.floor(Math.random() * 90);
    nodes.push({ id: i, value });
    frames.push({
      nodes: nodes.map((n) => ({ ...n })),
      currentIndex: i,
      highlightIndices: [i]
    });
  }
  frames.push({
    nodes: nodes.map((n) => ({ ...n })),
    currentIndex: nodes.length ? nodes.length - 1 : 0,
    highlightIndices: []
  });
  return { nodes, frames };
}
app.post("/api/visualize/linked-list", async (c) => {
  const form = await c.req.parseBody().catch(() => null);
  const countRaw = form && typeof form.get === "function" ? form.get("count") : void 0;
  const count = clampInt(countRaw ?? form?.count, 3, 12, 8);
  const payload = generateLinkedListFrames(count);
  const json = safeJSONForScript({ algo: "linked-list", ...payload });
  return c.html(`<div id="frames-json-root" data-algo="linked-list" data-frames='${json}'></div>`);
});
function generateQueueFrames() {
  const frames = [];
  const elements = [];
  let nextId = 0;
  frames.push({ elements: [], operation: "Queue created (empty)" });
  for (let i = 0; i < 8; i++) {
    const value = 10 + Math.floor(Math.random() * 90);
    elements.push({ id: nextId++, value });
    frames.push({
      elements: elements.map((e) => ({ ...e })),
      rear: elements.length - 1,
      operation: `Enqueue ${value}`
    });
  }
  while (elements.length > 0) {
    const removed = elements.shift();
    frames.push({
      elements: elements.map((e) => ({ ...e })),
      front: 0,
      operation: `Dequeue ${removed?.value}`
    });
  }
  frames.push({
    elements: elements.map((e) => ({ ...e })),
    operation: "Queue empty"
  });
  return { elements, frames };
}
app.post("/api/visualize/queue", async (c) => {
  const payload = generateQueueFrames();
  const json = safeJSONForScript({ algo: "queue", ...payload });
  return c.html(`<div id="frames-json-root" data-algo="queue" data-frames='${json}'></div>`);
});
function generateStackFrames() {
  const frames = [];
  const elements = [];
  let nextId = 0;
  frames.push({ elements: [], operation: "Stack created (empty)" });
  for (let i = 0; i < 8; i++) {
    const value = 10 + Math.floor(Math.random() * 90);
    elements.push({ id: nextId++, value });
    frames.push({
      elements: elements.map((e) => ({ ...e })),
      top: elements.length - 1,
      operation: `Push ${value}`
    });
  }
  while (elements.length > 0) {
    const removed = elements.pop();
    frames.push({
      elements: elements.map((e) => ({ ...e })),
      top: elements.length - 1,
      operation: `Pop ${removed?.value}`
    });
  }
  frames.push({
    elements: elements.map((e) => ({ ...e })),
    operation: "Stack empty"
  });
  return { elements, frames };
}
app.post("/api/visualize/stack", async (c) => {
  const payload = generateStackFrames();
  const json = safeJSONForScript({ algo: "stack", ...payload });
  return c.html(`<div id="frames-json-root" data-algo="stack" data-frames='${json}'></div>`);
});

export { app as a };
