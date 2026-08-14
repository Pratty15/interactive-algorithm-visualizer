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
  comparisons?: number;
  swaps?: number;
  log: string;
};

type SortFrame = BubbleFrame;

type QuickFrame = {
  arr: number[];
  compare?: [number, number];
  swapped?: [number, number];
  pivotIndex?: number;
  range?: [number, number];
  sortedIndices: number[];
  comparisons?: number;
  swaps?: number;
  log: string;
};

type BinarySearchFrame = {
  arr: number[];
  left: number;
  right: number;
  mid: number;
  target: number;
  foundIndex?: number;
  log: string;
};

function clampInt(value: unknown, min: number, max: number, fallback: number) {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.floor(n)));
}

function safeJSONForScript(value: unknown) {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

function parseCustomArray(customInput: unknown, minLength = 5, maxLength = 25, fallbackCount = 15): number[] {
  if (typeof customInput === 'string' && customInput.trim()) {
    const parsed = customInput
      .split(',')
      .map(s => Number(s.trim()))
      .filter(n => Number.isFinite(n) && !Number.isNaN(n));
    if (parsed.length >= minLength) {
      return parsed.slice(0, maxLength);
    }
  }
  
  const arr: number[] = [];
  for (let i = 0; i < fallbackCount; i++) {
    arr.push(5 + Math.floor(Math.random() * 25));
  }
  return arr;
}

function generateBubbleSortFrames(arrInput: number[]) {
  const arr = [...arrInput];
  const n = arr.length;
  const frames: BubbleFrame[] = [];
  const initial = [...arr];
  let comparisons = 0;
  let swaps = 0;

  const pushFrame = (log: string, compare?: [number, number], swapped?: [number, number], sortedIndices?: number[]) => {
    frames.push({
      arr: [...arr],
      compare,
      swapped,
      sortedIndices: sortedIndices ? [...sortedIndices] : [],
      comparisons,
      swaps
    } as any);
    // Add log retroactively
    frames[frames.length - 1].log = log;
  };

  pushFrame(`Initial array: [${arr.join(', ')}]. Ready to start Bubble Sort.`);

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n - 1 - i; j++) {
      const sortedIndices = [];
      for (let k = n - i; k < n; k++) sortedIndices.push(k);

      comparisons++;
      pushFrame(`Comparing elements at index ${j} (${arr[j]}) and index ${j + 1} (${arr[j + 1]})`, [j, j + 1], undefined, sortedIndices);

      if (arr[j] > arr[j + 1]) {
        const tmp = arr[j];
        arr[j] = arr[j + 1];
        arr[j + 1] = tmp;
        swaps++;

        pushFrame(`Swapped index ${j} and ${j + 1} because ${tmp} > ${arr[j]}`, [j, j + 1], [j, j + 1], sortedIndices);
      }
    }
    
    const sortedIndices = [];
    for (let k = n - 1 - i; k < n; k++) sortedIndices.push(k);
    pushFrame(`Index ${n - 1 - i} (${arr[n - 1 - i]}) is now locked in its final sorted position.`, undefined, undefined, sortedIndices);
  }

  pushFrame(`Bubble Sort completed! Final sorted array: [${arr.join(', ')}]`, undefined, undefined, Array.from({length: n}, (_, i) => i));
  return { initial, frames };
}

function generateSelectionSortFrames(arrInput: number[]) {
  const arr = [...arrInput];
  const n = arr.length;
  const frames: SortFrame[] = [];
  const initial = [...arr];
  let comparisons = 0;
  let swaps = 0;

  const pushFrame = (log: string, compare?: [number, number], swapped?: [number, number], sortedIndices?: number[]) => {
    frames.push({
      arr: [...arr],
      compare,
      swapped,
      sortedIndices: sortedIndices ? [...sortedIndices] : [],
      comparisons,
      swaps
    } as any);
    frames[frames.length - 1].log = log;
  };

  const sortedIndicesBase = (endExclusive: number) => {
    const out: number[] = [];
    for (let i = 0; i < endExclusive; i++) out.push(i);
    return out;
  };

  pushFrame(`Initial array: [${arr.join(', ')}]. Ready to start Selection Sort.`);

  for (let i = 0; i < n; i++) {
    let minIdx = i;
    pushFrame(`Set current index ${i} (${arr[i]}) as minimum. Search for smaller element in remaining unsorted portion.`, undefined, undefined, sortedIndicesBase(i));

    for (let j = i + 1; j < n; j++) {
      comparisons++;
      pushFrame(`Compare index ${minIdx} (${arr[minIdx]}) with index ${j} (${arr[j]})`, [minIdx, j], undefined, sortedIndicesBase(i));
      if (arr[j] < arr[minIdx]) {
        minIdx = j;
        pushFrame(`New minimum found! Index ${minIdx} (value: ${arr[minIdx]})`, [minIdx, j], undefined, sortedIndicesBase(i));
      }
    }

    if (minIdx !== i) {
      const tmp = arr[i];
      arr[i] = arr[minIdx];
      arr[minIdx] = tmp;
      swaps++;
      pushFrame(`Swap index ${i} (${tmp}) with minimum at index ${minIdx} (${arr[i]})`, [i, minIdx], [i, minIdx], sortedIndicesBase(i));
    }

    pushFrame(`Index ${i} (${arr[i]}) is now in its sorted position.`, undefined, undefined, sortedIndicesBase(i + 1));
  }

  pushFrame(`Selection Sort completed! Final sorted array: [${arr.join(', ')}]`, undefined, undefined, sortedIndicesBase(n));
  return { initial, frames };
}

