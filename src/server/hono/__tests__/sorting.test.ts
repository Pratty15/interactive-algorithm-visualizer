import { describe, expect, it } from 'vitest';
import { isSortedAscending, postVisualize } from './helpers';

const ROUTES = [
  { path: '/api/visualize/bubble-sort', algo: 'bubble-sort' },
  { path: '/api/visualize/selection-sort', algo: 'selection-sort' },
  { path: '/api/visualize/insertion-sort', algo: 'insertion-sort' },
  { path: '/api/visualize/quick-sort', algo: 'quick-sort' },
  { path: '/api/visualize/merge-sort', algo: 'merge-sort' },
  { path: '/api/visualize/heap-sort', algo: 'heap-sort' }
] as const;

const CUSTOM_INPUT = '9,3,7,1,5,2,8,4,6';
const EXPECTED_INITIAL = [9, 3, 7, 1, 5, 2, 8, 4, 6];

describe.each(ROUTES)('$path', ({ path, algo }) => {
  it('sorts a custom input array into ascending order', async () => {
    const { status, payload } = await postVisualize(path, { customInput: CUSTOM_INPUT });

    expect(status).toBe(200);
    expect(payload.algo).toBe(algo);
    expect(payload.initial).toEqual(EXPECTED_INITIAL);
    expect(payload.frames.length).toBeGreaterThan(1);

    const lastFrame = payload.frames[payload.frames.length - 1];
    expect(isSortedAscending(lastFrame.arr)).toBe(true);
    expect([...lastFrame.arr].sort((a: number, b: number) => a - b)).toEqual(
      [...EXPECTED_INITIAL].sort((a, b) => a - b)
    );
    // By the final frame every index should be reported as sorted.
    expect(lastFrame.sortedIndices.length).toBe(EXPECTED_INITIAL.length);
  });

  it('falls back to a random array of length n when no customInput is given', async () => {
    const { status, payload } = await postVisualize(path, { n: 12 });

    expect(status).toBe(200);
    expect(payload.n).toBe(12);
    expect(payload.initial).toHaveLength(12);

    const lastFrame = payload.frames[payload.frames.length - 1];
    expect(isSortedAscending(lastFrame.arr)).toBe(true);
    expect([...lastFrame.arr].sort((a: number, b: number) => a - b)).toEqual(
      [...payload.initial].sort((a: number, b: number) => a - b)
    );
  });

  it('ignores a customInput that is too short and generates a fallback array instead', async () => {
    // parseCustomArray requires at least 5 valid numbers; 'a,b' has none.
    const { status, payload } = await postVisualize(path, { customInput: 'a,b', n: 7 });

    expect(status).toBe(200);
    expect(payload.initial).toHaveLength(7);
    const lastFrame = payload.frames[payload.frames.length - 1];
    expect(isSortedAscending(lastFrame.arr)).toBe(true);
  });
});
