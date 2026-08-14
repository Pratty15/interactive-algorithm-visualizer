import { app } from '../app';

const BASE_URL = 'http://localhost';

export interface VisualizeResult<T = any> {
  status: number;
  html: string;
  payload: T;
}

/**
 * POSTs form-urlencoded params to a `/api/visualize/*` route on the Hono app
 * and extracts the JSON payload embedded in the `data-frames` attribute of
 * the returned HTML fragment.
 *
 * IMPORTANT: Hono's `c.req.parseBody()` for `application/x-www-form-urlencoded`
 * bodies always returns a plain JS object (never something with a `.get()`
 * method), so bodies must be sent as `application/x-www-form-urlencoded` via
 * `URLSearchParams` (not `FormData`) for the app's route handlers to read them.
 */
export async function postVisualize<T = any>(
  path: string,
  params: Record<string, string | number> = {}
): Promise<VisualizeResult<T>> {
  const body = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    body.set(key, String(value));
  }

  const request = new Request(`${BASE_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString()
  });

  const res = await app.fetch(request);
  const html = await res.text();
  const match = html.match(/data-frames='(.*)'/);
  if (!match) {
    throw new Error(`No data-frames attribute found in response from ${path}:\n${html.slice(0, 500)}`);
  }

  return {
    status: res.status,
    html,
    payload: JSON.parse(match[1]) as T
  };
}

export function isSortedAscending(arr: number[]): boolean {
  for (let i = 1; i < arr.length; i++) {
    if (arr[i - 1] > arr[i]) return false;
  }
  return true;
}

export function cellToXY(index: number, w: number): { x: number; y: number } {
  return { x: index % w, y: Math.floor(index / w) };
}

/** Two grid cell indices are orthogonally adjacent iff they differ by exactly 1 in x or y (not both). */
export function isOrthogonallyAdjacent(w: number, a: number, b: number): boolean {
  const pa = cellToXY(a, w);
  const pb = cellToXY(b, w);
  const dx = Math.abs(pa.x - pb.x);
  const dy = Math.abs(pa.y - pb.y);
  return (dx === 1 && dy === 0) || (dx === 0 && dy === 1);
}

/**
 * Extracts the numeric values logged by frames whose `operation` field
 * matches `"<prefix> <number>"` (e.g. "Enqueue 42", "Push 7", "Pop 7"),
 * in frame order.
 */
export function extractOperationValues(frames: Array<{ operation?: string }>, prefix: string): number[] {
  const re = new RegExp(`^${prefix} (\\d+)$`);
  const values: number[] = [];
  for (const frame of frames) {
    const m = frame.operation?.match(re);
    if (m) values.push(Number(m[1]));
  }
  return values;
}

export type BstNode = { id: number; value: number };
export type BstEdge = { from: number; to: number };

/**
 * Reconstructs a binary tree from a flat node/edge list (as produced by the
 * BST insert visualizer, where edges don't explicitly label which side a
 * child is on) and verifies the full BST invariant: every node in a
 * "smaller" subtree is less than its ancestor, and every node in a "larger"
 * subtree is greater, transitively all the way down.
 */
export function isValidBst(nodes: BstNode[], edges: BstEdge[]): boolean {
  if (nodes.length === 0) return true;

  const valueById = new Map(nodes.map((n) => [n.id, n.value]));
  const childrenByParent = new Map<number, number[]>();
  const childIds = new Set<number>();

  for (const edge of edges) {
    if (!childrenByParent.has(edge.from)) childrenByParent.set(edge.from, []);
    childrenByParent.get(edge.from)!.push(edge.to);
    childIds.add(edge.to);
  }

  const roots = nodes.filter((n) => !childIds.has(n.id));
  if (roots.length !== 1) return false;

  const visit = (id: number, lower: number, upper: number): boolean => {
    const value = valueById.get(id);
    if (value === undefined || !(value > lower && value < upper)) return false;

    const children = childrenByParent.get(id) ?? [];
    if (children.length > 2) return false;

    return children.every((childId) => {
      const childValue = valueById.get(childId)!;
      return childValue < value ? visit(childId, lower, value) : visit(childId, value, upper);
    });
  };

  return visit(roots[0].id, -Infinity, Infinity);
}
