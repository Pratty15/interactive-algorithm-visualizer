import { useEffect, useState } from 'react';

type SortFrame = {
  arr: number[];
  compare?: [number, number];
  swapped?: [number, number];
  sortedIndices: number[];
};

type SortingPayload = {
  algo: 'bubble-sort' | 'selection-sort' | 'insertion-sort';
  n: number;
  initial: number[];
  frames: SortFrame[];
};

type GraphNode = { id: number; x: number; y: number };
type GraphEdge = { from: number; to: number };
type BFSFrame = {
  nodes: GraphNode[];
  edges: GraphEdge[];
  visited: number[];
  queue: number[];
  current?: number;
};

type BFSPayload = {
  algo: 'bfs' | 'dfs';
  nodes: GraphNode[];
  edges: GraphEdge[];
  frames: BFSFrame[];
};

type GraphFrame = {
  visited: number[];
  frontier: number[];
  current?: number;
  pathPrefix?: number[];
};

type GridPathPayload = {
  algo: 'bfs-path';
  w: number;
  h: number;
  start: number;
  goal: number;
  obstacles: number[];
  frames: GraphFrame[];
  path: number[];
};
type DijkstraGraphPayload = {
  algo: 'dijkstra-shortest-path';
  nodes: { id: number; x: number; y: number }[];
  edges: { from: number; to: number; weight: number }[];
  start: number;
  goal: number;
  frames: Array<{ visited: number[]; frontier: number[]; current?: number; distances: Record<number, number>; pathPrefix?: number[] }>;
  path: number[];
  shortestDistance: number;
};

type TreeNode = { id: number; value: number; x: number; y: number; z: number };
type TreeEdge = { from: number; to: number };
type TreeFrame = {
  nodes: TreeNode[];
  edges: TreeEdge[];
  highlightIds: number[];
  insertedId?: number;
};

type TreePayload = { algo: 'bst-insert'; inserts: number[]; frames: TreeFrame[] };

type LinkedListNode = { id: number; value: number };
type LinkedListFrame = {
  nodes: LinkedListNode[];
  currentIndex?: number;
  highlightIndices: number[];
};

type LinkedListPayload = {
  algo: 'linked-list';
  nodes: LinkedListNode[];
  frames: LinkedListFrame[];
};

type QueueElement = { id: number; value: number };
type QueueFrame = {
  elements: QueueElement[];
  front?: number;
  rear?: number;
  operation?: string;
};

type QueuePayload = {
  algo: 'queue';
  elements: QueueElement[];
  frames: QueueFrame[];
};

type StackElement = { id: number; value: number };
type StackFrame = {
  elements: StackElement[];
  top?: number;
  operation?: string;
};

type StackPayload = {
  algo: 'stack';
  elements: StackElement[];
  frames: StackFrame[];
};

type Payload = SortingPayload | BFSPayload | GridPathPayload | DijkstraGraphPayload | TreePayload | LinkedListPayload | QueuePayload | StackPayload | null;