function generateInsertionSortFrames(arrInput: number[]) {
  const arr = [...arrInput];
  const n = arr.length;
  const frames: SortFrame[] = [];
  const initial = [...arr];
  let comparisons = 0;
  let swaps = 0;

  const pushFrame = (log: string, compare?: [number, number], swapped?: [number, number], sortedIndices?: number[]) => {
    frames.push({
      arr: [...arr],
      compare,
      swapped,
      sortedIndices: sortedIndices ? [...sortedIndices] : [],
      comparisons,
      swaps
    } as any);
    frames[frames.length - 1].log = log;
  };

  const sortedPrefix = (endExclusive: number) => {
    const out: number[] = [];
    for (let i = 0; i < endExclusive; i++) out.push(i);
    return out;
  };

  pushFrame(`Initial array: [${arr.join(', ')}]. Ready to start Insertion Sort.`);
  pushFrame(`Index 0 (${arr[0]}) is trivially sorted prefix of size 1.`, undefined, undefined, sortedPrefix(1));

  for (let i = 1; i < n; i++) {
    const key = arr[i];
    let j = i - 1;

    pushFrame(`Pick element at index ${i} (value: ${key}) and insert into sorted prefix.`, [j, i], undefined, sortedPrefix(i));

    while (j >= 0 && arr[j] > key) {
      comparisons++;
      arr[j + 1] = arr[j];
      swaps++;
      pushFrame(`Shift element ${arr[j]} from index ${j} to index ${j + 1}`, [j, j + 1], [j, j + 1], sortedPrefix(i));
      j--;
    }
    if (j >= 0) comparisons++; // account for the final, loop-terminating comparison

    arr[j + 1] = key;
    pushFrame(`Placed key value ${key} at index ${j + 1}. Sorted prefix length increased.`, undefined, undefined, sortedPrefix(i + 1));
  }

  pushFrame(`Insertion Sort completed! Final sorted array: [${arr.join(', ')}]`, undefined, undefined, sortedPrefix(n));
  return { initial, frames };
}

function generateQuickSortFrames(arrInput: number[]) {
  const arr = [...arrInput];
  const n = arr.length;
  const frames: QuickFrame[] = [];
  const initial = [...arr];
  const sorted = new Set<number>();
  let comparisons = 0;
  let swaps = 0;

  const pushFrame = (log: string, compare?: [number, number], swapped?: [number, number], pivotIndex?: number, range?: [number, number]) => {
    frames.push({
      arr: [...arr],
      compare,
      swapped,
      pivotIndex,
      range,
      sortedIndices: Array.from(sorted),
      comparisons,
      swaps,
      log
    });
  };

  pushFrame(`Initial array: [${arr.join(', ')}]. Ready to start Quick Sort.`);

  function quickSortSync(low: number, high: number) {
    if (low < high) {
      const pIdx = partitionSync(low, high);
      sorted.add(pIdx);
      pushFrame(`Pivot element ${arr[pIdx]} at index ${pIdx} is now locked in its final sorted position.`, undefined, undefined, pIdx, [low, high]);
      
      quickSortSync(low, pIdx - 1);
      quickSortSync(pIdx + 1, high);
    } else if (low >= 0 && low === high) {
      sorted.add(low);
      pushFrame(`Sub-array element at index ${low} (${arr[low]}) is sorted.`, undefined, undefined, low);
    }
  }

  function partitionSync(low: number, high: number): number {
    const pivot = arr[high];
    pushFrame(`Selected pivot ${pivot} at index ${high} for range [${low}, ${high}].`, undefined, undefined, high, [low, high]);
    
    let i = low - 1;
    for (let j = low; j < high; j++) {
      comparisons++;
      pushFrame(`Comparing index ${j} (${arr[j]}) with pivot ${pivot}`, [j, high], undefined, high, [low, high]);
      if (arr[j] < pivot) {
        i++;
        const tmp = arr[i];
        arr[i] = arr[j];
        arr[j] = tmp;
        swaps++;
        pushFrame(`Swapped index ${i} (${arr[i]}) and index ${j} (${arr[j]}) since ${arr[i]} < pivot ${pivot}`, [i, j], [i, j], high, [low, high]);
      }
    }
    const tmp = arr[i + 1];
    arr[i + 1] = arr[high];
    arr[high] = tmp;
    swaps++;
    pushFrame(`Placed pivot in final place: swap index ${i + 1} (${arr[i + 1]}) and pivot at index ${high} (${arr[high]})`, [i + 1, high], [i + 1, high], i + 1, [low, high]);
    return i + 1;
  }

  quickSortSync(0, n - 1);
  for (let idx = 0; idx < n; idx++) sorted.add(idx);
  pushFrame(`Quick Sort completed! Sorted array: [${arr.join(', ')}]`);

  return { initial, frames };
}

