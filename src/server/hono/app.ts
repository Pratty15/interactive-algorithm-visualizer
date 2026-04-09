import { Hono } from 'hono';
import { recordFibRun } from '../db/turso';
import { recordFibRun as recordPocketBaseRun } from '../db/pocketbase';

export const app = new Hono();

function fibJS(n: number) {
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

type BubbleFrame = {
  arr: number[];
  compare?: [number, number];
  swapped?: [number, number];
  sortedIndices: number[];
};

type SortFrame = BubbleFrame;

function clampInt(value: unknown, min: number, max: number, fallback: number) {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.floor(n)));
}

function safeJSONForScript(value: unknown) {
  // Prevent `</script>` from breaking the HTML.
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

function generateBubbleSortFrames(arrInput: number[]) {
  const arr = [...arrInput];
  const n = arr.length;

  const frames: BubbleFrame[] = [];
  const initial = [...arr];

  const pushFrame = (frame: Omit<BubbleFrame, 'arr'> & { arr?: number[] }) => {
    frames.push({
      arr: frame.arr ? [...frame.arr] : [...arr],
      compare: frame.compare,
      swapped: frame.swapped,
      sortedIndices: [...frame.sortedIndices]
    });
  };

  // Track which indices are in their final position.
  let sortedBoundary = 0; // indices [n - sortedBoundary .. n-1] are sorted
  for (let i = 0; i < n; i++) {
    sortedBoundary = i;
    // Bubble the largest element to the end (n - 1 - i).
    for (let j = 0; j < n - 1 - i; j++) {
      const sortedIndices = [];
      for (let k = n - sortedBoundary; k < n; k++) sortedIndices.push(k);

      pushFrame({ compare: [j, j + 1], sortedIndices });

      if (arr[j] > arr[j + 1]) {
        const tmp = arr[j];
        arr[j] = arr[j + 1];
        arr[j + 1] = tmp;

        pushFrame({ swapped: [j, j + 1], compare: [j, j + 1], sortedIndices });
      }
    }

    // After each outer pass, index `n - 1 - i` is in its final sorted place.
    const sortedIndices = [];
    for (let k = n - (i + 1); k < n; k++) sortedIndices.push(k);

    pushFrame({ sortedIndices });
  }

  return { initial, frames };
}

function generateSelectionSortFrames(arrInput: number[]) {
  const arr = [...arrInput];
  const n = arr.length;
  const frames: SortFrame[] = [];
  const initial = [...arr];

  const pushFrame = (frame: Omit<SortFrame, 'arr'> & { arr?: number[] }) => {
    frames.push({
      arr: frame.arr ? [...frame.arr] : [...arr],
      compare: frame.compare,
      swapped: frame.swapped,
      sortedIndices: [...frame.sortedIndices]
    });
  };

  // selection sort locks smallest items at the front.
  const sortedIndicesBase = (endExclusive: number) => {
    const out: number[] = [];
    for (let i = 0; i < endExclusive; i++) out.push(i);
    return out;
  };

  for (let i = 0; i < n; i++) {
    let minIdx = i;

    // Current prefix [0..i-1] is sorted.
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

    // After placement, indices [0..i] are sorted.
    pushFrame({ sortedIndices: sortedIndicesBase(i + 1) });
  }

  return { initial, frames };
}

function generateInsertionSortFrames(arrInput: number[]) {
  const arr = [...arrInput];
  const n = arr.length;
  const frames: SortFrame[] = [];
  const initial = [...arr];

  const pushFrame = (frame: Omit<SortFrame, 'arr'> & { arr?: number[] }) => {
    frames.push({
      arr: frame.arr ? [...frame.arr] : [...arr],
      compare: frame.compare,
      swapped: frame.swapped,
      sortedIndices: [...frame.sortedIndices]
    });
  };

  const sortedPrefix = (endExclusive: number) => {
    const out: number[] = [];
    for (let i = 0; i < endExclusive; i++) out.push(i);
    return out;
  };

  // arr[0] is trivially sorted; we grow sorted prefix each iteration.
  pushFrame({ sortedIndices: sortedPrefix(1) });

  for (let i = 1; i < n; i++) {
    const key = arr[i];
    let j = i - 1;

    // Compare key with current sorted prefix.
    pushFrame({ compare: [j, j + 1], sortedIndices: sortedPrefix(i) });

    while (j >= 0 && arr[j] > key) {
      // Shift arr[j] -> arr[j+1]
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

type GraphNode = { id: number; x: number; y: number };
type GraphEdge = { from: number; to: number };
type BFSFrame = {
  nodes: GraphNode[];
  edges: GraphEdge[];
  visited: number[];
  queue: number[];
  current?: number;
};

type GraphFrame = {
  visited: number[];
  frontier: number[];
  current?: number;
  pathPrefix?: number[];
};

type TreeNode = { id: number; value: number; x: number; y: number; z: number };
type TreeEdge = { from: number; to: number };
type TreeFrame = {
  nodes: TreeNode[];
  edges: TreeEdge[];
  highlightIds: number[];
  insertedId?: number;
};

app.get('/api/health', (c) => {
  return c.json({
    ok: true,
    now: Date.now()
  });
});

app.post('/api/compute', async (c) => {
  let nRaw: unknown = undefined;
  try {
    // Supports `multipart/form-data` and `application/x-www-form-urlencoded`.
    const body: any = await c.req.parseBody();
    if (body && typeof body.get === 'function') {
      nRaw = body.get('n');
    } else if (body && typeof body === 'object') {
      nRaw = (body as any).n;
    }
  } catch {
    // Some runtimes (or misconfigured clients) may send other content-types.
    // Fall back to parsing plain text as URLSearchParams (e.g. `n=10`).
    const text = await c.req.text().catch(() => '');
    const params = new URLSearchParams(text);
    nRaw = params.get('n') ?? undefined;
  }

  const nNum =
    typeof nRaw === 'string'
      ? Number(nRaw)
      : typeof nRaw === 'number'
        ? nRaw
        : NaN;

  const n = Number.isFinite(nNum) ? Math.max(0, Math.floor(nNum)) : 10;

  // Keep computation safe-ish for a demo.
  const safeN = Math.min(n, 40);
  const result = fibJS(safeN);

  const [tursoRes, pocketBaseRes] = await Promise.all([
    recordFibRun(safeN, result).catch(() => ({ ok: false, reason: 'Turso write failed' })),
    recordPocketBaseRun(safeN, result).catch(() => ({ ok: false, reason: 'PocketBase write failed' }))
  ]);

  const status: string[] = [];
  if ((tursoRes as any)?.ok) status.push('Saved to Turso');
  else status.push('Turso not used');

  if ((pocketBaseRes as any)?.ok) status.push('Saved to PocketBase');
  else status.push('PocketBase not used');

  const html = `
    <p><strong>fib(${safeN})</strong> = ${result}</p>
    <p>${status.join(' • ')}</p>
  `;
  return c.html(html);
});

app.post('/api/visualize/bubble-sort', async (c) => {
  const form = await c.req.parseBody().catch(() => null);
  const nRaw = (form && typeof (form as any).get === 'function') ? (form as any).get('n') : undefined;

  const n = clampInt(nRaw ?? (form as any)?.n, 5, 25, 15);

  // Create a deterministic-ish set of values without requiring a seed.
  const arr: number[] = [];
  for (let i = 0; i < n; i++) {
    const v = 5 + Math.floor(Math.random() * 25); // 5..29
    arr.push(v);
  }

  const payload = generateBubbleSortFrames(arr);
  const json = safeJSONForScript({
    algo: 'bubble-sort',
    n,
    ...payload
  });

  return c.html(
    `<div id="frames-json-root" data-algo="bubble-sort" data-frames='${json}'></div>`
  );
});

app.post('/api/visualize/selection-sort', async (c) => {
  const form = await c.req.parseBody().catch(() => null);
  const nRaw = (form && typeof (form as any).get === 'function') ? (form as any).get('n') : undefined;
  const n = clampInt(nRaw ?? (form as any)?.n, 5, 25, 15);

  const arr: number[] = [];
  for (let i = 0; i < n; i++) arr.push(5 + Math.floor(Math.random() * 25));

  const payload = generateSelectionSortFrames(arr);
  const json = safeJSONForScript({ algo: 'selection-sort', n, ...payload });

  return c.html(`<div id="frames-json-root" data-algo="selection-sort" data-frames='${json}'></div>`);
});

app.post('/api/visualize/insertion-sort', async (c) => {
  const form = await c.req.parseBody().catch(() => null);
  const nRaw = (form && typeof (form as any).get === 'function') ? (form as any).get('n') : undefined;
  const n = clampInt(nRaw ?? (form as any)?.n, 5, 25, 15);

  const arr: number[] = [];
  for (let i = 0; i < n; i++) arr.push(5 + Math.floor(Math.random() * 25));

  const payload = generateInsertionSortFrames(arr);
  const json = safeJSONForScript({ algo: 'insertion-sort', n, ...payload });

  return c.html(`<div id="frames-json-root" data-algo="insertion-sort" data-frames='${json}'></div>`);
});

function generateGraphStructure(nodeCount: number) {
  const nodes: GraphNode[] = [];
  const radius = 120;
  const centerX = 150;
  const centerY = 150;

  // Position nodes in a circle
  for (let i = 0; i < nodeCount; i++) {
    const angle = (i / nodeCount) * 2 * Math.PI;
    const x = centerX + radius * Math.cos(angle);
    const y = centerY + radius * Math.sin(angle);
    nodes.push({ id: i, x, y });
  }

  // Create edges (random connections)
  const edges: GraphEdge[] = [];
  const maxEdgesPerNode = Math.min(3, Math.max(nodeCount - 1, 2));
  const edgesSet = new Set<string>();

  for (let i = 0; i < nodeCount; i++) {
    const connectTo = Math.min(maxEdgesPerNode, nodeCount - 1);
    for (let j = 0; j < connectTo; j++) {
      let target = (i + j + 1) % nodeCount;
      if (target === i) target = (target + 1) % nodeCount;
      
      const edgeKey = [Math.min(i, target), Math.max(i, target)].join('-');
      if (!edgesSet.has(edgeKey)) {
        edgesSet.add(edgeKey);
        edges.push({ from: i, to: target });
      }
    }
  }

  return { nodes, edges };
}

function generateBfsGraphFrames(nodeCount: number) {
  const { nodes, edges } = generateGraphStructure(nodeCount);
  const start = 0;
  const visited = new Set<number>();
  const queue: number[] = [];
  const frames: BFSFrame[] = [];

  const pushFrame = (current?: number) => {
    frames.push({
      nodes,
      edges,
      visited: Array.from(visited),
      queue: [...queue],
      current
    });
  };

  // Initial state
  pushFrame();

  // Add start to queue
  queue.push(start);
  visited.add(start);
  pushFrame(start);

  while (queue.length > 0) {
    const current = queue.shift()!;
    pushFrame(current);

    // Find neighbors
    const neighbors: number[] = [];
    for (const edge of edges) {
      if (edge.from === current && !visited.has(edge.to)) {
        neighbors.push(edge.to);
      } else if (edge.to === current && !visited.has(edge.from)) {
        neighbors.push(edge.from);
      }
    }

    // Add neighbors to queue
    for (const neighbor of neighbors) {
      if (!visited.has(neighbor)) {
        visited.add(neighbor);
        queue.push(neighbor);
        pushFrame(neighbor);
      }
    }
  }

  // Final empty state
  pushFrame();

  return { nodes, edges, frames };
}

function generateDfsGraphFrames(nodeCount: number) {
  const { nodes, edges } = generateGraphStructure(nodeCount);
  const start = 0;
  const visited = new Set<number>();
  const stack: number[] = [];
  const frames: BFSFrame[] = [];

  const pushFrame = (current?: number) => {
    frames.push({
      nodes,
      edges,
      visited: Array.from(visited),
      queue: [...stack], // Reuse queue field for stack display
      current
    });
  };

  // Initial state
  pushFrame();

  // Add start to stack
  stack.push(start);
  pushFrame(start);

  while (stack.length > 0) {
    const current = stack.pop()!;
    
    if (!visited.has(current)) {
      visited.add(current);
      pushFrame(current);

      // Find neighbors and add to stack (in reverse for DFS left-to-right order)
      const neighbors: number[] = [];
      for (const edge of edges) {
        if (edge.from === current && !visited.has(edge.to)) {
          neighbors.push(edge.to);
        } else if (edge.to === current && !visited.has(edge.from)) {
          neighbors.push(edge.from);
        }
      }

      // Add in reverse to maintain order
      for (let i = neighbors.length - 1; i >= 0; i--) {
        if (!visited.has(neighbors[i])) {
          stack.push(neighbors[i]);
          pushFrame(neighbors[i]);
        }
      }
    }
  }

  // Final empty state
  pushFrame();

  return { nodes, edges, frames };
}

function generateBfsPathFrames(w: number, h: number, obstacleDensity: number) {
  const total = w * h;
  const start = 0;
  const goal = total - 1;

  const obstacles = new Set<number>();
  const maxObstacles = Math.floor(total * obstacleDensity);

  // Random obstacles, but never block start/goal.
  while (obstacles.size < maxObstacles) {
    const idx = Math.floor(Math.random() * total);
    if (idx === start || idx === goal) continue;
    obstacles.add(idx);
  }

  const visited = new Set<number>();
  const frontier = new Set<number>();
  const parent = new Map<number, number | undefined>();

  const frames: GraphFrame[] = [];
  const pushFrame = (frame: Omit<GraphFrame, 'visited' | 'frontier'> & { visited?: Set<number>; frontier?: Set<number> }) => {
    frames.push({
      visited: Array.from(frame.visited ?? visited),
      frontier: Array.from(frame.frontier ?? frontier),
      current: frame.current,
      pathPrefix: frame.pathPrefix
    });
  };

  visited.add(start);
  frontier.add(start);
  parent.set(start, undefined);
  pushFrame({ current: start, visited, frontier });

  const q: number[] = [start];
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1]
  ];

  let found = false;

  while (q.length) {
    const current = q.shift() as number;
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

  let path: number[] = [];
  if (found && parent.has(goal)) {
    const rev: number[] = [];
    let cur: number | undefined = goal;
    while (typeof cur === 'number') {
      rev.push(cur);
      cur = parent.get(cur);
    }
    path = rev.reverse();
  }

  // Animate path discovery (if reachable).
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

type TreeNodeData = { id: number; value: number; left?: number; right?: number };
type TreeSnapshotFrame = TreeFrame;

function generateBstInsertFrames(count: number) {
  const inserts: number[] = [];
  const used = new Set<number>();
  while (inserts.length < count) {
    const v = 1 + Math.floor(Math.random() * 99);
    if (used.has(v)) continue;
    used.add(v);
    inserts.push(v);
  }

  const nodes = new Map<number, TreeNodeData>();
  let nextId = 1;
  let rootId: number | undefined = undefined;

  const getInorder = () => {
    const out: number[] = [];
    const visit = (id: number | undefined) => {
      if (id == null) return;
      visit(nodes.get(id)?.left);
      out.push(id);
      visit(nodes.get(id)?.right);
    };
    visit(rootId);
    return out;
  };

  const getDepths = () => {
    const out = new Map<number, number>();
    const visit = (id: number | undefined, depth: number) => {
      if (id == null) return;
      out.set(id, depth);
      visit(nodes.get(id)?.left, depth + 1);
      visit(nodes.get(id)?.right, depth + 1);
    };
    visit(rootId, 0);
    return out;
  };

  const snapshot = (highlightIds: number[], insertedId?: number): TreeSnapshotFrame => {
    const inorder = getInorder();
    const depths = getDepths();
    const xSpacing = 0.95;
    const ySpacing = 0.85;
    const z = 0;

    const nodePositions: TreeNode[] = [];
    const leftEdges: TreeEdge[] = [];

    for (let i = 0; i < inorder.length; i++) {
      const id = inorder[i];
      const node = nodes.get(id)!;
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

  const frames: TreeFrame[] = [];

  // Initial empty tree.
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
    // Walk until we find a null child.
    // Highlight current node each step.
    while (true) {
      frames.push(snapshot([cur]));
      const node = nodes.get(cur)!;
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

app.post('/api/visualize/bfs', async (c) => {
  const form = await c.req.parseBody().catch(() => null);
  const countRaw = (form && typeof (form as any).get === 'function') ? (form as any).get('count') : undefined;
  const count = clampInt(countRaw ?? (form as any)?.count, 5, 10, 7);

  const payload = generateBfsGraphFrames(count);
  const json = safeJSONForScript({ algo: 'bfs', ...payload });
  return c.html(`<div id="frames-json-root" data-algo="bfs" data-frames='${json}'></div>`);
});

app.post('/api/visualize/dfs', async (c) => {
  const form = await c.req.parseBody().catch(() => null);
  const countRaw = (form && typeof (form as any).get === 'function') ? (form as any).get('count') : undefined;
  const count = clampInt(countRaw ?? (form as any)?.count, 5, 10, 7);

  const payload = generateDfsGraphFrames(count);
  const json = safeJSONForScript({ algo: 'dfs', ...payload });
  return c.html(`<div id="frames-json-root" data-algo="dfs" data-frames='${json}'></div>`);
});

app.post('/api/visualize/bfs-path', async (c) => {
  const form = await c.req.parseBody().catch(() => null);
  const wRaw = (form && typeof (form as any).get === 'function') ? (form as any).get('w') : undefined;
  const hRaw = (form && typeof (form as any).get === 'function') ? (form as any).get('h') : undefined;
  const dRaw = (form && typeof (form as any).get === 'function') ? (form as any).get('obstacleDensity') : undefined;

  const w = clampInt(wRaw ?? (form as any)?.w, 5, 12, 10);
  const h = clampInt(hRaw ?? (form as any)?.h, 5, 12, 10);
  const density = (() => {
    const n = typeof dRaw === 'string' ? Number(dRaw) : typeof dRaw === 'number' ? dRaw : Number((form as any)?.obstacleDensity);
    if (!Number.isFinite(n)) return 0.2;
    return Math.max(0, Math.min(0.45, n));
  })();

  const payload = generateBfsPathFrames(w, h, density);
  const json = safeJSONForScript({ algo: 'bfs-path', ...payload });
  return c.html(`<div id="frames-json-root" data-algo="bfs-path" data-frames='${json}'></div>`);
});

app.post('/api/visualize/bst-insert', async (c) => {
  const form = await c.req.parseBody().catch(() => null);
  const countRaw = (form && typeof (form as any).get === 'function') ? (form as any).get('count') : undefined;
  const count = clampInt(countRaw ?? (form as any)?.count, 3, 14, 10);

  const payload = generateBstInsertFrames(count);
  const json = safeJSONForScript({ algo: 'bst-insert', ...payload });
  return c.html(`<div id="frames-json-root" data-algo="bst-insert" data-frames='${json}'></div>`);
});

// Dijkstra's Shortest Path on weighted graph.
type DijkstraFrame = {
  visited: number[];
  frontier: number[];
  current?: number;
  distances: Record<number, number>;
  pathPrefix?: number[];
};

function generateDijkstraFrames(nodeCount: number) {
  const n = nodeCount;
  const { nodes, edges } = generateGraphStructure(n);
  const weightedEdges = edges.map((e) => ({ ...e, weight: 1 + Math.floor(Math.random() * 9) }));

  const adj: Array<Array<{ to: number; weight: number }>> = Array.from({ length: n }, () => []);
  for (const e of weightedEdges) {
    adj[e.from].push({ to: e.to, weight: e.weight });
    adj[e.to].push({ to: e.from, weight: e.weight });
  }

  const start = 0;
  const goal = n - 1;
  const dist = Array.from({ length: n }, () => Number.POSITIVE_INFINITY);
  const parent = Array.from({ length: n }, () => -1);
  const visited = new Set<number>();
  const frontier = new Set<number>([start]);
  const frames: DijkstraFrame[] = [];
  const pq: Array<{ node: number; d: number }> = [{ node: start, d: 0 }];
  dist[start] = 0;

  const pushFrame = (current?: number, pathPrefix?: number[]) => {
    const record: Record<number, number> = {};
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
    const { node: cur } = pq.shift() as { node: number; d: number };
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
        const chain: number[] = [];
        let p = nx.to;
        while (p !== -1) {
          chain.push(p);
          p = parent[p];
        }
        pushFrame(nx.to, chain.reverse());
      }
    }
  }

  const path: number[] = [];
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

app.post('/api/visualize/dijkstra-shortest-path', async (c) => {
  const form = await c.req.parseBody().catch(() => null);
  const countRaw = (form && typeof (form as any).get === 'function') ? ((form as any).get('count') ?? (form as any).get('nodeCount')) : undefined;
  const count = clampInt(countRaw ?? (form as any)?.count ?? (form as any)?.nodeCount, 5, 12, 8);

  const payload = generateDijkstraFrames(count);
  const json = safeJSONForScript({ algo: 'dijkstra-shortest-path', ...payload });
  return c.html(`<div id="frames-json-root" data-algo="dijkstra-shortest-path" data-frames='${json}'></div>`);
});

// Graph DFS (Depth-First Search)
function generateDfsFrames(w: number, h: number, obstacleDensity: number) {
  const total = w * h;
  const start = 0;
  const goal = total - 1;

  const obstacles = new Set<number>();
  const maxObstacles = Math.floor(total * obstacleDensity);
  while (obstacles.size < maxObstacles) {
    const idx = Math.floor(Math.random() * total);
    if (idx === start || idx === goal) continue;
    obstacles.add(idx);
  }

  const visited = new Set<number>();
  const stack: number[] = [];
  const parent = new Map<number, number | undefined>();
  const frames: GraphFrame[] = [];

  const pushFrame = (current?: number) => {
    frames.push({
      visited: Array.from(visited),
      frontier: Array.from(stack),
      current,
      pathPrefix: undefined
    });
  };

  stack.push(start);
  pushFrame();

  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  while (stack.length > 0) {
    const current = stack[stack.length - 1];
    
    if (!visited.has(current)) {
      visited.add(current);
      parent.set(current, current === start ? undefined : parent.get(current));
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

  let path: number[] = [];
  if (visited.has(goal)) {
    const rev: number[] = [];
    let cur: number | undefined = goal;
    while (typeof cur === 'number') {
      rev.push(cur);
      cur = parent.get(cur);
      if (cur === undefined) break;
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

app.post('/api/visualize/graph-dfs', async (c) => {
  const form = await c.req.parseBody().catch(() => null);
  const wRaw = (form && typeof (form as any).get === 'function') ? (form as any).get('w') : undefined;
  const hRaw = (form && typeof (form as any).get === 'function') ? (form as any).get('h') : undefined;
  const dRaw = (form && typeof (form as any).get === 'function') ? (form as any).get('obstacleDensity') : undefined;

  const w = clampInt(wRaw ?? (form as any)?.w, 5, 12, 10);
  const h = clampInt(hRaw ?? (form as any)?.h, 5, 12, 10);
  const density = (() => {
    const n = typeof dRaw === 'string' ? Number(dRaw) : typeof dRaw === 'number' ? dRaw : Number((form as any)?.obstacleDensity);
    if (!Number.isFinite(n)) return 0.2;
    return Math.max(0, Math.min(0.45, n));
  })();

  const payload = generateDfsFrames(w, h, density);
  const json = safeJSONForScript({ algo: 'dfs', ...payload });
  return c.html(`<div id="frames-json-root" data-algo="dfs" data-frames='${json}'></div>`);
});

app.post('/api/visualize/dfs', async (c) => {
  const form = await c.req.parseBody().catch(() => null);
  const wRaw = (form && typeof (form as any).get === 'function') ? (form as any).get('w') : undefined;
  const hRaw = (form && typeof (form as any).get === 'function') ? (form as any).get('h') : undefined;
  const dRaw = (form && typeof (form as any).get === 'function') ? (form as any).get('obstacleDensity') : undefined;

  const w = clampInt(wRaw ?? (form as any)?.w, 5, 12, 10);
  const h = clampInt(hRaw ?? (form as any)?.h, 5, 12, 10);
  const density = (() => {
    const n = typeof dRaw === 'string' ? Number(dRaw) : typeof dRaw === 'number' ? dRaw : Number((form as any)?.obstacleDensity);
    if (!Number.isFinite(n)) return 0.2;
    return Math.max(0, Math.min(0.45, n));
  })();

  const payload = generateDfsFrames(w, h, density);
  const json = safeJSONForScript({ algo: 'dfs', ...payload });
  return c.html(`<div id="frames-json-root" data-algo="dfs" data-frames='${json}'></div>`);
});

// Linked List
type LinkedListNode = { id: number; value: number };
type LinkedListFrame = {
  nodes: LinkedListNode[];
  currentIndex?: number;
  highlightIndices: number[];
};

function generateLinkedListFrames(count: number) {
  const nodes: LinkedListNode[] = [];
  const frames: LinkedListFrame[] = [];

  // Build-only animation: append node by node, then stop.
  for (let i = 0; i < count; i++) {
    const value = 10 + Math.floor(Math.random() * 90);
    nodes.push({ id: i, value });
    frames.push({
      nodes: nodes.map(n => ({ ...n })),
      currentIndex: i,
      highlightIndices: [i]
    });
  }

  // Final stable frame after list creation completes.
  frames.push({
    nodes: nodes.map(n => ({ ...n })),
    currentIndex: nodes.length ? nodes.length - 1 : 0,
    highlightIndices: []
  });

  return { nodes, frames };
}

app.post('/api/visualize/linked-list', async (c) => {
  const form = await c.req.parseBody().catch(() => null);
  const countRaw = (form && typeof (form as any).get === 'function') ? (form as any).get('count') : undefined;
  const count = clampInt(countRaw ?? (form as any)?.count, 3, 12, 8);

  const payload = generateLinkedListFrames(count);
  const json = safeJSONForScript({ algo: 'linked-list', ...payload });
  return c.html(`<div id="frames-json-root" data-algo="linked-list" data-frames='${json}'></div>`);
});

// Queue (FIFO)
type QueueElement = { id: number; value: number };
type QueueFrame = {
  elements: QueueElement[];
  front?: number;
  rear?: number;
  operation?: string;
};

function generateQueueFrames() {
  const frames: QueueFrame[] = [];
  const elements: QueueElement[] = [];
  let nextId = 0;

  // Start empty
  frames.push({ elements: [], operation: 'Queue created (empty)' });

  // Enqueue operations
  for (let i = 0; i < 8; i++) {
    const value = 10 + Math.floor(Math.random() * 90);
    elements.push({ id: nextId++, value });
    frames.push({
      elements: elements.map(e => ({ ...e })),
      rear: elements.length - 1,
      operation: `Enqueue ${value}`
    });
  }

  // Dequeue operations until empty
  while (elements.length > 0) {
    const removed = elements.shift();
    frames.push({
      elements: elements.map(e => ({ ...e })),
      front: 0,
      operation: `Dequeue ${removed?.value}`
    });
  }

  // Final empty state
  frames.push({
    elements: elements.map(e => ({ ...e })),
    operation: 'Queue empty'
  });

  return { elements, frames };
}

app.post('/api/visualize/queue', async (c) => {
  const payload = generateQueueFrames();
  const json = safeJSONForScript({ algo: 'queue', ...payload });
  return c.html(`<div id="frames-json-root" data-algo="queue" data-frames='${json}'></div>`);
});

// Stack (LIFO)
type StackElement = { id: number; value: number };
type StackFrame = {
  elements: StackElement[];
  top?: number;
  operation?: string;
};

function generateStackFrames() {
  const frames: StackFrame[] = [];
  const elements: StackElement[] = [];
  let nextId = 0;

  // Start empty
  frames.push({ elements: [], operation: 'Stack created (empty)' });

  // Push operations
  for (let i = 0; i < 8; i++) {
    const value = 10 + Math.floor(Math.random() * 90);
    elements.push({ id: nextId++, value });
    frames.push({
      elements: elements.map(e => ({ ...e })),
      top: elements.length - 1,
      operation: `Push ${value}`
    });
  }

  // Pop operations until empty
  while (elements.length > 0) {
    const removed = elements.pop();
    frames.push({
      elements: elements.map(e => ({ ...e })),
      top: elements.length - 1,
      operation: `Pop ${removed?.value}`
    });
  }

  // Final empty state
  frames.push({
    elements: elements.map(e => ({ ...e })),
    operation: 'Stack empty'
  });

  return { elements, frames };
}

app.post('/api/visualize/stack', async (c) => {
  const payload = generateStackFrames();
  const json = safeJSONForScript({ algo: 'stack', ...payload });
  return c.html(`<div id="frames-json-root" data-algo="stack" data-frames='${json}'></div>`);
});

