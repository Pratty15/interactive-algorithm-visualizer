import { describe, expect, it } from 'vitest';
import { postVisualize } from './helpers';

const ROUTES = [
  { path: '/api/visualize/bfs', algo: 'bfs' },
  { path: '/api/visualize/dfs', algo: 'dfs' }
] as const;

describe.each(ROUTES)('$path', ({ path, algo }) => {
  it('visits every node exactly once by the final frame', async () => {
    const { status, payload } = await postVisualize(path, { count: 8 });

    expect(status).toBe(200);
    expect(payload.algo).toBe(algo);
    expect(payload.nodes).toHaveLength(8);

    const lastFrame = payload.frames[payload.frames.length - 1];
    const visited: number[] = lastFrame.visited;

    // No duplicates.
    expect(new Set(visited).size).toBe(visited.length);
    // Every node id was visited (the graph is always connected by construction).
    expect(new Set(visited)).toEqual(new Set(payload.nodes.map((n: { id: number }) => n.id)));
  });

  it('clamps the requested node count into the supported [5, 10] range', async () => {
    const tooFew = await postVisualize(path, { count: 1 });
    expect(tooFew.payload.nodes).toHaveLength(5);

    const tooMany = await postVisualize(path, { count: 999 });
    expect(tooMany.payload.nodes).toHaveLength(10);

    const none = await postVisualize(path, {});
    expect(none.payload.nodes).toHaveLength(7);
  });
});