function generateMergeSortFrames(arrInput: number[]) {
  const arr = [...arrInput];
  const n = arr.length;
  const frames: QuickFrame[] = [];
  const initial = [...arr];
  const sortedRanges: Array<[number, number]> = [];
  let comparisons = 0;
  let swaps = 0;

  const currentSortedIndices = () => {
    const set = new Set<number>();
    for (const [lo, hi] of sortedRanges) {
      for (let k = lo; k <= hi; k++) set.add(k);
    }
    return Array.from(set);
  };

  const pushFrame = (log: string, compare?: [number, number], swapped?: [number, number], range?: [number, number]) => {
    frames.push({
      arr: [...arr],
      compare,
      swapped,
      range,
      sortedIndices: currentSortedIndices(),
      comparisons,
      swaps,
      log
    });
  };

  pushFrame(`Initial array: [${arr.join(', ')}]. Ready to start Merge Sort.`);

  function mergeSort(low: number, high: number) {
    if (low >= high) return;
    const mid = Math.floor((low + high) / 2);
    pushFrame(`Divide range [${low}, ${high}] at mid index ${mid} into [${low}, ${mid}] and [${mid + 1}, ${high}].`, undefined, undefined, [low, high]);
    mergeSort(low, mid);
    mergeSort(mid + 1, high);
    merge(low, mid, high);
  }

  function merge(low: number, mid: number, high: number) {
    const left = arr.slice(low, mid + 1);
    const right = arr.slice(mid + 1, high + 1);
    let i = 0;
    let j = 0;
    let k = low;

    pushFrame(`Merging sorted sub-arrays [${left.join(', ')}] and [${right.join(', ')}] for range [${low}, ${high}].`, undefined, undefined, [low, high]);

    while (i < left.length && j < right.length) {
      comparisons++;
      pushFrame(`Compare left value ${left[i]} with right value ${right[j]}.`, [low + i, mid + 1 + j], undefined, [low, high]);
      if (left[i] <= right[j]) {
        arr[k] = left[i];
        i++;
      } else {
        arr[k] = right[j];
        j++;
      }
      swaps++;
      pushFrame(`Placed value ${arr[k]} into index ${k}.`, undefined, [k, k], [low, high]);
      k++;
    }
    while (i < left.length) {
      arr[k] = left[i];
      swaps++;
      pushFrame(`Copy remaining left value ${left[i]} into index ${k}.`, undefined, [k, k], [low, high]);
      i++;
      k++;
    }
    while (j < right.length) {
      arr[k] = right[j];
      swaps++;
      pushFrame(`Copy remaining right value ${right[j]} into index ${k}.`, undefined, [k, k], [low, high]);
      j++;
      k++;
    }

    sortedRanges.push([low, high]);
    pushFrame(`Merged range [${low}, ${high}] is now fully sorted: [${arr.slice(low, high + 1).join(', ')}].`, undefined, undefined, [low, high]);
  }

  mergeSort(0, n - 1);
  sortedRanges.push([0, n - 1]);

  pushFrame(`Merge Sort completed! Final sorted array: [${arr.join(', ')}]`);
  return { initial, frames };
}

function generateHeapSortFrames(arrInput: number[]) {
  const arr = [...arrInput];
  const n = arr.length;
  const frames: SortFrame[] = [];
  const initial = [...arr];
  const sorted = new Set<number>();
  let comparisons = 0;
  let swaps = 0;

  const pushFrame = (log: string, compare?: [number, number], swapped?: [number, number]) => {
    frames.push({
      arr: [...arr],
      compare,
      swapped,
      sortedIndices: Array.from(sorted),
      comparisons,
      swaps,
      log
    } as any);
  };

  pushFrame(`Initial array: [${arr.join(', ')}]. Ready to start Heap Sort. First, build a max-heap.`);

  function siftDown(heapSize: number, root: number) {
    let largest = root;
    while (true) {
      const left = 2 * largest + 1;
      const right = 2 * largest + 2;
      let candidate = largest;

      if (left < heapSize) {
        comparisons++;
        pushFrame(`Compare node at index ${candidate} (${arr[candidate]}) with left child at index ${left} (${arr[left]}).`, [candidate, left]);
        if (arr[left] > arr[candidate]) candidate = left;
      }
      if (right < heapSize) {
        comparisons++;
        pushFrame(`Compare current largest at index ${candidate} (${arr[candidate]}) with right child at index ${right} (${arr[right]}).`, [candidate, right]);
        if (arr[right] > arr[candidate]) candidate = right;
      }

      if (candidate === largest) break;

      const tmp = arr[largest];
      arr[largest] = arr[candidate];
      arr[candidate] = tmp;
      swaps++;
      pushFrame(`Swap index ${largest} and ${candidate} to restore max-heap property.`, [largest, candidate], [largest, candidate]);
      largest = candidate;
    }
  }

  for (let i = Math.floor(n / 2) - 1; i >= 0; i--) {
    siftDown(n, i);
  }
  pushFrame(`Max-heap construction complete: [${arr.join(', ')}]. Largest element is now at the root (index 0).`);

  for (let end = n - 1; end > 0; end--) {
    const tmp = arr[0];
    arr[0] = arr[end];
    arr[end] = tmp;
    swaps++;
    sorted.add(end);
    pushFrame(`Swap root (max value) at index 0 with index ${end}. Value ${arr[end]} is now in its final sorted position.`, [0, end], [0, end]);
    siftDown(end, 0);
  }
  if (n > 0) sorted.add(0);

  pushFrame(`Heap Sort completed! Final sorted array: [${arr.join(', ')}]`);
  return { initial, frames };
}