export default function MainVisualizer() {
  const [payload, setPayload] = useState<Payload>(null);
  const [currentStep, setCurrentStep] = useState(0);

  useEffect(() => {
    console.log('🎬 MainVisualizer mounted, setting up event listener');
    // If HTMX rendered frames before React listener attached (race), pick them up.
    const initial = (window as any).__framesPayload;
    if (initial && initial.algo) {
      console.log('📦 Found __framesPayload on window:', initial.algo);
      setPayload(initial as any);
    }

    const onFramesUpdated = (e: Event) => {
      const ce = e as CustomEvent<any>;
      const detail = ce.detail;
      console.log('📨 framesUpdated event received in MainVisualizer:', { algo: detail?.algo, frames: detail?.frames?.length });
      if (!detail || typeof detail !== 'object') {
        console.warn('⚠️ Invalid detail object');
        return;
      }
      if (!detail.algo) {
        console.warn('⚠️ No algo in detail');
        return;
      }
      console.log('✅ Setting payload in MainVisualizer:', detail.algo);
      setPayload(detail);
      setCurrentStep(0); // Reset to first step
    };

    window.addEventListener('framesUpdated', onFramesUpdated as any);
    console.log('✓ Event listener attached for framesUpdated');

    const onAlgoChanged = (e: Event) => {
      const ce = e as CustomEvent<{ algo: string }>;
      if (ce.detail && typeof ce.detail.algo === 'string') {
        console.log('🔁 Algorithm changed, clearing previous visualization:', ce.detail.algo);
        setPayload(null);
        setCurrentStep(0);
      }
    };
    window.addEventListener('algoChanged', onAlgoChanged as any);

    // Listen for step changes from video controls
    const onStepChange = (e: Event) => {
      const ce = e as CustomEvent<{ step: number; frame?: any }>;
      const stepValue = typeof ce.detail === 'object' && ce.detail !== null && typeof ce.detail.step === 'number'
        ? ce.detail.step
        : 0;
      setCurrentStep(stepValue);
    };
    window.addEventListener('stepChange', onStepChange as any);

    return () => {
      window.removeEventListener('framesUpdated', onFramesUpdated as any);
      window.removeEventListener('algoChanged', onAlgoChanged as any);
      window.removeEventListener('stepChange', onStepChange as any);
      console.log('Event listeners removed');
    };
  }, []);

  if (!payload) {
    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100%',
        padding: '40px',
        textAlign: 'center',
        color: '#666',
        background: 'linear-gradient(135deg, #f8f9fa 0%, #f0f2f5 100%)',
      }}>
        <div style={{ fontSize: '48px', marginBottom: '20px' }}>🎬</div>
        <h2 style={{ margin: '0 0 10px 0', color: '#333' }}>Algorithm Visualizer</h2>
        <p style={{ margin: '0', fontSize: '16px' }}>
          Select an algorithm and click "Generate & Visualize" to see it in action
        </p>
      </div>
    );
  }

  const renderSortingVisualization = (payload: SortingPayload) => {
    const frame = payload.frames[currentStep] || payload.frames[0];
    if (!frame) return <div>No frame data</div>;

    return (
      <div style={{ padding: '20px' }}>
        <h3 style={{ textAlign: 'center', marginBottom: '20px' }}>
          {payload.algo.replace('-', ' ').toUpperCase()} - Step {currentStep + 1} of {payload.frames.length}
        </h3>

        <div style={{
          display: 'flex',
          alignItems: 'end',
          justifyContent: 'center',
          gap: '2px',
          height: '300px',
          marginBottom: '20px'
        }}>
          {frame.arr.map((value, index) => {
            const isCompared = frame.compare?.includes(index);
            const isSwapped = frame.swapped?.includes(index);
            const isSorted = frame.sortedIndices.includes(index);

            return (
              <div
                key={index}
                style={{
                  width: '30px',
                  backgroundColor: isSwapped ? '#ef4444' :
                                   isCompared ? '#f59e0b' :
                                   isSorted ? '#10b981' : '#3b82f6',
                  height: `${(value / Math.max(...frame.arr)) * 250}px`,
                  display: 'flex',
                  alignItems: 'end',
                  justifyContent: 'center',
                  color: 'white',
                  fontSize: '12px',
                  fontWeight: 'bold',
                  borderRadius: '2px 2px 0 0',
                  transition: 'all 0.3s ease',
                  position: 'relative'
                }}
              >
                <span style={{
                  position: 'absolute',
                  bottom: '-25px',
                  fontSize: '11px',
                  color: '#666'
                }}>
                  {value}
                </span>
              </div>
            );
          })}
        </div>

        <div style={{ textAlign: 'center', color: '#666', fontSize: '14px' }}>
          {frame.compare && (
            <div>🔍 Comparing elements at positions {frame.compare[0]} and {frame.compare[1]}</div>
          )}
          {frame.swapped && (
            <div>🔄 Swapped elements at positions {frame.swapped[0]} and {frame.swapped[1]}</div>
          )}
          <div>✅ Sorted elements: {frame.sortedIndices.length} of {frame.arr.length}</div>
        </div>
      </div>
    );
  };

  const renderPathfindingVisualization = (payload: GridPathPayload | DijkstraGraphPayload) => {
    if (payload.algo === 'dijkstra-shortest-path') {
      const frame = payload.frames[currentStep] || payload.frames[0];
      if (!frame) return <div>No frame data</div>;
      const nodeById = new Map(payload.nodes.map((n) => [n.id, n]));
      const onPath = (a: number, b: number) => {
        const p = frame.pathPrefix || [];
        for (let i = 1; i < p.length; i++) {
          if ((p[i - 1] === a && p[i] === b) || (p[i - 1] === b && p[i] === a)) return true;
        }
        return false;
      };
      return (
        <div style={{ padding: '20px' }}>
          <h3 style={{ textAlign: 'center', marginBottom: '20px' }}>
            Dijkstra Shortest Path - Step {currentStep + 1} of {payload.frames.length}
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 280px', gap: '20px' }}>
            <div style={{ backgroundColor: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: '8px', padding: '14px' }}>
              <svg width="100%" height="340" viewBox="0 0 300 300">
                {payload.edges.map((e, idx) => {
                  const a = nodeById.get(e.from);
                  const b = nodeById.get(e.to);
                  if (!a || !b) return null;
                  const active = onPath(e.from, e.to);
                  return (
                    <g key={idx}>
                      <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={active ? '#10b981' : '#94a3b8'} strokeWidth={active ? '4' : '2'} />
                      <text x={(a.x + b.x) / 2} y={(a.y + b.y) / 2 - 6} fontSize="10" textAnchor="middle" fill="#334155">{e.weight}</text>
                    </g>
                  );
                })}
                {payload.nodes.map((n) => {
                  const isCur = frame.current === n.id;
                  const isVis = frame.visited.includes(n.id);
                  const isStart = n.id === payload.start;
                  const isGoal = n.id === payload.goal;
                  const isPath = (frame.pathPrefix || []).includes(n.id);
                  const fill = isCur ? '#f59e0b' : isPath ? '#10b981' : isVis ? '#3b82f6' : isGoal ? '#7c3aed' : isStart ? '#ef4444' : '#cbd5e1';
                  return (
                    <g key={n.id}>
                      <circle cx={n.x} cy={n.y} r="18" fill={fill} stroke="#fff" strokeWidth="2" />
                      <text x={n.x} y={n.y} dy="0.35em" textAnchor="middle" fill="#fff" fontSize="12" fontWeight="700">{n.id}</text>
                    </g>
                  );
                })}
              </svg>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ border: '1px solid #10b981', borderRadius: '8px', padding: '10px' }}>
                <div style={{ fontWeight: 700, color: '#166534' }}>Visited</div>
                <div style={{ fontSize: '12px', marginTop: '6px' }}>{frame.visited.join(', ') || '—'}</div>
              </div>
              <div style={{ border: '1px solid #3b82f6', borderRadius: '8px', padding: '10px' }}>
                <div style={{ fontWeight: 700, color: '#1e3a8a' }}>Distance to Goal</div>
                <div style={{ fontSize: '20px', fontWeight: 800, marginTop: '4px' }}>{Number.isFinite(payload.shortestDistance) ? payload.shortestDistance : 'INF'}</div>
              </div>
              <div style={{ border: '1px solid #f59e0b', borderRadius: '8px', padding: '10px' }}>
                <div style={{ fontWeight: 700, color: '#92400e' }}>Path</div>
                <div style={{ fontSize: '12px', marginTop: '6px' }}>{(frame.pathPrefix || []).join(' -> ') || '—'}</div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    const frame = payload.frames[currentStep] || payload.frames[0];
    if (!frame) return <div>No frame data</div>;

    // Create array of all cells with their information
    const cells = [];
    for (let i = 0; i < payload.w * payload.h; i++) {
      const isObstacle = payload.obstacles.includes(i);
      const isVisited = frame.visited.includes(i);
      const isFrontier = frame.frontier.includes(i);
      const isPath = payload.path.includes(i);
      const isStart = i === payload.start;
      const isGoal = i === payload.goal;

      let status = '';
      let bgColor = '#f0f0f0';
      let label = '';

      if (isObstacle) {
        status = 'obstacle';
        bgColor = '#374151';
        label = '🚫';
      } else if (isPath) {
        status = 'path';
        bgColor = '#10b981';
        label = '✓';
      } else if (isFrontier) {
        status = 'frontier';
        bgColor = '#f59e0b';
        label = '◆';
      } else if (isVisited) {
        status = 'visited';
        bgColor = '#3b82f6';
        label = '●';
      } else if (isStart) {
        status = 'start';
        bgColor = '#ef4444';
        label = 'S';
      } else if (isGoal) {
        status = 'goal';
        bgColor = '#8b5cf6';
        label = 'G';
      } else {
        label = '○';
      }

      cells.push({ index: i, status, bgColor, label });
    }

    return (
      <div style={{ padding: '20px' }}>
        <h3 style={{ textAlign: 'center', marginBottom: '20px' }}>
          {payload.algo === 'bfs-path' && 'BFS Pathfinding'}
          {payload.algo === 'dijkstra-shortest-path' && "Dijkstra's Shortest Path"}
          - Step {currentStep + 1} of {payload.frames.length}
        </h3>

        <div style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: '8px',
          marginBottom: '30px',
          maxWidth: '800px',
          margin: '0 auto 30px'
        }}>
          {cells.map((cell) => (
            <div
              key={cell.index}
              style={{
                width: '45px',
                height: '45px',
                backgroundColor: cell.bgColor,
                border: '2px solid #ddd',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '18px',
                color: 'white',
                fontWeight: 'bold',
                borderRadius: '6px',
                transition: 'all 0.3s ease',
                cursor: 'default',
                boxShadow: cell.status ? '0 2px 4px rgba(0,0,0,0.2)' : 'none'
              }}
              title={`Cell ${cell.index}: ${cell.status || 'empty'}`}
            >
              {cell.label}
            </div>
          ))}
        </div>

        <div style={{ textAlign: 'center', color: '#666', fontSize: '14px', marginTop: '20px' }}>
          <div style={{ marginBottom: '10px' }}>
            <strong>Legend:</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '20px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <div style={{ width: '20px', height: '20px', backgroundColor: '#ef4444', borderRadius: '3px' }}></div>
              <span>Start (S)</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <div style={{ width: '20px', height: '20px', backgroundColor: '#8b5cf6', borderRadius: '3px' }}></div>
              <span>Goal (G)</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <div style={{ width: '20px', height: '20px', backgroundColor: '#10b981', borderRadius: '3px' }}></div>
              <span>Path (✓)</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <div style={{ width: '20px', height: '20px', backgroundColor: '#f59e0b', borderRadius: '3px' }}></div>
              <span>Frontier (◆)</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <div style={{ width: '20px', height: '20px', backgroundColor: '#3b82f6', borderRadius: '3px' }}></div>
              <span>Visited (●)</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <div style={{ width: '20px', height: '20px', backgroundColor: '#374151', borderRadius: '3px' }}></div>
              <span>Obstacle (🚫)</span>
            </div>
          </div>
          <div style={{ marginTop: '15px' }}>
            <div>📊 Visited: {frame.visited.length} | Frontier: {frame.frontier.length} | Path: {payload.path.length}</div>
          </div>
        </div>
      </div>
    );
  };

  const renderTreeVisualization = (payload: TreePayload) => {
    const frame = payload.frames[currentStep] || payload.frames[0];
    if (!frame) return <div>No frame data</div>;

    // Build adjacency map from edges
    const edgeMap = new Map<number, number[]>();
    frame.edges.forEach(edge => {
      if (!edgeMap.has(edge.from)) {
        edgeMap.set(edge.from, []);
      }
      edgeMap.get(edge.from)!.push(edge.to);
    });

    // Find root node (node with no incoming edges)
    const allChildIds = new Set(frame.edges.map(e => e.to));
    const rootNode = frame.nodes.find(n => !allChildIds.has(n.id));

    // Calculate tree positions
    const nodePositions = new Map<number, { x: number; y: number }>();
    const layoutTree = (nodeId: number, x: number, y: number, xOffset: number) => {
      nodePositions.set(nodeId, { x, y });
      const children = edgeMap.get(nodeId) || [];
      let childX = x - (children.length * xOffset) / 2;

      children.forEach((childId) => {
        layoutTree(childId, childX, y + 80, xOffset / 2);
        childX += xOffset;
      });
    };

    if (rootNode) {
      layoutTree(rootNode.id, 200, 30, 100);
    } else if (frame.nodes.length > 0) {
      // Fallback: arrange nodes linearly
      frame.nodes.forEach((node, idx) => {
        nodePositions.set(node.id, { x: 50 + idx * 80, y: 30 });
      });
    }

    // Compute bounds for responsive spacing so tree stays inside frame.
    const rawPoints = Array.from(nodePositions.values());
    const minX = rawPoints.length ? Math.min(...rawPoints.map((p) => p.x)) : 0;
    const maxX = rawPoints.length ? Math.max(...rawPoints.map((p) => p.x)) : 400;
    const minY = rawPoints.length ? Math.min(...rawPoints.map((p) => p.y)) : 0;
    const maxY = rawPoints.length ? Math.max(...rawPoints.map((p) => p.y)) : 300;
    const padX = 80;
    const padY = 50;
    const viewW = Math.max(720, (maxX - minX) + padX * 2);
    const viewH = Math.max(360, (maxY - minY) + padY * 2);
    const mapPoint = (p: { x: number; y: number }) => ({
      x: p.x - minX + padX,
      y: p.y - minY + padY
    });

    // Draw edges (SVG) with left/right direction labels.
    const edges = frame.edges.map((edge, idx) => {
      const fromPos = nodePositions.get(edge.from);
      const toPos = nodePositions.get(edge.to);

      if (!fromPos || !toPos) return null;
      const fromMapped = mapPoint(fromPos);
      const toMapped = mapPoint(toPos);
      const parent = frame.nodes.find((n) => n.id === edge.from);
      const child = frame.nodes.find((n) => n.id === edge.to);
      const relation = parent && child ? (child.value < parent.value ? 'L' : 'R') : '';
      const lx = (fromMapped.x + toMapped.x) / 2;
      const ly = (fromMapped.y + toMapped.y) / 2 - 6;

      return (
        <g key={`edge-${idx}`}>
          <line
            x1={fromMapped.x}
            y1={fromMapped.y + 25}
            x2={toMapped.x}
            y2={toMapped.y - 25}
            stroke="#94a3b8"
            strokeWidth="2"
            pointerEvents="none"
          />
          {relation && (
            <text
              x={lx}
              y={ly}
              textAnchor="middle"
              fontSize="10"
              fontWeight="700"
              fill="#64748b"
              pointerEvents="none"
            >
              {relation}
            </text>
          )}
        </g>
      );
    });

    // Draw nodes
    const nodes = frame.nodes.map((node) => {
      const pos = nodePositions.get(node.id);
      if (!pos) return null;
      const mapped = mapPoint(pos);

      const isHighlighted = frame.highlightIds.includes(node.id);
      const isInserted = frame.insertedId === node.id;

      return (
        <g key={`node-${node.id}`} transform={`translate(${mapped.x}, ${mapped.y})`}>
          {/* Node circle background */}
          <circle
            cx="0"
            cy="0"
            r="25"
            fill={isInserted ? '#10b981' : isHighlighted ? '#f59e0b' : '#3b82f6'}
            stroke="#fff"
            strokeWidth="2"
            style={{
              transition: 'all 0.3s ease',
              filter: isInserted || isHighlighted ? 'drop-shadow(0 2px 8px rgba(0,0,0,0.3))' : 'none'
            }}
          />
          {/* Node value text */}
          <text
            x="0"
            y="0"
            textAnchor="middle"
            dy="0.3em"
            fill="white"
            fontSize="14"
            fontWeight="bold"
            pointerEvents="none"
          >
            {node.value}
          </text>
        </g>
      );
    });

    const containerHeight = frame.nodes.length > 0 ? 320 : 100;

    return (
      <div style={{ padding: '20px' }}>
        <h3 style={{ textAlign: 'center', marginBottom: '20px' }}>
          BST Insert - Step {currentStep + 1} of {payload.frames.length}
        </h3>

        <div style={{
          display: 'flex',
          justifyContent: 'center',
          marginBottom: '30px',
          backgroundColor: '#f8fafc',
          borderRadius: '8px',
          border: '1px solid #e5e7eb',
          padding: '20px',
          overflow: 'auto',
          minHeight: `${Math.min(420, Math.max(280, viewH))}px`,
          maxHeight: '70vh'
        }}>
          <svg
            width="100%"
            height={Math.max(320, Math.min(560, viewH))}
            viewBox={`0 0 ${viewW} ${viewH}`}
            style={{ minWidth: `${Math.min(1200, viewW)}px` }}
          >
            {/* Draw edges first (so they appear behind nodes) */}
            {edges}
            {/* Draw nodes on top */}
            {nodes}
          </svg>
        </div>

        <div style={{ textAlign: 'center', color: '#666', fontSize: '14px' }}>
          <div style={{ marginBottom: '10px' }}>
            <strong>Legend:</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '20px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <div style={{
                width: '20px',
                height: '20px',
                backgroundColor: '#3b82f6',
                borderRadius: '50%',
                border: '2px solid #fff'
              }}></div>
              <span>Regular node</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <div style={{
                width: '20px',
                height: '20px',
                backgroundColor: '#f59e0b',
                borderRadius: '50%',
                border: '2px solid #fff',
                boxShadow: '0 2px 8px rgba(0,0,0,0.3)'
              }}></div>
              <span>Highlighted (comparing)</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <div style={{
                width: '20px',
                height: '20px',
                backgroundColor: '#10b981',
                borderRadius: '50%',
                border: '2px solid #fff',
                boxShadow: '0 2px 8px rgba(0,0,0,0.3)'
              }}></div>
              <span>Recently inserted</span>
            </div>
          </div>
          <div style={{ marginTop: '15px' }}>
            <div>🌳 Nodes shown: {frame.nodes.length} / Requested inserts: {payload.inserts.length}</div>
            <div style={{ fontSize: '12px', marginTop: '4px' }}>Edge label <strong>L</strong> = left child, <strong>R</strong> = right child</div>
            {frame.highlightIds.length > 0 && (
              <div>🎯 Currently comparing: {frame.highlightIds.length} node(s)</div>
            )}
            {frame.insertedId !== undefined && (
              <div>✨ Just inserted: {frame.nodes.find(n => n.id === frame.insertedId)?.value}</div>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderLinkedListVisualization = (payload: LinkedListPayload) => {
    const frame = payload.frames[currentStep] || payload.frames[0];
    if (!frame || !frame.nodes) return <div>No frame data</div>;

    return (
      <div style={{ padding: '20px' }}>
        <h3 style={{ textAlign: 'center', marginBottom: '20px' }}>
          Linked List - Step {currentStep + 1} of {payload.frames.length}
        </h3>

        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '0px',
          marginBottom: '30px',
          flexWrap: 'wrap'
        }}>
          {frame.nodes.map((node, idx) => (
            <div key={node.id} style={{ display: 'flex', alignItems: 'center' }}>
              <div
                style={{
                  width: '60px',
                  height: '60px',
                  backgroundColor: frame.highlightIndices.includes(idx) ? '#f59e0b' : '#3b82f6',
                  border: '2px solid #fff',
                  borderRadius: '8px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'white',
                  fontWeight: 'bold',
                  fontSize: '18px',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
                  transition: 'all 0.3s ease'
                }}
              >
                {node.value}
              </div>
              {idx < frame.nodes.length - 1 && (
                <div style={{ 
                  width: '30px', 
                  height: '2px', 
                  backgroundColor: '#999',
                  margin: '0 -2px'
                }}>
                  <div style={{ width: '6px', height: '6px', backgroundColor: '#999', marginLeft: '12px', marginTop: '-2px' }}></div>
                </div>
              )}
            </div>
          ))}
        </div>

        <div style={{ textAlign: 'center', color: '#666', fontSize: '14px' }}>
          <div>📍 Current index: {frame.currentIndex}</div>
          <div>✅ Highlighted nodes: {frame.highlightIndices.length}</div>
        </div>
      </div>
    );
  };

  const renderQueueVisualization = (payload: QueuePayload) => {
    const frame = payload.frames[currentStep] || payload.frames[0];
    if (!frame) return <div>No frame data</div>;

    return (
      <div style={{ padding: '20px' }}>
        <h3 style={{ textAlign: 'center', marginBottom: '20px' }}>
          Queue (FIFO) - Step {currentStep + 1} of {payload.frames.length}
        </h3>

        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '8px',
          marginBottom: '30px',
          padding: '20px',
          backgroundColor: '#f9fafb',
          borderRadius: '8px',
          border: '2px solid #e5e7eb',
          minHeight: '100px',
          flexWrap: 'wrap'
        }}>
          {frame.elements.length === 0 ? (
            <div style={{ color: '#999', fontSize: '16px' }}>Empty Queue</div>
          ) : (
            frame.elements.map((elem, idx) => (
              <div
                key={elem.id}
                style={{
                  padding: '12px 20px',
                  backgroundColor: idx === frame.front ? '#ef4444' : idx === frame.rear ? '#10b981' : '#3b82f6',
                  color: 'white',
                  borderRadius: '6px',
                  fontWeight: 'bold',
                  fontSize: '16px',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
                  transition: 'all 0.3s ease'
                }}
              >
                {elem.value}
                {idx === frame.front && <span style={{ marginLeft: '6px' }}>👈</span>}
                {idx === frame.rear && <span style={{ marginLeft: '6px' }}>👉</span>}
              </div>
            ))
          )}
        </div>

        <div style={{ textAlign: 'center', color: '#666', fontSize: '14px' }}>
          <div style={{ marginBottom: '8px' }}>
            <strong>Operation:</strong> {frame.operation}
          </div>
          <div>📊 Queue size: {frame.elements.length}</div>
        </div>
      </div>
    );
  };

  const renderStackVisualization = (payload: StackPayload) => {
    const frame = payload.frames[currentStep] || payload.frames[0];
    if (!frame) return <div>No frame data</div>;

    return (
      <div style={{ padding: '20px' }}>
        <h3 style={{ textAlign: 'center', marginBottom: '20px' }}>
          Stack (LIFO) - Step {currentStep + 1} of {payload.frames.length}
        </h3>

        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'flex-end',
          gap: '4px',
          marginBottom: '30px',
          padding: '20px',
          backgroundColor: '#f9fafb',
          borderRadius: '8px',
          border: '2px solid #e5e7eb',
          minHeight: '250px'
        }}>
          {frame.elements.length === 0 ? (
            <div style={{ color: '#999', fontSize: '16px' }}>Empty Stack</div>
          ) : (
            frame.elements.map((elem, idx) => (
              <div
                key={elem.id}
                style={{
                  width: '100px',
                  padding: '12px 20px',
                  backgroundColor: idx === frame.top ? '#10b981' : '#3b82f6',
                  color: 'white',
                  borderRadius: '6px',
                  fontWeight: 'bold',
                  fontSize: '16px',
                  textAlign: 'center',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
                  transition: 'all 0.3s ease'
                }}
              >
                {elem.value}
                {idx === frame.top && <div style={{ fontSize: '12px', marginTop: '4px' }}>TOP 👆</div>}
              </div>
            ))
          )}
        </div>

        <div style={{ textAlign: 'center', color: '#666', fontSize: '14px' }}>
          <div style={{ marginBottom: '8px' }}>
            <strong>Operation:</strong> {frame.operation}
          </div>
          <div>📊 Stack size: {frame.elements.length}</div>
        </div>
      </div>
    );
  };

  const renderBFSDFSVisualization = (payload: BFSPayload) => {
    const frame = payload.frames[currentStep] || payload.frames[0];
    if (!frame) return <div>No frame data</div>;

    const algoName = payload.algo === 'bfs' ? 'BFS (Breadth-First Search)' : 'DFS (Depth-First Search)';
    const queueStackName = payload.algo === 'bfs' ? 'Queue' : 'Stack';

    const panelItems = payload.algo === 'bfs' ? frame.queue : frame.queue;
    const slotCount = 6;
    const renderSlots = (items: number[], borderColor: string, textColor: string) => {
      const vals = items.slice(0, slotCount);
      while (vals.length < slotCount) vals.push(-1);
      return vals.map((v, i) => (
        <div
          key={`slot-${i}`}
          style={{
            width: '34px',
            height: '34px',
            border: `2px solid ${borderColor}`,
            borderRadius: '4px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '12px',
            fontWeight: 700,
            color: textColor,
            background: v === -1 ? 'transparent' : '#fff'
          }}
        >
          {v === -1 ? '' : v}
        </div>
      ));
    };

    return (
      <div style={{ padding: '20px' }}>
        <h3 style={{ textAlign: 'center', marginBottom: '20px', color: '#333' }}>
          {algoName} - Step {currentStep + 1} of {payload.frames.length}
        </h3>

        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr minmax(280px, 360px)',
          gap: '20px',
          marginBottom: '20px',
          alignItems: 'start'
        }}>
          {/* Graph Visualization */}
          <div style={{
            backgroundColor: '#f9fafb',
            borderRadius: '8px',
            border: '1px solid #e5e7eb',
            padding: '20px',
            minHeight: '350px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            <svg width="100%" height="350" viewBox="0 0 300 300" style={{ minWidth: '300px' }}>
              {/* Draw edges first */}
              {frame.edges.map((edge, idx) => {
                const fromNode = frame.nodes.find(n => n.id === edge.from);
                const toNode = frame.nodes.find(n => n.id === edge.to);
                if (!fromNode || !toNode) return null;

                return (
                  <line
                    key={`edge-${idx}`}
                    x1={fromNode.x}
                    y1={fromNode.y}
                    x2={toNode.x}
                    y2={toNode.y}
                    stroke="#ccc"
                    strokeWidth="2"
                    pointerEvents="none"
                  />
                );
              })}

              {/* Draw nodes */}
              {frame.nodes.map((node) => {
                const isVisited = frame.visited.includes(node.id);
                const isCurrent = node.id === frame.current;
                const isInQueue = frame.queue.includes(node.id);

                let bgColor = '#e0e7ff';
                if (isCurrent) {
                  bgColor = '#f59e0b';
                } else if (isVisited) {
                  bgColor = '#10b981';
                } else if (isInQueue) {
                  bgColor = '#3b82f6';
                }

                return (
                  <g key={`node-${node.id}`}>
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r="18"
                      fill={bgColor}
                      stroke="white"
                      strokeWidth="2"
                      style={{
                        filter: isCurrent ? 'drop-shadow(0 2px 8px rgba(0,0,0,0.3))' : 'none',
                        transition: 'all 0.3s ease'
                      }}
                    />
                    <text
                      x={node.x}
                      y={node.y}
                      textAnchor="middle"
                      dy="0.3em"
                      fill="white"
                      fontSize="14"
                      fontWeight="bold"
                      pointerEvents="none"
                    >
                      {node.id}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* State Panels */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ border: '1px solid #22c55e', borderRadius: '8px', padding: '10px' }}>
              <div style={{ fontWeight: 800, color: '#15803d', marginBottom: '8px' }}>Visited</div>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {renderSlots(frame.visited, '#22c55e', '#166534')}
              </div>
            </div>
            <div style={{ border: '1px solid #3b82f6', borderRadius: '8px', padding: '10px' }}>
              <div style={{ fontWeight: 800, color: '#1d4ed8', marginBottom: '8px' }}>
                {payload.algo === 'bfs' ? 'Queue' : 'Stack'}
              </div>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {renderSlots(panelItems, '#3b82f6', '#1e3a8a')}
              </div>
              <div style={{ marginTop: '6px', fontSize: '11px', color: '#64748b' }}>
                {payload.algo === 'bfs' ? 'FRONT at left' : 'TOP at right'}
              </div>
            </div>

            {/* Current Panel */}
            <div style={{
              backgroundColor: '#f59e0b15',
              border: '1px solid #f59e0b',
              borderRadius: '6px',
              padding: '12px',
              textAlign: 'center'
            }}>
              <div style={{ fontSize: '12px', fontWeight: 'bold', color: '#b45309', marginBottom: '4px' }}>
                PROCESSING
              </div>
              <div style={{
                fontSize: '24px',
                fontWeight: 'bold',
                color: '#d97706'
              }}>
                {frame.current !== undefined ? frame.current : '—'}
              </div>
            </div>
          </div>
        </div>

        {/* Legend */}
        <div style={{
          display: 'flex',
          gap: '16px',
          flexWrap: 'wrap',
          justifyContent: 'center',
          padding: '12px',
          backgroundColor: '#f3f4f6',
          borderRadius: '6px',
          fontSize: '12px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <div style={{ width: '16px', height: '16px', backgroundColor: '#e0e7ff', border: '1px solid #c7d2fe', borderRadius: '3px' }}></div>
            <span>Unvisited</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <div style={{ width: '16px', height: '16px', backgroundColor: '#3b82f6', border: '1px solid #1d4ed8', borderRadius: '3px' }}></div>
            <span>In {queueStackName}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <div style={{ width: '16px', height: '16px', backgroundColor: '#f59e0b', border: '1px solid #d97706', borderRadius: '3px' }}></div>
            <span>Current</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <div style={{ width: '16px', height: '16px', backgroundColor: '#10b981', border: '1px solid #059669', borderRadius: '3px' }}></div>
            <span>Visited</span>
          </div>
        </div>
      </div>
    );
  };

  if (payload.algo === 'bubble-sort' || payload.algo === 'selection-sort' || payload.algo === 'insertion-sort') {
    return renderSortingVisualization(payload as SortingPayload);
  } else if (payload.algo === 'bfs' || payload.algo === 'dfs') {
    return renderBFSDFSVisualization(payload as BFSPayload);
  } else if (payload.algo === 'bfs-path' || payload.algo === 'dijkstra-shortest-path') {
    return renderPathfindingVisualization(payload as GraphPayload);
  } else if (payload.algo === 'bst-insert') {
    return renderTreeVisualization(payload as TreePayload);
  } else if (payload.algo === 'linked-list') {
    return renderLinkedListVisualization(payload as LinkedListPayload);
  } else if (payload.algo === 'queue') {
    return renderQueueVisualization(payload as QueuePayload);
  } else if (payload.algo === 'stack') {
    return renderStackVisualization(payload as StackPayload);
  }

  return <div>Unsupported algorithm: {payload.algo}</div>;
}