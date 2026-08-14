import { describe, expect, it } from 'vitest';
import { extractOperationValues, postVisualize } from './helpers';

describe('/api/visualize/linked-list', () => {
  it('builds a list with `count` sequentially-linked nodes', async () => {
    const { status, payload } = await postVisualize('/api/visualize/linked-list', { count: 6 });

    expect(status).toBe(200);
    expect(payload.algo).toBe('linked-list');
    expect(payload.nodes).toHaveLength(6);
    expect(payload.nodes.map((n: { id: number }) => n.id)).toEqual([0, 1, 2, 3, 4, 5]);

    for (const node of payload.nodes) {
      expect(node.value).toBeGreaterThanOrEqual(10);
      expect(node.value).toBeLessThanOrEqual(99);
    }

    // Initial empty frame + one frame per appended node + one final summary frame.
    expect(payload.frames).toHaveLength(6 + 2);
    const lastFrame = payload.frames[payload.frames.length - 1];
    expect(lastFrame.nodes).toEqual(payload.nodes);
  });
});

describe('/api/visualize/queue', () => {
  it('ends empty and processes elements in FIFO order', async () => {
    const { status, payload } = await postVisualize('/api/visualize/queue');

    expect(status).toBe(200);
    expect(payload.algo).toBe('queue');
    expect(payload.elements).toHaveLength(0);

    const lastFrame = payload.frames[payload.frames.length - 1];
    expect(lastFrame.elements).toHaveLength(0);
    expect(lastFrame.operation).toBe('Queue empty');

    const enqueued = extractOperationValues(payload.frames, 'Enqueue');
    const dequeued = extractOperationValues(payload.frames, 'Dequeue');

    expect(enqueued).toHaveLength(8);
    expect(dequeued).toHaveLength(8);
    // FIFO: elements leave in the same order they arrived.
    expect(dequeued).toEqual(enqueued);
  });
});

describe('/api/visualize/stack', () => {
  it('ends empty and processes elements in LIFO order', async () => {
    const { status, payload } = await postVisualize('/api/visualize/stack');

    expect(status).toBe(200);
    expect(payload.algo).toBe('stack');
    expect(payload.elements).toHaveLength(0);

    const lastFrame = payload.frames[payload.frames.length - 1];
    expect(lastFrame.elements).toHaveLength(0);
    expect(lastFrame.operation).toBe('Stack empty');

    const pushed = extractOperationValues(payload.frames, 'Push');
    const popped = extractOperationValues(payload.frames, 'Pop');

    expect(pushed).toHaveLength(8);
    expect(popped).toHaveLength(8);
    // LIFO: elements leave in exactly reverse arrival order.
    expect(popped).toEqual([...pushed].reverse());
  });
});