function generateBinarySearchFrames(arrInput: number[], targetVal: number) {
  const arr = [...arrInput].sort((a, b) => a - b);
  const n = arr.length;
  const frames: BinarySearchFrame[] = [];

  const pushFrame = (left: number, right: number, mid: number, log: string, foundIndex?: number) => {
    frames.push({
      arr: [...arr],
      left,
      right,
      mid,
      target: targetVal,
      foundIndex,
      log
    });
  };

  let left = 0;
  let right = n - 1;
  let found = false;
  let foundIndex = -1;

  pushFrame(left, right, -1, `Starting Binary Search for target value ${targetVal} in sorted array: [${arr.join(', ')}]`);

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

type GraphNode = { id: number; x: number; y: number };
type GraphEdge = { from: number; to: number };
type BFSFrame = {
  nodes: GraphNode[];
  edges: GraphEdge[];
  visited: number[];
  queue: number[];
  current?: number;
  log?: string;
};

type GraphFrame = {
  visited: number[];
  frontier: number[];
  current?: number;
  pathPrefix?: number[];
  log?: string;
};

type TreeNode = { id: number; value: number; x: number; y: number; z: number };
type TreeEdge = { from: number; to: number };
type TreeFrame = {
  nodes: TreeNode[];
  edges: TreeEdge[];
  highlightIds: number[];
  insertedId?: number;
  log?: string;
};

type TreeNodeData = { id: number; value: number; left?: number; right?: number };
type TreeSnapshotFrame = TreeFrame & { log?: string };

function generateGraphStructure(nodeCount: number) {
  const nodes: GraphNode[] = [];
  const radius = 100;
  const centerX = 150;
  const centerY = 150;

  for (let i = 0; i < nodeCount; i++) {
    const angle = (i / nodeCount) * 2 * Math.PI;
    const x = centerX + radius * Math.cos(angle);
    const y = centerY + radius * Math.sin(angle);
    nodes.push({ id: i, x, y });
  }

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

  const pushFrame = (log: string, current?: number) => {
    frames.push({
      nodes,
      edges,
      visited: Array.from(visited),
      queue: [...queue],
      current,
      log
    });
  };

  pushFrame('Initialized Graph representation. Ready to start BFS from start vertex 0.');

  queue.push(start);
  visited.add(start);
  pushFrame(`Add start node ${start} to queue and mark as visited.`, start);

  while (queue.length > 0) {
    const current = queue.shift()!;
    pushFrame(`Dequeue node ${current} for processing.`, current);

    const neighbors: number[] = [];
    for (const edge of edges) {
      if (edge.from === current && !visited.has(edge.to)) {
        neighbors.push(edge.to);
      } else if (edge.to === current && !visited.has(edge.from)) {
        neighbors.push(edge.from);
      }
    }

    pushFrame(`Neighbors of node ${current} not yet visited: [${neighbors.join(', ')}]`, current);

    for (const neighbor of neighbors) {
      if (!visited.has(neighbor)) {
        visited.add(neighbor);
        queue.push(neighbor);
        pushFrame(`Visit neighbor ${neighbor}: add to queue.`, current);
      }
    }
  }

  pushFrame('Queue is empty. BFS Graph traversal completed successfully.');
  return { nodes, edges, frames };
}

function generateDfsGraphFrames(nodeCount: number) {
  const { nodes, edges } = generateGraphStructure(nodeCount);
  const start = 0;
  const visited = new Set<number>();
  const stack: number[] = [];
  const frames: BFSFrame[] = [];

  const pushFrame = (log: string, current?: number) => {
    frames.push({
      nodes,
      edges,
      visited: Array.from(visited),
      queue: [...stack],
      current,
      log
    });
  };

  pushFrame('Initialized Graph representation. Ready to start DFS from vertex 0.');

  stack.push(start);
  pushFrame(`Push start node ${start} onto stack.`, start);

  while (stack.length > 0) {
    const current = stack.pop()!;
    
    if (!visited.has(current)) {
      visited.add(current);
      pushFrame(`Pop node ${current} from stack, process and mark as visited.`, current);

      const neighbors: number[] = [];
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

  pushFrame('Stack is empty. DFS Graph traversal completed successfully.');
  return { nodes, edges, frames };
}

function generateBfsPathFrames(w: number, h: number, obstacleDensity: number) {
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
  const frontier = new Set<number>();
  const parent = new Map<number, number | undefined>();

  const frames: GraphFrame[] = [];
  const pushFrame = (log: string, frame: Omit<GraphFrame, 'visited' | 'frontier' | 'log'> & { visited?: Set<number>; frontier?: Set<number> }) => {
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
  parent.set(start, undefined);
  pushFrame('Mark start node as visited and add to frontier queue.', { current: start, visited, frontier });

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

  if (path.length) {
    for (let i = 0; i < path.length; i++) {
      pushFrame(`Highlighting shortest path trace: [${path.slice(0, i + 1).join(' → ')}]`, { pathPrefix: path.slice(0, i + 1), current: path[i], visited, frontier });
    }
  } else {
    pushFrame('No path possible! Grid is completely blocked.', { current: -1 });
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

function generateAStarFrames(w: number, h: number, obstacleDensity: number) {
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

  const heuristic = (idx: number) => {
    const x = idx % w;
    const y = Math.floor(idx / w);
    const gx = goal % w;
    const gy = Math.floor(goal / w);
    return Math.abs(x - gx) + Math.abs(y - gy);
  };

  const visited = new Set<number>();
  const frontier = new Set<number>();
  const parent = new Map<number, number | undefined>();
  const gScore = new Map<number, number>();

  const frames: GraphFrame[] = [];
  const pushFrame = (log: string, frame: Omit<GraphFrame, 'visited' | 'frontier' | 'log'> & { visited?: Set<number>; frontier?: Set<number> }) => {
    frames.push({
      visited: Array.from(frame.visited ?? visited),
      frontier: Array.from(frame.frontier ?? frontier),
      current: frame.current,
      pathPrefix: frame.pathPrefix,
      log
    });
  };

  pushFrame(`Initial A* Pathfinding grid: start is cell 0, goal is cell ${goal}. Heuristic = Manhattan distance to goal.`, { current: start });

  gScore.set(start, 0);
  frontier.add(start);
  parent.set(start, undefined);
  pushFrame(`Add start node to open set with f = g(0) + h(${heuristic(start)}) = ${heuristic(start)}.`, { current: start, frontier });

  const open: Array<{ node: number; f: number }> = [{ node: start, f: heuristic(start) }];
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1]
  ];

  let found = false;

  while (open.length) {
    open.sort((a, b) => a.f - b.f);
    const { node: current } = open.shift() as { node: number; f: number };
    if (visited.has(current)) continue;

    frontier.delete(current);
    visited.add(current);
    pushFrame(`Pop cell ${current} with lowest f-score from open set. Mark as visited.`, { current, visited, frontier });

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

      const tentativeG = (gScore.get(current) ?? 0) + 1;
      if (tentativeG < (gScore.get(ni) ?? Number.POSITIVE_INFINITY)) {
        gScore.set(ni, tentativeG);
        parent.set(ni, current);
        const f = tentativeG + heuristic(ni);
        open.push({ node: ni, f });
        frontier.add(ni);
        pushFrame(`Relax cell ${ni}: g=${tentativeG}, h=${heuristic(ni)}, f=${f}. Set parent to ${current} and add to open set.`, { current: ni, visited, frontier });
      }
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

  if (path.length) {
    for (let i = 0; i < path.length; i++) {
      pushFrame(`Highlighting optimal path trace: [${path.slice(0, i + 1).join(' → ')}]`, { pathPrefix: path.slice(0, i + 1), current: path[i], visited, frontier });
    }
  } else {
    pushFrame('No path possible! Grid is completely blocked.', { current: -1 });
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

  const snapshot = (highlightIds: number[], log: string, insertedId?: number): TreeSnapshotFrame => {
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
      insertedId,
      log
    };
  };

  const frames: TreeFrame[] = [];
  frames.push({
    nodes: [],
    edges: [],
    highlightIds: [],
    log: `Starting BST Insertion simulation for array sequence: [${inserts.join(', ')}]`
  } as any);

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
      const node = nodes.get(cur)!;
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

type DijkstraFrame = {
  visited: number[];
  frontier: number[];
  current?: number;
  distances: Record<number, number>;
  pathPrefix?: number[];
  log?: string;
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

  const pushFrame = (log: string, current?: number, pathPrefix?: number[]) => {
    const record: Record<number, number> = {};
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

  pushFrame('Initialized Dijkstra algorithm. Starting path search from node 0.');

  while (pq.length) {
    pq.sort((a, b) => a.d - b.d);
    const { node: cur } = pq.shift() as { node: number; d: number };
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
        
        const chain: number[] = [];
        let p = nx.to;
        while (p !== -1) {
          chain.push(p);
          p = parent[p];
        }
        pushFrame(`Relaxation succeeded! Update distance to node ${nx.to} to ${cand}. Path: [${chain.reverse().join(' → ')}]`, nx.to, chain);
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
      pushFrame(`Backtracking final shortest path trace: [${path.slice(0, i + 1).join(' → ')}]`, path[i], path.slice(0, i + 1));
    }
  }

  return { nodes, edges: weightedEdges, start, goal, frames, path, shortestDistance: dist[goal] };
}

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

  const pushFrame = (log: string, current?: number) => {
    frames.push({
      visited: Array.from(visited),
      frontier: Array.from(stack),
      current,
      pathPrefix: undefined,
      log
    });
  };

  pushFrame('Initialized DFS Grid traversal. Start node is 0.');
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

  let path: number[] = [];
  if (visited.has(goal)) {
    const rev: number[] = [];
    let cur: number | undefined = goal;
    while (typeof cur === 'number') {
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
        log: `Final path trace: [${path.slice(0, i + 1).join(' → ')}]`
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

// Linked List
type LinkedListNode = { id: number; value: number };
type LinkedListFrame = {
  nodes: LinkedListNode[];
  currentIndex?: number;
  highlightIndices: number[];
  log?: string;
};

function generateLinkedListFrames(count: number) {
  const nodes: LinkedListNode[] = [];
  const frames: LinkedListFrame[] = [];

  frames.push({
    nodes: [],
    currentIndex: -1,
    highlightIndices: [],
    log: 'Linked List initialized (empty).'
  });

  for (let i = 0; i < count; i++) {
    const value = 10 + Math.floor(Math.random() * 90);
    nodes.push({ id: i, value });
    frames.push({
      nodes: nodes.map(n => ({ ...n })),
      currentIndex: i,
      highlightIndices: [i],
      log: `Create node with value ${value} and append it at the tail index ${i}.`
    });
  }

  frames.push({
    nodes: nodes.map(n => ({ ...n })),
    currentIndex: nodes.length ? nodes.length - 1 : 0,
    highlightIndices: [],
    log: 'Linked list construction completed.'
  });

  return { nodes, frames };
}

// Queue (FIFO)
type QueueElement = { id: number; value: number };
type QueueFrame = {
  elements: QueueElement[];
  front?: number;
  rear?: number;
  operation?: string;
  log?: string;
};

function generateQueueFrames() {
  const frames: QueueFrame[] = [];
  const elements: QueueElement[] = [];
  let nextId = 0;

  frames.push({ elements: [], operation: 'Queue created (empty)', log: 'Initialized Queue. Buffer size: 0.' });

  for (let i = 0; i < 8; i++) {
    const value = 10 + Math.floor(Math.random() * 90);
    elements.push({ id: nextId++, value });
    frames.push({
      elements: elements.map(e => ({ ...e })),
      front: 0,
      rear: elements.length - 1,
      operation: `Enqueue ${value}`,
      log: `Enqueue operation: Insert value ${value} at queue rear index ${elements.length - 1}.`
    });
  }

  while (elements.length > 0) {
    const removed = elements.shift();
    frames.push({
      elements: elements.map(e => ({ ...e })),
      front: 0,
      operation: `Dequeue ${removed?.value}`,
      log: `Dequeue operation: Remove front element ${removed?.value} from queue.`
    });
  }

  frames.push({
    elements: elements.map(e => ({ ...e })),
    operation: 'Queue empty',
    log: 'All queue elements popped. Queue buffer is empty.'
  });

  return { elements, frames };
}

// Stack (LIFO)
type StackElement = { id: number; value: number };
type StackFrame = {
  elements: StackElement[];
  top?: number;
  operation?: string;
  log?: string;
};

function generateStackFrames() {
  const frames: StackFrame[] = [];
  const elements: StackElement[] = [];
  let nextId = 0;

  frames.push({ elements: [], operation: 'Stack created (empty)', log: 'Initialized Stack memory. Capacity: 0.' });

  for (let i = 0; i < 8; i++) {
    const value = 10 + Math.floor(Math.random() * 90);
    elements.push({ id: nextId++, value });
    frames.push({
      elements: elements.map(e => ({ ...e })),
      top: elements.length - 1,
      operation: `Push ${value}`,
      log: `Push operation: Insert value ${value} onto stack index ${elements.length - 1} (new TOP).`
    });
  }

  while (elements.length > 0) {
    const removed = elements.pop();
    frames.push({
      elements: elements.map(e => ({ ...e })),
      top: elements.length - 1,
      operation: `Pop ${removed?.value}`,
      log: `Pop operation: Remove element ${removed?.value} from stack TOP.`
    });
  }

  frames.push({
    elements: elements.map(e => ({ ...e })),
    operation: 'Stack empty',
    log: 'All elements popped from stack. Stack memory empty.'
  });

  return { elements, frames };
}

// API Routes
app.get('/api/health', (c) => {
  return c.json({ ok: true, now: Date.now() });
});

app.post('/api/compute', async (c) => {
  let nRaw: unknown = undefined;
  try {
    const body: any = await c.req.parseBody();
    if (body && typeof body.get === 'function') {
      nRaw = body.get('n');
    } else if (body && typeof body === 'object') {
      nRaw = (body as any).n;
    }
  } catch {
    const text = await c.req.text().catch(() => '');
    const params = new URLSearchParams(text);
    nRaw = params.get('n') ?? undefined;
  }

  const nNum = typeof nRaw === 'string' ? Number(nRaw) : typeof nRaw === 'number' ? nRaw : NaN;
  const n = Number.isFinite(nNum) ? Math.max(0, Math.floor(nNum)) : 10;
  const safeN = Math.min(n, 40);
  const result = fibJS(safeN);

  const [tursoRes, pocketBaseRes] = await Promise.all([
    recordFibRun(safeN, result).catch(() => ({ ok: false })),
    recordPocketBaseRun(safeN, result).catch(() => ({ ok: false }))
  ]);

  const status: string[] = [];
  if ((tursoRes as any)?.ok) status.push('Saved to Turso');
  else status.push('Turso not used');
  if ((pocketBaseRes as any)?.ok) status.push('Saved to PocketBase');
  else status.push('PocketBase not used');

  return c.html(`<p><strong>fib(${safeN})</strong> = ${result}</p><p>${status.join(' • ')}</p>`);
});

app.post('/api/visualize/bubble-sort', async (c) => {
  const form = await c.req.parseBody().catch(() => null);
  const nRaw = (form && typeof (form as any).get === 'function') ? (form as any).get('n') : undefined;
  const customRaw = (form && typeof (form as any).get === 'function') ? (form as any).get('customInput') : undefined;

  const n = clampInt(nRaw ?? (form as any)?.n, 5, 25, 15);
  const customInputVal = customRaw ?? (form as any)?.customInput;
  const arr = parseCustomArray(customInputVal, 5, 25, n);

  const payload = generateBubbleSortFrames(arr);
  const json = safeJSONForScript({ algo: 'bubble-sort', n: arr.length, ...payload });
  return c.html(`<div id="frames-json-root" data-algo="bubble-sort" data-frames='${json}'></div>`);
});

app.post('/api/visualize/selection-sort', async (c) => {
  const form = await c.req.parseBody().catch(() => null);
  const nRaw = (form && typeof (form as any).get === 'function') ? (form as any).get('n') : undefined;
  const customRaw = (form && typeof (form as any).get === 'function') ? (form as any).get('customInput') : undefined;

  const n = clampInt(nRaw ?? (form as any)?.n, 5, 25, 15);
  const customInputVal = customRaw ?? (form as any)?.customInput;
  const arr = parseCustomArray(customInputVal, 5, 25, n);

  const payload = generateSelectionSortFrames(arr);
  const json = safeJSONForScript({ algo: 'selection-sort', n: arr.length, ...payload });
  return c.html(`<div id="frames-json-root" data-algo="selection-sort" data-frames='${json}'></div>`);
});

app.post('/api/visualize/insertion-sort', async (c) => {
  const form = await c.req.parseBody().catch(() => null);
  const nRaw = (form && typeof (form as any).get === 'function') ? (form as any).get('n') : undefined;
  const customRaw = (form && typeof (form as any).get === 'function') ? (form as any).get('customInput') : undefined;

  const n = clampInt(nRaw ?? (form as any)?.n, 5, 25, 15);
  const customInputVal = customRaw ?? (form as any)?.customInput;
  const arr = parseCustomArray(customInputVal, 5, 25, n);

  const payload = generateInsertionSortFrames(arr);
  const json = safeJSONForScript({ algo: 'insertion-sort', n: arr.length, ...payload });
  return c.html(`<div id="frames-json-root" data-algo="insertion-sort" data-frames='${json}'></div>`);
});

app.post('/api/visualize/quick-sort', async (c) => {
  const form = await c.req.parseBody().catch(() => null);
  const nRaw = (form && typeof (form as any).get === 'function') ? (form as any).get('n') : undefined;
  const customRaw = (form && typeof (form as any).get === 'function') ? (form as any).get('customInput') : undefined;

  const n = clampInt(nRaw ?? (form as any)?.n, 5, 25, 15);
  const customInputVal = customRaw ?? (form as any)?.customInput;
  const arr = parseCustomArray(customInputVal, 5, 25, n);

  const payload = generateQuickSortFrames(arr);
  const json = safeJSONForScript({ algo: 'quick-sort', n: arr.length, ...payload });
  return c.html(`<div id="frames-json-root" data-algo="quick-sort" data-frames='${json}'></div>`);
});

app.post('/api/visualize/merge-sort', async (c) => {
  const form = await c.req.parseBody().catch(() => null);
  const nRaw = (form && typeof (form as any).get === 'function') ? (form as any).get('n') : undefined;
  const customRaw = (form && typeof (form as any).get === 'function') ? (form as any).get('customInput') : undefined;

  const n = clampInt(nRaw ?? (form as any)?.n, 5, 25, 15);
  const customInputVal = customRaw ?? (form as any)?.customInput;
  const arr = parseCustomArray(customInputVal, 5, 25, n);

  const payload = generateMergeSortFrames(arr);
  const json = safeJSONForScript({ algo: 'merge-sort', n: arr.length, ...payload });
  return c.html(`<div id="frames-json-root" data-algo="merge-sort" data-frames='${json}'></div>`);
});

app.post('/api/visualize/heap-sort', async (c) => {
  const form = await c.req.parseBody().catch(() => null);
  const nRaw = (form && typeof (form as any).get === 'function') ? (form as any).get('n') : undefined;
  const customRaw = (form && typeof (form as any).get === 'function') ? (form as any).get('customInput') : undefined;

  const n = clampInt(nRaw ?? (form as any)?.n, 5, 25, 15);
  const customInputVal = customRaw ?? (form as any)?.customInput;
  const arr = parseCustomArray(customInputVal, 5, 25, n);

  const payload = generateHeapSortFrames(arr);
  const json = safeJSONForScript({ algo: 'heap-sort', n: arr.length, ...payload });
  return c.html(`<div id="frames-json-root" data-algo="heap-sort" data-frames='${json}'></div>`);
});

app.post('/api/visualize/binary-search', async (c) => {
  const form = await c.req.parseBody().catch(() => null);
  const nRaw = (form && typeof (form as any).get === 'function') ? (form as any).get('n') : undefined;
  const customRaw = (form && typeof (form as any).get === 'function') ? (form as any).get('customInput') : undefined;
  const targetRaw = (form && typeof (form as any).get === 'function') ? (form as any).get('target') : undefined;

  const n = clampInt(nRaw ?? (form as any)?.n, 5, 25, 15);
  const customInputVal = customRaw ?? (form as any)?.customInput;
  const arr = parseCustomArray(customInputVal, 5, 25, n);

  // Parse target to search (defaults to a random value from the array if not specified)
  const targetInputVal = targetRaw ?? (form as any)?.target;
  const target = targetInputVal ? clampInt(targetInputVal, 1, 100, 15) : arr[Math.floor(Math.random() * arr.length)];

  const payload = generateBinarySearchFrames(arr, target);
  const json = safeJSONForScript({ algo: 'binary-search', n: arr.length, ...payload });
  return c.html(`<div id="frames-json-root" data-algo="binary-search" data-frames='${json}'></div>`);
});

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

app.post('/api/visualize/a-star', async (c) => {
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

  const payload = generateAStarFrames(w, h, density);
  const json = safeJSONForScript({ algo: 'a-star', ...payload });
  return c.html(`<div id="frames-json-root" data-algo="a-star" data-frames='${json}'></div>`);
});

app.post('/api/visualize/bst-insert', async (c) => {
  const form = await c.req.parseBody().catch(() => null);
  const countRaw = (form && typeof (form as any).get === 'function') ? (form as any).get('count') : undefined;
  const count = clampInt(countRaw ?? (form as any)?.count, 3, 14, 10);

  const payload = generateBstInsertFrames(count);
  const json = safeJSONForScript({ algo: 'bst-insert', ...payload });
  return c.html(`<div id="frames-json-root" data-algo="bst-insert" data-frames='${json}'></div>`);
});

app.post('/api/visualize/dijkstra-shortest-path', async (c) => {
  const form = await c.req.parseBody().catch(() => null);
  const countRaw = (form && typeof (form as any).get === 'function') ? ((form as any).get('count') ?? (form as any).get('nodeCount')) : undefined;
  const count = clampInt(countRaw ?? (form as any)?.count ?? (form as any)?.nodeCount, 5, 12, 8);

  const payload = generateDijkstraFrames(count);
  const json = safeJSONForScript({ algo: 'dijkstra-shortest-path', ...payload });
  return c.html(`<div id="frames-json-root" data-algo="dijkstra-shortest-path" data-frames='${json}'></div>`);
});

app.post('/api/visualize/graph-bfs', async (c) => {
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
  const json = safeJSONForScript({ algo: 'dfs-path', ...payload });
  return c.html(`<div id="frames-json-root" data-algo="dfs-path" data-frames='${json}'></div>`);
});

app.post('/api/visualize/linked-list', async (c) => {
  const form = await c.req.parseBody().catch(() => null);
  const countRaw = (form && typeof (form as any).get === 'function') ? (form as any).get('count') : undefined;
  const count = clampInt(countRaw ?? (form as any)?.count, 3, 12, 8);

  const payload = generateLinkedListFrames(count);
  const json = safeJSONForScript({ algo: 'linked-list', ...payload });
  return c.html(`<div id="frames-json-root" data-algo="linked-list" data-frames='${json}'></div>`);
});

app.post('/api/visualize/queue', async (c) => {
  const payload = generateQueueFrames();
  const json = safeJSONForScript({ algo: 'queue', ...payload });
  return c.html(`<div id="frames-json-root" data-algo="queue" data-frames='${json}'></div>`);
});

app.post('/api/visualize/stack', async (c) => {
  const payload = generateStackFrames();
  const json = safeJSONForScript({ algo: 'stack', ...payload });
  return c.html(`<div id="frames-json-root" data-algo="stack" data-frames='${json}'></div>`);
});
