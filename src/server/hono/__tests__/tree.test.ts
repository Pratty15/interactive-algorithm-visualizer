import { describe, expect, it } from 'vitest';
import { isValidBst, postVisualize } from './helpers';

describe('/api/visualize/bst-insert', () => {
  it('inserts `count` unique values while preserving the BST property', async () => {
    const { status, payload } = await postVisualize('/api/visualize/bst-insert', { count: 10 });

    expect(status).toBe(200);
    expect(payload.algo).toBe('bst-insert');
    expect(payload.inserts).toHaveLength(10);
    expect(new Set(payload.inserts).size).toBe(10);

    const lastFrame = payload.frames[payload.frames.length - 1];
    expect(lastFrame.nodes).toHaveLength(10);
    expect(lastFrame.edges).toHaveLength(9); // a tree with N nodes has exactly N - 1 edges

    expect(new Set(lastFrame.nodes.map((n: { value: number }) => n.value))).toEqual(
      new Set(payload.inserts)
    );
    expect(isValidBst(lastFrame.nodes, lastFrame.edges)).toBe(true);
  });

  it('preserves the BST property at the minimum and maximum supported sizes', async () => {
    const small = await postVisualize('/api/visualize/bst-insert', { count: 3 });
    const smallLastFrame = small.payload.frames[small.payload.frames.length - 1];
    expect(smallLastFrame.nodes).toHaveLength(3);
    expect(isValidBst(smallLastFrame.nodes, smallLastFrame.edges)).toBe(true);

    const large = await postVisualize('/api/visualize/bst-insert', { count: 14 });
    const largeLastFrame = large.payload.frames[large.payload.frames.length - 1];
    expect(largeLastFrame.nodes).toHaveLength(14);
    expect(isValidBst(largeLastFrame.nodes, largeLastFrame.edges)).toBe(true);
  });

  it('rejects an intentionally corrupted tree (sanity check for isValidBst)', () => {
    // Root (50) -> right child (60) -> left child (20).
    // Node 3 (20) satisfies its immediate parent's constraint (20 < 60), but
    // violates the transitive bound inherited from the root: everything in
    // the root's right subtree must be greater than 50.
    const nodes = [
      { id: 1, value: 50 },
      { id: 2, value: 60 },
      { id: 3, value: 20 }
    ];
    const edges = [
      { from: 1, to: 2 },
      { from: 2, to: 3 }
    ];
    expect(isValidBst(nodes, edges)).toBe(false);

    // A node with 3 children is also structurally invalid for a binary tree.
    const nodesWithTooManyChildren = [
      { id: 1, value: 50 },
      { id: 2, value: 20 },
      { id: 3, value: 60 },
      { id: 4, value: 70 }
    ];
    const edgesWithTooManyChildren = [
      { from: 1, to: 2 },
      { from: 1, to: 3 },
      { from: 1, to: 4 }
    ];
    expect(isValidBst(nodesWithTooManyChildren, edgesWithTooManyChildren)).toBe(false);
  });
});
