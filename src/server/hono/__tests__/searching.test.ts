import { describe, expect, it } from 'vitest';
import { isSortedAscending, postVisualize } from './helpers';

describe('/api/visualize/binary-search', () => {
  it('finds a target that exists in the array', async () => {
    const { status, payload } = await postVisualize('/api/visualize/binary-search', {
      customInput: '9,3,7,1,5,2,8,4,6',
      target: 7
    });

    expect(status).toBe(200);
    expect(payload.algo).toBe('binary-search');
    expect(isSortedAscending(payload.arr)).toBe(true);
    expect(payload.target).toBe(7);
    expect(payload.foundIndex).toBeGreaterThanOrEqual(0);
    expect(payload.arr[payload.foundIndex]).toBe(7);

    const lastFrame = payload.frames[payload.frames.length - 1];
    expect(lastFrame.foundIndex).toBe(payload.foundIndex);
  });

  it('reports -1 for a target that does not exist in the array', async () => {
    // target is clamped to [1, 100] server-side, so a huge out-of-range value
    // becomes 100; using an array made only of values that can never include
    // 100 guarantees the target is genuinely absent.
    const { status, payload } = await postVisualize('/api/visualize/binary-search', {
      customInput: '2,4,6,8,10,12,14,16,18,20',
      target: 999999
    });

    expect(status).toBe(200);
    expect(payload.target).toBe(100);
    expect(payload.arr).not.toContain(100);
    expect(payload.foundIndex).toBe(-1);

    const lastFrame = payload.frames[payload.frames.length - 1];
    expect(lastFrame.foundIndex).toBeUndefined();
  });

  it('always finds a value when no target is specified (defaults to a random array element)', async () => {
    const { status, payload } = await postVisualize('/api/visualize/binary-search', {
      customInput: '11,22,33,44,55,66,77,88,99,10'
    });

    expect(status).toBe(200);
    expect(payload.foundIndex).toBeGreaterThanOrEqual(0);
    expect(payload.arr[payload.foundIndex]).toBe(payload.target);
  });
});
