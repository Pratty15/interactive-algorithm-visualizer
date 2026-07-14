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
function parseCustomArray(customInput, minLength = 5, maxLength = 25, fallbackCount = 15) {
  if (typeof customInput === "string" && customInput.trim()) {
    const parsed = customInput.split(",").map((s) => Number(s.trim())).filter((n) => Number.isFinite(n) && !Number.isNaN(n));
    if (parsed.length >= minLength) {
      return parsed.slice(0, maxLength);
    }
  }
  const arr = [];
  for (let i = 0; i < fallbackCount; i++) {
    arr.push(5 + Math.floor(Math.random() * 25));
  }
  return arr;
}
function generateBubbleSortFrames(arrInput) {
  const arr = [...arrInput];
  const n = arr.length;
  const frames = [];
  const initial = [...arr];
  const pushFrame = (log, compare, swapped, sortedIndices) => {
    frames.push({
      arr: [...arr],
      compare,
      swapped,
      sortedIndices: sortedIndices ? [...sortedIndices] : []
    });
    frames[frames.length - 1].log = log;
  };
  pushFrame(`Initial array: [${arr.join(", ")}]. Ready to start Bubble Sort.`);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n - 1 - i; j++) {
      const sortedIndices2 = [];
      for (let k = n - i; k < n; k++) sortedIndices2.push(k);
      pushFrame(`Comparing elements at index ${j} (${arr[j]}) and index ${j + 1} (${arr[j + 1]})`, [j, j + 1], void 0, sortedIndices2);
      if (arr[j] > arr[j + 1]) {
        const tmp = arr[j];
        arr[j] = arr[j + 1];
        arr[j + 1] = tmp;
        pushFrame(`Swapped index ${j} and ${j + 1} because ${tmp} > ${arr[j]}`, [j, j + 1], [j, j + 1], sortedIndices2);
      }
    }
    const sortedIndices = [];
    for (let k = n - 1 - i; k < n; k++) sortedIndices.push(k);
    pushFrame(`Index ${n - 1 - i} (${arr[n - 1 - i]}) is now locked in its final sorted position.`, void 0, void 0, sortedIndices);
  }
  pushFrame(`Bubble Sort completed! Final sorted array: [${arr.join(", ")}]`, void 0, void 0, Array.from({ length: n }, (_, i) => i));
  return { initial, frames };
}
function generateSelectionSortFrames(arrInput) {
  const arr = [...arrInput];
  const n = arr.length;
  const frames = [];
  const initial = [...arr];
  const pushFrame = (log, compare, swapped, sortedIndices) => {
    frames.push({
      arr: [...arr],
      compare,
      swapped,
      sortedIndices: sortedIndices ? [...sortedIndices] : []
    });
    frames[frames.length - 1].log = log;
  };
  const sortedIndicesBase = (endExclusive) => {
    const out = [];
    for (let i = 0; i < endExclusive; i++) out.push(i);
    return out;
  };
  pushFrame(`Initial array: [${arr.join(", ")}]. Ready to start Selection Sort.`);
  for (let i = 0; i < n; i++) {
    let minIdx = i;
    pushFrame(`Set current index ${i} (${arr[i]}) as minimum. Search for smaller element in remaining unsorted portion.`, void 0, void 0, sortedIndicesBase(i));
    for (let j = i + 1; j < n; j++) {
      pushFrame(`Compare index ${minIdx} (${arr[minIdx]}) with index ${j} (${arr[j]})`, [minIdx, j], void 0, sortedIndicesBase(i));
      if (arr[j] < arr[minIdx]) {
        minIdx = j;
        pushFrame(`New minimum found! Index ${minIdx} (value: ${arr[minIdx]})`, [minIdx, j], void 0, sortedIndicesBase(i));
      }
    }
    if (minIdx !== i) {
      const tmp = arr[i];
      arr[i] = arr[minIdx];
      arr[minIdx] = tmp;
      pushFrame(`Swap index ${i} (${tmp}) with minimum at index ${minIdx} (${arr[i]})`, [i, minIdx], [i, minIdx], sortedIndicesBase(i));
    }
    pushFrame(`Index ${i} (${arr[i]}) is now in its sorted position.`, void 0, void 0, sortedIndicesBase(i + 1));
  }
  pushFrame(`Selection Sort completed! Final sorted array: [${arr.join(", ")}]`, void 0, void 0, sortedIndicesBase(n));
  return { initial, frames };
}
function generateInsertionSortFrames(arrInput) {
  const arr = [...arrInput];
  const n = arr.length;
  const frames = [];
  const initial = [...arr];
  const pushFrame = (log, compare, swapped, sortedIndices) => {
    frames.push({
      arr: [...arr],
      compare,
      swapped,
      sortedIndices: sortedIndices ? [...sortedIndices] : []
    });
    frames[frames.length - 1].log = log;
  };
  const sortedPrefix = (endExclusive) => {
    const out = [];
    for (let i = 0; i < endExclusive; i++) out.push(i);
    return out;
  };
  pushFrame(`Initial array: [${arr.join(", ")}]. Ready to start Insertion Sort.`);
  pushFrame(`Index 0 (${arr[0]}) is trivially sorted prefix of size 1.`, void 0, void 0, sortedPrefix(1));
  for (let i = 1; i < n; i++) {
    const key = arr[i];
    let j = i - 1;
    pushFrame(`Pick element at index ${i} (value: ${key}) and insert into sorted prefix.`, [j, i], void 0, sortedPrefix(i));
    while (j >= 0 && arr[j] > key) {
      arr[j + 1] = arr[j];
      pushFrame(`Shift element ${arr[j]} from index ${j} to index ${j + 1}`, [j, j + 1], [j, j + 1], sortedPrefix(i));
      j--;
    }
    arr[j + 1] = key;
    pushFrame(`Placed key value ${key} at index ${j + 1}. Sorted prefix length increased.`, void 0, void 0, sortedPrefix(i + 1));
  }
  pushFrame(`Insertion Sort completed! Final sorted array: [${arr.join(", ")}]`, void 0, void 0, sortedPrefix(n));
  return { initial, frames };
}
function generateQuickSortFrames(arrInput) {
  const arr = [...arrInput];
  const n = arr.length;
  const frames = [];
  const initial = [...arr];
  const sorted = /* @__PURE__ */ new Set();
  const pushFrame = (log, compare, swapped, pivotIndex, range) => {
    frames.push({
      arr: [...arr],
      compare,
      swapped,
      pivotIndex,
      range,
      sortedIndices: Array.from(sorted),
      log
    });
  };
  pushFrame(`Initial array: [${arr.join(", ")}]. Ready to start Quick Sort.`);
  function quickSortSync(low, high) {
    if (low < high) {
      const pIdx = partitionSync(low, high);
      sorted.add(pIdx);
      pushFrame(`Pivot element ${arr[pIdx]} at index ${pIdx} is now locked in its final sorted position.`, void 0, void 0, pIdx, [low, high]);
      quickSortSync(low, pIdx - 1);
      quickSortSync(pIdx + 1, high);
    } else if (low >= 0 && low === high) {
      sorted.add(low);
      pushFrame(`Sub-array element at index ${low} (${arr[low]}) is sorted.`, void 0, void 0, low);
    }
  }
  function partitionSync(low, high) {
    const pivot = arr[high];
    pushFrame(`Selected pivot ${pivot} at index ${high} for range [${low}, ${high}].`, void 0, void 0, high, [low, high]);
    let i = low - 1;
    for (let j = low; j < high; j++) {
      pushFrame(`Comparing index ${j} (${arr[j]}) with pivot ${pivot}`, [j, high], void 0, high, [low, high]);
      if (arr[j] < pivot) {
        i++;
        const tmp2 = arr[i];
        arr[i] = arr[j];
        arr[j] = tmp2;
        pushFrame(`Swapped index ${i} (${arr[i]}) and index ${j} (${arr[j]}) since ${arr[i]} < pivot ${pivot}`, [i, j], [i, j], high, [low, high]);
      }
    }
    const tmp = arr[i + 1];
    arr[i + 1] = arr[high];
    arr[high] = tmp;
    pushFrame(`Placed pivot in final place: swap index ${i + 1} (${arr[i + 1]}) and pivot at index ${high} (${arr[high]})`, [i + 1, high], [i + 1, high], i + 1, [low, high]);
    return i + 1;
  }
  quickSortSync(0, n - 1);
  for (let idx = 0; idx < n; idx++) sorted.add(idx);
  pushFrame(`Quick Sort completed! Sorted array: [${arr.join(", ")}]`);
  return { initial, frames };
}
function generateBinarySearchFrames(arrInput, targetVal) {
  const arr = [...arrInput].sort((a, b) => a - b);
  const n = arr.length;
  const frames = [];
  const pushFrame = (left2, right2, mid, log, foundIndex2) => {
    frames.push({
      arr: [...arr],
      left: left2,
      right: right2,
      mid,
      target: targetVal,
      foundIndex: foundIndex2,
      log
    });
  };
  let left = 0;
  let right = n - 1;
  let found = false;
  let foundIndex = -1;
  pushFrame(left, right, -1, `Starting Binary Search for target value ${targetVal} in sorted array: [${arr.join(", ")}]`);
  while (left <= right) {
    const mid = Math.floor((left + right) / 2);
    pushFrame(left, right, mid, `Evaluate mid point: mid = Math.floor((${left} + ${right}) / 2) = ${mid} (value: ${arr[mid]})`);
    if (arr[mid] === targetVal) {
      found = true;
      foundIndex = mid;
      pushFrame(left, right, mid, `Found target value ${targetVal} at index ${mid}!`, mid);
      break;
    } else if (arr[mid] < targetVal) {
      pushFrame(left, right, mid, `Value at mid (${arr[mid]}) < target (${targetVal}). Discard left half. Move left to ${mid + 1}`);
      left = mid + 1;
    } else {
      pushFrame(left, right, mid, `Value at mid (${arr[mid]}) > target (${targetVal}). Discard right half. Move right to ${mid - 1}`);
      right = mid - 1;
    }
  }
  if (!found) {
    pushFrame(left, right, -1, `Target value ${targetVal} not found in the array! Search range exhausted.`);
  }
  return { arr, target: targetVal, frames, foundIndex };
}
function generateGraphStructure(nodeCount) {
  const nodes = [];
  const radius = 100;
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
  const pushFrame = (log, current) => {
    frames.push({
      nodes,
      edges,
      visited: Array.from(visited),
      queue: [...queue],
      current,
      log
    });
  };
  pushFrame("Initialized Graph representation. Ready to start BFS from start vertex 0.");
  queue.push(start);
  visited.add(start);
  pushFrame(`Add start node ${start} to queue and mark as visited.`, start);
  while (queue.length > 0) {
    const current = queue.shift();
    pushFrame(`Dequeue node ${current} for processing.`, current);
    const neighbors = [];
    for (const edge of edges) {
      if (edge.from === current && !visited.has(edge.to)) {
        neighbors.push(edge.to);
      } else if (edge.to === current && !visited.has(edge.from)) {
        neighbors.push(edge.from);
      }
    }
    pushFrame(`Neighbors of node ${current} not yet visited: [${neighbors.join(", ")}]`, current);
    for (const neighbor of neighbors) {
      if (!visited.has(neighbor)) {
        visited.add(neighbor);
        queue.push(neighbor);
        pushFrame(`Visit neighbor ${neighbor}: add to queue.`, current);
      }
    }
  }
  pushFrame("Queue is empty. BFS Graph traversal completed successfully.");
  return { nodes, edges, frames };
}
function generateDfsGraphFrames(nodeCount) {
  const { nodes, edges } = generateGraphStructure(nodeCount);
  const start = 0;
  const visited = /* @__PURE__ */ new Set();
  const stack = [];
  const frames = [];
  const pushFrame = (log, current) => {
    frames.push({
      nodes,
      edges,
      visited: Array.from(visited),
      queue: [...stack],
      current,
      log
    });
  };
  pushFrame("Initialized Graph representation. Ready to start DFS from vertex 0.");
  stack.push(start);
  pushFrame(`Push start node ${start} onto stack.`, start);
  while (stack.length > 0) {
    const current = stack.pop();
    if (!visited.has(current)) {
      visited.add(current);
      pushFrame(`Pop node ${current} from stack, process and mark as visited.`, current);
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
          pushFrame(`Push neighbor ${neighbors[i]} onto stack.`, current);
        }
      }
    } else {
      pushFrame(`Node ${current} already visited. Skip.`, current);
    }
  }
  pushFrame("Stack is empty. DFS Graph traversal completed successfully.");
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
  const pushFrame = (log, frame) => {
    frames.push({
      visited: Array.from(frame.visited ?? visited),
      frontier: Array.from(frame.frontier ?? frontier),
      current: frame.current,
      pathPrefix: frame.pathPrefix,
      log
    });
  };
  pushFrame(`Initial BFS Path grid: start is cell 0, goal is cell ${goal}. Obstacles generated.`, { current: start });
  visited.add(start);
  frontier.add(start);
  parent.set(start, void 0);
  pushFrame("Mark start node as visited and add to frontier queue.", { current: start, visited, frontier });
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
    pushFrame(`Dequeue cell ${current} for neighborhood exploration.`, { current, visited, frontier });
    if (current === goal) {
      found = true;
      pushFrame(`Goal cell ${goal} reached! Path tracing begins.`, { current, visited, frontier });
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
      pushFrame(`Visit adjacent grid cell ${ni}: set parent to ${current} and queue it.`, { current: ni, visited, frontier });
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
      pushFrame(`Highlighting shortest path trace: [${path.slice(0, i + 1).join(" → ")}]`, { pathPrefix: path.slice(0, i + 1), current: path[i], visited, frontier });
    }
  } else {
    pushFrame("No path possible! Grid is completely blocked.", { current: -1 });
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
  const snapshot = (highlightIds, log, insertedId) => {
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
      insertedId,
      log
    };
  };
  const frames = [];
  frames.push({
    nodes: [],
    edges: [],
    highlightIds: [],
    log: `Starting BST Insertion simulation for array sequence: [${inserts.join(", ")}]`
  });
  for (const v of inserts) {
    if (rootId == null) {
      const id = nextId++;
      nodes.set(id, { id, value: v });
      rootId = id;
      frames.push(snapshot([id], `Tree is empty. Inserting value ${v} as Root node of the tree.`, id));
      continue;
    }
    let cur = rootId;
    while (true) {
      const node = nodes.get(cur);
      frames.push(snapshot([cur], `Compare insertion value ${v} with current node ${node.value}.`));
      if (v < node.value) {
        if (node.left == null) {
          const id = nextId++;
          nodes.set(id, { id, value: v });
          node.left = id;
          frames.push(snapshot([id, cur], `Insert ${v} as Left child of parent node ${node.value} (${v} < ${node.value}).`, id));
          break;
        }
        cur = node.left;
      } else {
        if (node.right == null) {
          const id = nextId++;
          nodes.set(id, { id, value: v });
          node.right = id;
          frames.push(snapshot([id, cur], `Insert ${v} as Right child of parent node ${node.value} (${v} > ${node.value}).`, id));
          break;
        }
        cur = node.right;
      }
    }
  }
  return { inserts, frames };
}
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
  const pushFrame = (log, current, pathPrefix) => {
    const record = {};
    for (let i = 0; i < n; i++) record[i] = dist[i];
    frames.push({
      visited: Array.from(visited),
      frontier: Array.from(frontier),
      current,
      distances: record,
      pathPrefix,
      log
    });
  };
  pushFrame("Initialized Dijkstra algorithm. Starting path search from node 0.");
  while (pq.length) {
    pq.sort((a, b) => a.d - b.d);
    const { node: cur } = pq.shift();
    if (visited.has(cur)) continue;
    visited.add(cur);
    frontier.delete(cur);
    pushFrame(`Extract node ${cur} with minimum distance from Priority Queue. Mark as visited.`, cur);
    if (cur === goal) {
      pushFrame(`Goal node ${goal} extracted! Shortest path search complete.`, cur);
      break;
    }
    for (const nx of adj[cur]) {
      if (visited.has(nx.to)) continue;
      const cand = dist[cur] + nx.weight;
      pushFrame(`Relax edge from ${cur} to neighbor ${nx.to}: check if ${dist[cur]} + weight ${nx.weight} = ${cand} < current distance ${dist[nx.to]}`, cur);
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
        pushFrame(`Relaxation succeeded! Update distance to node ${nx.to} to ${cand}. Path: [${chain.reverse().join(" → ")}]`, nx.to, chain);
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
      pushFrame(`Backtracking final shortest path trace: [${path.slice(0, i + 1).join(" → ")}]`, path[i], path.slice(0, i + 1));
    }
  }
  return { nodes, edges: weightedEdges, start, goal, frames, path, shortestDistance: dist[goal] };
}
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
  const pushFrame = (log, current) => {
    frames.push({
      visited: Array.from(visited),
      frontier: Array.from(stack),
      current,
      pathPrefix: void 0,
      log
    });
  };
  pushFrame("Initialized DFS Grid traversal. Start node is 0.");
  stack.push(start);
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  while (stack.length > 0) {
    const current = stack[stack.length - 1];
    if (!visited.has(current)) {
      visited.add(current);
      pushFrame(`Visit cell ${current} from stack.`, current);
      if (current === goal) {
        pushFrame(`Goal cell ${goal} reached! Path tracing completed.`, current);
        break;
      }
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
            pushFrame(`Push unvisited neighbor cell ${ni} onto traversal stack.`, current);
          }
        }
      }
    } else {
      stack.pop();
      pushFrame(`Backtracking: pop cell ${current} since it was already visited.`, current);
    }
  }
  let path = [];
  if (visited.has(goal)) {
    const rev = [];
    let cur = goal;
    while (typeof cur === "number") {
      rev.push(cur);
      cur = parent.get(cur);
    }
    path = rev.reverse();
    for (let i = 0; i < path.length; i++) {
      frames.push({
        visited: Array.from(visited),
        frontier: [],
        current: path[i],
        pathPrefix: path.slice(0, i + 1),
        log: `Final path trace: [${path.slice(0, i + 1).join(" → ")}]`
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
function generateLinkedListFrames(count) {
  const nodes = [];
  const frames = [];
  frames.push({
    nodes: [],
    currentIndex: -1,
    highlightIndices: [],
    log: "Linked List initialized (empty)."
  });
  for (let i = 0; i < count; i++) {
    const value = 10 + Math.floor(Math.random() * 90);
    nodes.push({ id: i, value });
    frames.push({
      nodes: nodes.map((n) => ({ ...n })),
      currentIndex: i,
      highlightIndices: [i],
      log: `Create node with value ${value} and append it at the tail index ${i}.`
    });
  }
  frames.push({
    nodes: nodes.map((n) => ({ ...n })),
    currentIndex: nodes.length ? nodes.length - 1 : 0,
    highlightIndices: [],
    log: "Linked list construction completed."
  });
  return { nodes, frames };
}
function generateQueueFrames() {
  const frames = [];
  const elements = [];
  let nextId = 0;
  frames.push({ elements: [], operation: "Queue created (empty)", log: "Initialized Queue. Buffer size: 0." });
  for (let i = 0; i < 8; i++) {
    const value = 10 + Math.floor(Math.random() * 90);
    elements.push({ id: nextId++, value });
    frames.push({
      elements: elements.map((e) => ({ ...e })),
      rear: elements.length - 1,
      operation: `Enqueue ${value}`,
      log: `Enqueue operation: Insert value ${value} at queue rear index ${elements.length - 1}.`
    });
  }
  while (elements.length > 0) {
    const removed = elements.shift();
    frames.push({
      elements: elements.map((e) => ({ ...e })),
      front: 0,
      operation: `Dequeue ${removed?.value}`,
      log: `Dequeue operation: Remove front element ${removed?.value} from queue.`
    });
  }
  frames.push({
    elements: elements.map((e) => ({ ...e })),
    operation: "Queue empty",
    log: "All queue elements popped. Queue buffer is empty."
  });
  return { elements, frames };
}
function generateStackFrames() {
  const frames = [];
  const elements = [];
  let nextId = 0;
  frames.push({ elements: [], operation: "Stack created (empty)", log: "Initialized Stack memory. Capacity: 0." });
  for (let i = 0; i < 8; i++) {
    const value = 10 + Math.floor(Math.random() * 90);
    elements.push({ id: nextId++, value });
    frames.push({
      elements: elements.map((e) => ({ ...e })),
      top: elements.length - 1,
      operation: `Push ${value}`,
      log: `Push operation: Insert value ${value} onto stack index ${elements.length - 1} (new TOP).`
    });
  }
  while (elements.length > 0) {
    const removed = elements.pop();
    frames.push({
      elements: elements.map((e) => ({ ...e })),
      top: elements.length - 1,
      operation: `Pop ${removed?.value}`,
      log: `Pop operation: Remove element ${removed?.value} from stack TOP.`
    });
  }
  frames.push({
    elements: elements.map((e) => ({ ...e })),
    operation: "Stack empty",
    log: "All elements popped from stack. Stack memory empty."
  });
  return { elements, frames };
}
app.get("/api/health", (c) => {
  return c.json({ ok: true, now: Date.now() });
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
    recordFibRun$1(safeN, result).catch(() => ({ ok: false })),
    recordFibRun(safeN, result).catch(() => ({ ok: false }))
  ]);
  const status = [];
  if (tursoRes?.ok) status.push("Saved to Turso");
  else status.push("Turso not used");
  if (pocketBaseRes?.ok) status.push("Saved to PocketBase");
  else status.push("PocketBase not used");
  return c.html(`<p><strong>fib(${safeN})</strong> = ${result}</p><p>${status.join(" • ")}</p>`);
});
app.post("/api/visualize/bubble-sort", async (c) => {
  const form = await c.req.parseBody().catch(() => null);
  const nRaw = form && typeof form.get === "function" ? form.get("n") : void 0;
  const customRaw = form && typeof form.get === "function" ? form.get("customInput") : void 0;
  const n = clampInt(nRaw ?? form?.n, 5, 25, 15);
  const customInputVal = customRaw ?? form?.customInput;
  const arr = parseCustomArray(customInputVal, 5, 25, n);
  const payload = generateBubbleSortFrames(arr);
  const json = safeJSONForScript({ algo: "bubble-sort", n: arr.length, ...payload });
  return c.html(`<div id="frames-json-root" data-algo="bubble-sort" data-frames='${json}'></div>`);
});
app.post("/api/visualize/selection-sort", async (c) => {
  const form = await c.req.parseBody().catch(() => null);
  const nRaw = form && typeof form.get === "function" ? form.get("n") : void 0;
  const customRaw = form && typeof form.get === "function" ? form.get("customInput") : void 0;
  const n = clampInt(nRaw ?? form?.n, 5, 25, 15);
  const customInputVal = customRaw ?? form?.customInput;
  const arr = parseCustomArray(customInputVal, 5, 25, n);
  const payload = generateSelectionSortFrames(arr);
  const json = safeJSONForScript({ algo: "selection-sort", n: arr.length, ...payload });
  return c.html(`<div id="frames-json-root" data-algo="selection-sort" data-frames='${json}'></div>`);
});
app.post("/api/visualize/insertion-sort", async (c) => {
  const form = await c.req.parseBody().catch(() => null);
  const nRaw = form && typeof form.get === "function" ? form.get("n") : void 0;
  const customRaw = form && typeof form.get === "function" ? form.get("customInput") : void 0;
  const n = clampInt(nRaw ?? form?.n, 5, 25, 15);
  const customInputVal = customRaw ?? form?.customInput;
  const arr = parseCustomArray(customInputVal, 5, 25, n);
  const payload = generateInsertionSortFrames(arr);
  const json = safeJSONForScript({ algo: "insertion-sort", n: arr.length, ...payload });
  return c.html(`<div id="frames-json-root" data-algo="insertion-sort" data-frames='${json}'></div>`);
});
app.post("/api/visualize/quick-sort", async (c) => {
  const form = await c.req.parseBody().catch(() => null);
  const nRaw = form && typeof form.get === "function" ? form.get("n") : void 0;
  const customRaw = form && typeof form.get === "function" ? form.get("customInput") : void 0;
  const n = clampInt(nRaw ?? form?.n, 5, 25, 15);
  const customInputVal = customRaw ?? form?.customInput;
  const arr = parseCustomArray(customInputVal, 5, 25, n);
  const payload = generateQuickSortFrames(arr);
  const json = safeJSONForScript({ algo: "quick-sort", n: arr.length, ...payload });
  return c.html(`<div id="frames-json-root" data-algo="quick-sort" data-frames='${json}'></div>`);
});
app.post("/api/visualize/binary-search", async (c) => {
  const form = await c.req.parseBody().catch(() => null);
  const nRaw = form && typeof form.get === "function" ? form.get("n") : void 0;
  const customRaw = form && typeof form.get === "function" ? form.get("customInput") : void 0;
  const targetRaw = form && typeof form.get === "function" ? form.get("target") : void 0;
  const n = clampInt(nRaw ?? form?.n, 5, 25, 15);
  const customInputVal = customRaw ?? form?.customInput;
  const arr = parseCustomArray(customInputVal, 5, 25, n);
  const target = targetRaw ? clampInt(targetRaw, 1, 100, 15) : arr[Math.floor(Math.random() * arr.length)];
  const payload = generateBinarySearchFrames(arr, target);
  const json = safeJSONForScript({ algo: "binary-search", n: arr.length, ...payload });
  return c.html(`<div id="frames-json-root" data-algo="binary-search" data-frames='${json}'></div>`);
});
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
app.post("/api/visualize/dijkstra-shortest-path", async (c) => {
  const form = await c.req.parseBody().catch(() => null);
  const countRaw = form && typeof form.get === "function" ? form.get("count") ?? form.get("nodeCount") : void 0;
  const count = clampInt(countRaw ?? form?.count ?? form?.nodeCount, 5, 12, 8);
  const payload = generateDijkstraFrames(count);
  const json = safeJSONForScript({ algo: "dijkstra-shortest-path", ...payload });
  return c.html(`<div id="frames-json-root" data-algo="dijkstra-shortest-path" data-frames='${json}'></div>`);
});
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
app.post("/api/visualize/linked-list", async (c) => {
  const form = await c.req.parseBody().catch(() => null);
  const countRaw = form && typeof form.get === "function" ? form.get("count") : void 0;
  const count = clampInt(countRaw ?? form?.count, 3, 12, 8);
  const payload = generateLinkedListFrames(count);
  const json = safeJSONForScript({ algo: "linked-list", ...payload });
  return c.html(`<div id="frames-json-root" data-algo="linked-list" data-frames='${json}'></div>`);
});
app.post("/api/visualize/queue", async (c) => {
  const payload = generateQueueFrames();
  const json = safeJSONForScript({ algo: "queue", ...payload });
  return c.html(`<div id="frames-json-root" data-algo="queue" data-frames='${json}'></div>`);
});
app.post("/api/visualize/stack", async (c) => {
  const payload = generateStackFrames();
  const json = safeJSONForScript({ algo: "stack", ...payload });
  return c.html(`<div id="frames-json-root" data-algo="stack" data-frames='${json}'></div>`);
});

export { app as a };
