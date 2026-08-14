import { describe, expect, it } from 'vitest';
import { isOrthogonallyAdjacent, postVisualize } from './helpers';

function assertValidPath(path: number[], w: number, h: number) {
  expect(path[0]).toBe(0);
  expect(path[path.length - 1]).toBe(w * h - 1);
  for (let i = 1; i < path.length; i++) {
    expect(isOrthogonallyAdjacent(w, path[i - 1], path[i])).toBe(true);
  }
}

describe('/api/visualize/bfs-path', () => {
  it('finds the shortest path across an open grid with no obstacles', async () => {
    const w = 6;
    const h = 5;
    const { status, payload } = await postVisualize('/api/visualize/bfs-path', {
      w,
      h,
      obstacleDensity: 0
    });

    expect(status).toBe(200);
    expect(payload.algo).toBe('bfs-path');
    expect(payload.obstacles).toHaveLength(0);
    expect(payload.path.length).toBeGreaterThan(0);
    assertValidPath(payload.path, w, h);
    // BFS guarantees shortest path; on an open grid that's the Manhattan
    // distance between corners, i.e. (w - 1) + (h - 1) steps => w + h - 1 cells.
    expect(payload.path).toHaveLength(w + h - 1);
  });

  it('produces a structurally valid result with default randomized obstacles', async () => {
    const { status, payload } = await postVisualize('/api/visualize/bfs-path', {});

    expect(status).toBe(200);
    expect(payload.start).toBe(0);
    expect(payload.goal).toBe(payload.w * payload.h - 1);
    if (payload.path.length > 0) {
      assertValidPath(payload.path, payload.w, payload.h);
    }
  });
});

describe('/api/visualize/graph-dfs (dfs-path)', () => {
  it('finds a valid, non-repeating path across an open grid with no obstacles', async () => {
    const w = 6;
    const h = 5;
    const { status, payload } = await postVisualize('/api/visualize/graph-dfs', {
      w,
      h,
      obstacleDensity: 0
    });

    expect(status).toBe(200);
    expect(payload.algo).toBe('dfs-path');
    expect(payload.obstacles).toHaveLength(0);
    expect(payload.path.length).toBeGreaterThan(0);
    assertValidPath(payload.path, w, h);
    expect(new Set(payload.path).size).toBe(payload.path.length);
  });

  it('produces a structurally valid result with default randomized obstacles', async () => {
    const { status, payload } = await postVisualize('/api/visualize/graph-dfs', {});

    expect(status).toBe(200);
    expect(payload.start).toBe(0);
    expect(payload.goal).toBe(payload.w * payload.h - 1);
    if (payload.path.length > 0) {
      assertValidPath(payload.path, payload.w, payload.h);
    }
  });
});

describe('/api/visualize/dijkstra-shortest-path', () => {
  it('finds a positive-distance shortest path across the connected graph', async () => {
    const { status, payload } = await postVisualize('/api/visualize/dijkstra-shortest-path', {
      count: 6
    });

    expect(status).toBe(200);
    expect(payload.algo).toBe('dijkstra-shortest-path');
    expect(payload.nodes).toHaveLength(6);
    expect(payload.start).toBe(0);
    expect(payload.goal).toBe(5);

    expect(Number.isFinite(payload.shortestDistance)).toBe(true);
    expect(payload.shortestDistance).toBeGreaterThan(0);

    expect(payload.path[0]).toBe(payload.start);
    expect(payload.path[payload.path.length - 1]).toBe(payload.goal);

    // Every consecutive pair in the path must be connected by a real edge.
    for (let i = 1; i < payload.path.length; i++) {
      const a = payload.path[i - 1];
      const b = payload.path[i];
      const connected = payload.edges.some(
        (e: { from: number; to: number }) => (e.from === a && e.to === b) || (e.from === b && e.to === a)
      );
      expect(connected).toBe(true);
    }
  });

  it('accepts the legacy `nodeCount` parameter as an alias for `count`', async () => {
    const { payload } = await postVisualize('/api/visualize/dijkstra-shortest-path', {
      nodeCount: 7
    });
    expect(payload.nodes).toHaveLength(7);
  });
});
