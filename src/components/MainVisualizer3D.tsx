import { useEffect, useRef, useState } from 'react';

type SortFrame = {
  arr: number[];
  compare?: [number, number];
  swapped?: [number, number];
  sortedIndices: number[];
  log?: string;
};

type SortingPayload = {
  algo: 'bubble-sort' | 'selection-sort' | 'insertion-sort' | 'quick-sort' | 'merge-sort' | 'heap-sort';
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
  log?: string;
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
  log?: string;
};

type GridPathPayload = {
  algo: 'bfs-path' | 'dfs-path';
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
  frames: Array<{ visited: number[]; frontier: number[]; current?: number; distances: Record<number, number>; pathPrefix?: number[]; log?: string }>;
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
  log?: string;
};

type TreePayload = { algo: 'bst-insert'; inserts: number[]; frames: TreeFrame[] };

type LinkedListNode = { id: number; value: number };
type LinkedListFrame = {
  nodes: LinkedListNode[];
  currentIndex?: number;
  highlightIndices: number[];
  log?: string;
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
  log?: string;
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
  log?: string;
};

type StackPayload = {
  algo: 'stack';
  elements: StackElement[];
  frames: StackFrame[];
};

type Payload = SortingPayload | BFSPayload | GridPathPayload | DijkstraGraphPayload | TreePayload | LinkedListPayload | QueuePayload | StackPayload | any;

const STYLE_INJECTION = (
  <style dangerouslySetInnerHTML={{ __html: `
    @keyframes pulseGlow {
      0% { box-shadow: 0 0 0 0 rgba(99, 102, 241, 0.4); }
      70% { box-shadow: 0 0 0 10px rgba(99, 102, 241, 0); }
      100% { box-shadow: 0 0 0 0 rgba(99, 102, 241, 0); }
    }
    @keyframes pulseNodeGlow {
      0% { filter: drop-shadow(0 0 2px rgba(99, 102, 241, 0.4)); }
      50% { filter: drop-shadow(0 0 10px rgba(99, 102, 241, 0.8)); }
      100% { filter: drop-shadow(0 0 2px rgba(99, 102, 241, 0.4)); }
    }
    @keyframes scaleIn {
      0% { transform: scale(0.4); opacity: 0; }
      75% { transform: scale(1.08); }
      100% { transform: scale(1); opacity: 1; }
    }
    @keyframes slideDown {
      0% { transform: translateY(-30px); opacity: 0; }
      100% { transform: translateY(0); opacity: 1; }
    }
    @keyframes slideLeft {
      0% { transform: translateX(30px); opacity: 0; }
      100% { transform: translateX(0); opacity: 1; }
    }
    @keyframes flowDashes {
      to {
        stroke-dashoffset: -20;
      }
    }
    .animate-scale-in {
      animation: scaleIn 0.3s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
    }
    .animate-slide-down {
      animation: slideDown 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards;
    }
    .animate-slide-left {
      animation: slideLeft 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards;
    }
    .pulse-glow {
      animation: pulseGlow 1.8s infinite;
    }
    .pulse-node {
      animation: pulseNodeGlow 2s infinite;
    }
    .flow-edge {
      stroke-dasharray: 6;
      animation: flowDashes 1.2s linear infinite;
    }
    .glass-visualizer {
      background: var(--bg-glass);
      border: 1px solid var(--border-glass);
      box-shadow: var(--card-shadow);
      border-radius: 12px;
      backdrop-filter: var(--glass-blur);
    }
  `}} />
);

export default function MainVisualizer() {
  const [payload, setPayload] = useState<Payload>(null);
  const [currentStep, setCurrentStep] = useState(0);
  const treeContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    console.log('🎬 MainVisualizer mounted, setting up event listener');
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
      setCurrentStep(0);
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

  // Smoothly auto-scroll the BST canvas so the node being inserted/compared
  // stays in view, even when the tree grows larger than the visible area.
  useEffect(() => {
    if (!payload || payload.algo !== 'bst-insert') return;
    const container = treeContainerRef.current;
    if (!container) return;

    const frame = payload.frames?.[currentStep] || payload.frames?.[0];
    if (!frame) return;

    const focusId = frame.insertedId ?? frame.highlightIds?.[0];
    if (focusId == null) return;

    const target = container.querySelector(`[data-node-id="${focusId}"]`);
    if (target && typeof (target as any).scrollIntoView === 'function') {
      (target as Element).scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
    }
  }, [payload, currentStep]);

  if (!payload) {
    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100%',
        minHeight: '480px',
        padding: '40px',
        textAlign: 'center',
        color: 'var(--text-secondary)'
      }}>
        {STYLE_INJECTION}
        <div style={{ 
          fontSize: '64px', 
          marginBottom: '24px',
          animation: 'pulseNodeGlow 2.5s infinite'
        }}>🔮</div>
        <h2 style={{ 
          margin: '0 0 12px 0', 
          fontSize: '24px',
          fontWeight: 800,
          background: 'var(--accent-gradient)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent'
        }}>Algorithm Simulator</h2>
        <p style={{ margin: '0', fontSize: '15px', maxWidth: '380px', lineHeight: '1.5', color: 'var(--text-muted)' }}>
          Choose a simulation algorithm, adjust parameters, and click "Generate & Visualize" to begin simulation.
        </p>
      </div>
    );
  }

  const renderSVGDefs = () => (
    <defs>
      <linearGradient id="primaryGrad" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#818cf8" />
        <stop offset="100%" stopColor="#4f46e5" />
      </linearGradient>
      <linearGradient id="compareGrad" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#fbbf24" />
        <stop offset="100%" stopColor="#d97706" />
      </linearGradient>
      <linearGradient id="swapGrad" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#f43f5e" />
        <stop offset="100%" stopColor="#e11d48" />
      </linearGradient>
      <linearGradient id="sortedGrad" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#34d399" />
        <stop offset="100%" stopColor="#059669" />
      </linearGradient>
      
      <linearGradient id="startGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#f87171" />
        <stop offset="100%" stopColor="#dc2626" />
      </linearGradient>
      <linearGradient id="goalGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#c084fc" />
        <stop offset="100%" stopColor="#7c3aed" />
      </linearGradient>
      
      <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="4" stdDeviation="4" floodOpacity="0.25" floodColor="#000" />
      </filter>
      <filter id="glowAccent" x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation="5" result="blur" />
        <feComposite in="SourceGraphic" in2="blur" operator="over" />
      </filter>
    </defs>
  );

  const renderSortingVisualization = (payload: SortingPayload) => {
    const frame = payload.frames[currentStep] || payload.frames[0];
    if (!frame) return <div>No frame data</div>;

    const maxVal = Math.max(...frame.arr, 1);

    return (
      <div style={{ padding: '24px' }}>
        {STYLE_INJECTION}
        <h3 style={{ 
          textAlign: 'center', 
          marginBottom: '28px',
          fontWeight: 700,
          color: 'var(--text-primary)'
        }}>
          Sorting Progress: <span style={{ fontFamily: 'var(--font-mono)', fontSize: '15px', color: 'var(--accent)' }}>Step {currentStep + 1} / {payload.frames.length}</span>
        </h3>

        <div style={{
          display: 'flex',
          alignItems: 'end',
          justifyContent: 'center',
          gap: '6px',
          height: '320px',
          marginBottom: '32px',
          paddingBottom: '20px',
          borderBottom: '1px dashed var(--border-glass)'
        }}>
          {frame.arr.map((value, index) => {
            const isCompared = frame.compare?.includes(index);
            const isSwapped = frame.swapped?.includes(index);
            const isSorted = frame.sortedIndices.includes(index);
            const isPivot = (frame as any).pivotIndex === index;
            const inRange = (frame as any).range ? index >= (frame as any).range[0] && index <= (frame as any).range[1] : true;

            let barBg = 'url(#primaryGrad)';
            let filter = 'none';
            let opacity = '0.95';

            if (isSwapped) {
              barBg = 'url(#swapGrad)';
              filter = 'drop-shadow(0 0 8px rgba(244, 63, 94, 0.6))';
            } else if (isCompared) {
              barBg = 'url(#compareGrad)';
              filter = 'drop-shadow(0 0 8px rgba(251, 191, 36, 0.6))';
            } else if (isPivot) {
              barBg = 'linear-gradient(to top, #a78bfa, #7c3aed)';
              filter = 'drop-shadow(0 0 8px rgba(124, 58, 237, 0.6))';
            } else if (isSorted) {
              barBg = 'url(#sortedGrad)';
            } else if (payload.algo === 'quick-sort' && !inRange) {
              opacity = '0.3'; // dim elements outside active partitioning
            }

            return (
              <div
                key={index}
                style={{
                  flex: 1,
                  maxWidth: '36px',
                  minWidth: '10px',
                  background: barBg,
                  height: `${(value / maxVal) * 260}px`,
                  display: 'flex',
                  alignItems: 'end',
                  justifyContent: 'center',
                  color: 'white',
                  fontSize: '11px',
                  fontFamily: 'var(--font-mono)',
                  fontWeight: 'bold',
                  borderRadius: '6px 6px 0 0',
                  transition: 'height 0.25s cubic-bezier(0.4, 0, 0.2, 1), background-color 0.25s, filter 0.25s, opacity 0.25s',
                  position: 'relative',
                  filter: filter,
                  opacity,
                  borderTop: '2px solid rgba(255,255,255,0.2)'
                }}
              >
                <svg width="0" height="0" style={{ position: 'absolute' }}>
                  {renderSVGDefs()}
                </svg>
                <span style={{
                  position: 'absolute',
                  bottom: '-24px',
                  fontSize: '11px',
                  fontFamily: 'var(--font-mono)',
                  fontWeight: 600,
                  color: isSwapped || isCompared ? 'var(--text-primary)' : 'var(--text-muted)'
                }}>
                  {value}
                </span>
              </div>
            );
          })}
        </div>

        <div style={{ 
          display: 'flex', 
          justifyContent: 'center', 
          gap: '16px',
          fontSize: '13px',
          color: 'var(--text-secondary)',
          flexWrap: 'wrap'
        }}>
          {payload.algo === 'quick-sort' && (
            <div className="glass-visualizer" style={{ padding: '8px 16px', borderLeft: '3px solid #8b5cf6' }}>
              🎯 Violet: <strong>Pivot Element</strong>
            </div>
          )}
          {frame.compare && (
            <div className="glass-visualizer" style={{ padding: '8px 16px', borderLeft: '3px solid #fbbf24' }}>
              🔍 Comparing index <strong>{frame.compare[0]}</strong> & <strong>{frame.compare[1]}</strong>
            </div>
          )}
          {frame.swapped && (
            <div className="glass-visualizer" style={{ padding: '8px 16px', borderLeft: '3px solid #f43f5e' }}>
              🔄 Swapped index <strong>{frame.swapped[0]}</strong> and <strong>{frame.swapped[1]}</strong>
            </div>
          )}
          <div className="glass-visualizer" style={{ padding: '8px 16px', borderLeft: '3px solid #34d399' }}>
            ✅ Sorted: <strong>{frame.sortedIndices.length}</strong> / {frame.arr.length}
          </div>
        </div>
      </div>
    );
  };

  const renderBinarySearchVisualization = (payload: any) => {
    const frame = payload.frames[currentStep] || payload.frames[0];
    if (!frame) return <div>No frame data</div>;

    return (
      <div style={{ padding: '24px' }}>
        {STYLE_INJECTION}
        <h3 style={{ textAlign: 'center', marginBottom: '24px', fontWeight: 700 }}>
          Binary Search Simulator
        </h3>

        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '12px',
          minHeight: '160px',
          marginBottom: '28px',
          flexWrap: 'wrap',
          borderBottom: '1px dashed var(--border-glass)',
          paddingBottom: '20px'
        }}>
          {frame.arr.map((value: number, index: number) => {
            const isMid = frame.mid === index;
            const inRange = index >= frame.left && index <= frame.right;
            const isFound = frame.foundIndex === index;

            let bg = 'url(#primaryGrad)';
            let border = '1px solid var(--border-glass)';
            let opacity = '0.95';
            let shadow = 'var(--card-shadow)';
            let scale = 'scale(1)';

            if (isFound) {
              bg = 'url(#sortedGrad)';
              shadow = 'drop-shadow(0 0 10px rgba(16,185,129,0.7))';
              scale = 'scale(1.1)';
            } else if (isMid) {
              bg = 'url(#compareGrad)';
              shadow = 'drop-shadow(0 0 10px rgba(245,158,11,0.7))';
              scale = 'scale(1.1)';
            } else if (!inRange) {
              opacity = '0.3';
            }

            return (
              <div 
                key={index} 
                className="animate-scale-in"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '8px',
                  opacity,
                  transition: 'all 0.3s'
                }}
              >
                {/* Pointer Label above node */}
                <div style={{ 
                  height: '24px', 
                  fontSize: '11px', 
                  fontWeight: 800, 
                  color: isMid ? '#fbbf24' : 'var(--accent)',
                  fontFamily: 'var(--font-mono)'
                }}>
                  {frame.left === index && frame.right === index && 'L, R'}
                  {frame.left === index && frame.right !== index && 'L'}
                  {frame.right === index && frame.left !== index && 'R'}
                </div>

                {/* Box */}
                <div style={{
                  width: '48px',
                  height: '48px',
                  background: bg,
                  borderRadius: '10px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'white',
                  fontWeight: 700,
                  fontFamily: 'var(--font-mono)',
                  fontSize: '15px',
                  border,
                  boxShadow: shadow,
                  position: 'relative',
                  transform: scale,
                  transition: 'all 0.3s'
                }}>
                  {value}
                  {isMid && (
                    <div style={{
                      position: 'absolute',
                      bottom: '-18px',
                      fontSize: '9px',
                      fontWeight: 800,
                      color: '#fbbf24',
                      background: 'rgba(245,158,11,0.1)',
                      padding: '2px 4px',
                      borderRadius: '4px',
                      border: '1px solid #fbbf24'
                    }}>
                      MID
                    </div>
                  )}
                </div>

                {/* Index label below */}
                <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', marginTop: '4px' }}>
                  [{index}]
                </span>
              </div>
            );
          })}
        </div>

        {/* Legend */}
        <div style={{ textAlign: 'center', fontSize: '13px', color: 'var(--text-secondary)' }}>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '20px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <div style={{ width: '12px', height: '12px', background: 'linear-gradient(135deg, #818cf8, #6366f1)', borderRadius: '4px' }}></div>
              <span>L, R (Bounds)</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <div style={{ width: '12px', height: '12px', background: 'linear-gradient(135deg, #fbbf24, #d97706)', borderRadius: '4px' }}></div>
              <span>Calculated Mid</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <div style={{ width: '12px', height: '12px', background: 'linear-gradient(135deg, #34d399, #059669)', borderRadius: '4px' }}></div>
              <span>Found Match</span>
            </div>
          </div>
          <div style={{ marginTop: '12px', fontSize: '12px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
            Search Target: <strong>{payload.target}</strong>
          </div>
        </div>
      </div>
    );
  };

  const renderPathfindingVisualization = (payload: GridPathPayload | DijkstraGraphPayload) => {
    {STYLE_INJECTION}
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
        <div style={{ padding: '24px' }}>
          <h3 style={{ textAlign: 'center', marginBottom: '24px', fontWeight: 700 }}>
            Dijkstra Shortest Path Simulator
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 280px', gap: '24px', alignItems: 'start' }}>
            <div className="glass-visualizer" style={{ padding: '16px', overflow: 'hidden' }}>
              <svg width="100%" height="340" viewBox="0 0 300 300">
                {renderSVGDefs()}
                
                {/* Connections (Edges) */}
                {payload.edges.map((e, idx) => {
                  const a = nodeById.get(e.from);
                  const b = nodeById.get(e.to);
                  if (!a || !b) return null;
                  const active = onPath(e.from, e.to);
                  
                  return (
                    <g key={idx}>
                      <line 
                        x1={a.x} 
                        y1={a.y} 
                        x2={b.x} 
                        y2={b.y} 
                        stroke={active ? '#10b981' : 'var(--border-input)'} 
                        strokeWidth={active ? '4' : '2'}
                        className={active ? 'flow-edge' : ''}
                        style={{ transition: 'stroke 0.3s' }}
                      />
                      {active && (
                        <line 
                          x1={a.x} 
                          y1={a.y} 
                          x2={b.x} 
                          y2={b.y} 
                          stroke="#10b981" 
                          strokeWidth="8"
                          opacity="0.15"
                          filter="url(#glowAccent)"
                        />
                      )}
                      <rect 
                        x={(a.x + b.x) / 2 - 12} 
                        y={(a.y + b.y) / 2 - 9} 
                        width="24" 
                        height="16" 
                        rx="4" 
                        fill="var(--bg-glass-solid)" 
                        stroke="var(--border-glass)" 
                        strokeWidth="1"
                      />
                      <text 
                        x={(a.x + b.x) / 2} 
                        y={(a.y + b.y) / 2 + 3} 
                        fontSize="9" 
                        fontFamily="var(--font-mono)"
                        fontWeight="bold"
                        textAnchor="middle" 
                        fill="var(--text-secondary)"
                      >
                        {e.weight}
                      </text>
                    </g>
                  );
                })}

                {/* Nodes */}
                {payload.nodes.map((n) => {
                  const isCur = frame.current === n.id;
                  const isVis = frame.visited.includes(n.id);
                  const isStart = n.id === payload.start;
                  const isGoal = n.id === payload.goal;
                  const isPath = (frame.pathPrefix || []).includes(n.id);
                  
                  let fill = 'url(#primaryGrad)';
                  let filter = 'url(#shadow)';
                  
                  if (isCur) {
                    fill = 'url(#compareGrad)';
                    filter = 'drop-shadow(0 0 8px rgba(245, 158, 11, 0.7))';
                  } else if (isPath) {
                    fill = 'url(#sortedGrad)';
                    filter = 'drop-shadow(0 0 8px rgba(16, 185, 129, 0.7))';
                  } else if (isStart) {
                    fill = 'url(#startGrad)';
                    filter = 'drop-shadow(0 0 8px rgba(239, 68, 68, 0.7))';
                  } else if (isGoal) {
                    fill = 'url(#goalGrad)';
                    filter = 'drop-shadow(0 0 8px rgba(139, 92, 246, 0.7))';
                  } else if (isVis) {
                    fill = 'url(#primaryGrad)';
                  } else {
                    fill = 'var(--border-input)';
                  }

                  return (
                    <g key={n.id} className="animate-scale-in">
                      <circle 
                        cx={n.x} 
                        cy={n.y} 
                        r="18" 
                        fill={fill} 
                        stroke="var(--bg-glass-solid)" 
                        strokeWidth="2"
                        filter={filter}
                        style={{ transition: 'all 0.3s' }}
                      />
                      {isCur && (
                        <circle 
                          cx={n.x} 
                          cy={n.y} 
                          r="23" 
                          fill="none" 
                          stroke="#fbbf24" 
                          strokeWidth="1.5"
                          opacity="0.6"
                          className="pulse-node"
                        />
                      )}
                      <text 
                        x={n.x} 
                        y={n.y} 
                        dy="0.32em" 
                        textAnchor="middle" 
                        fill="#fff" 
                        fontSize="11" 
                        fontWeight="700"
                        fontFamily="var(--font-mono)"
                      >
                        {n.id}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
            
            {/* Dijkstra State metrics */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="glass-visualizer" style={{ padding: '16px', borderLeft: '4px solid #10b981' }}>
                <div style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px' }}>Visited Nodes</div>
                <div style={{ fontSize: '13px', fontWeight: 600, marginTop: '6px', fontFamily: 'var(--font-mono)' }}>
                  {frame.visited.length > 0 ? frame.visited.join(', ') : '—'}
                </div>
              </div>
              
              <div className="glass-visualizer" style={{ padding: '16px', borderLeft: '4px solid #4f46e5' }}>
                <div style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px' }}>Shortest Path Distance</div>
                <div style={{ fontSize: '24px', fontWeight: 800, marginTop: '4px', color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>
                  {Number.isFinite(payload.shortestDistance) ? `${payload.shortestDistance} units` : 'Calculating...'}
                </div>
              </div>
              
              <div className="glass-visualizer" style={{ padding: '16px', borderLeft: '4px solid #fbbf24' }}>
                <div style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px' }}>Current Path Track</div>
                <div style={{ fontSize: '12px', fontWeight: 600, marginTop: '6px', fontFamily: 'var(--font-mono)', color: 'var(--accent)' }}>
                  {(frame.pathPrefix || []).length > 0 ? (frame.pathPrefix || []).join(' → ') : 'Searching...'}
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    // Grid pathfinding rendering (BFS path)
    const frame = payload.frames[currentStep] || payload.frames[0];
    if (!frame) return <div>No frame data</div>;

    const cells = [];
    for (let i = 0; i < payload.w * payload.h; i++) {
      const isObstacle = payload.obstacles.includes(i);
      const isVisited = frame.visited.includes(i);
      const isFrontier = frame.frontier.includes(i);
      const isPath = frame.pathPrefix ? frame.pathPrefix.includes(i) : false;
      const isStart = i === payload.start;
      const isGoal = i === payload.goal;

      let cellType = '';
      let cellBg = 'var(--bg-input)';
      let cellLabel = '';
      let border = '1px solid var(--border-glass)';
      let shadow = 'none';

      if (isObstacle) {
        cellType = 'obstacle';
        cellBg = 'repeating-linear-gradient(45deg, #1e293b, #1e293b 8px, #0f172a 8px, #0f172a 16px)';
        border = '1px solid #0f172a';
      } else if (isStart) {
        cellType = 'start';
        cellBg = 'linear-gradient(135deg, #ef4444, #b91c1c)';
        cellLabel = 'S';
        shadow = '0 0 10px rgba(239,68,68,0.5)';
      } else if (isGoal) {
        cellType = 'goal';
        cellBg = 'linear-gradient(135deg, #c084fc, #7c3aed)';
        cellLabel = 'G';
        shadow = '0 0 10px rgba(124,58,237,0.5)';
      } else if (isPath) {
        cellType = 'path animate-scale-in';
        cellBg = 'linear-gradient(135deg, #34d399, #059669)';
        cellLabel = '✓';
        shadow = '0 0 8px rgba(16,185,129,0.4)';
      } else if (isFrontier) {
        cellType = 'frontier animate-scale-in';
        cellBg = 'linear-gradient(135deg, #fbbf24, #d97706)';
        cellLabel = '◆';
        shadow = '0 0 6px rgba(245,158,11,0.3)';
      } else if (isVisited) {
        cellType = 'visited animate-scale-in';
        cellBg = 'linear-gradient(135deg, #60a5fa, #2563eb)';
        cellLabel = '●';
      }

      cells.push({ index: i, cellType, cellBg, cellLabel, border, shadow });
    }

    return (
      <div style={{ padding: '24px' }}>
        <h3 style={{ textAlign: 'center', marginBottom: '24px', fontWeight: 700 }}>
          BFS Grid Pathfinding Simulator
        </h3>

        <div style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${payload.w}, minmax(36px, 1fr))`,
          gap: '6px',
          maxWidth: '540px',
          margin: '0 auto 28px',
          padding: '16px',
          borderRadius: '12px',
          background: 'var(--canvas-bg)',
          border: '1px solid var(--border-glass)',
          boxShadow: 'inset 0 2px 8px rgba(0,0,0,0.05)'
        }}>
          {cells.map((cell) => (
            <div
              key={cell.index}
              className={cell.cellType}
              style={{
                aspectRatio: '1',
                background: cell.cellBg,
                border: cell.border,
                borderRadius: '6px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '13px',
                color: 'white',
                fontWeight: 'bold',
                boxShadow: cell.shadow,
                transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                cursor: 'default'
              }}
            >
              {cell.cellLabel}
            </div>
          ))}
        </div>

        {/* Legend */}
        <div className="glass-visualizer" style={{ 
          padding: '16px',
          maxWidth: '540px',
          margin: '0 auto'
        }}>
          <div style={{ 
            display: 'flex', 
            justifyContent: 'center', 
            gap: '16px', 
            flexWrap: 'wrap',
            fontSize: '12px',
            fontWeight: 600,
            color: 'var(--text-secondary)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <div style={{ width: '16px', height: '16px', background: 'linear-gradient(135deg, #ef4444, #b91c1c)', borderRadius: '4px' }}></div>
              <span>Start</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <div style={{ width: '16px', height: '16px', background: 'linear-gradient(135deg, #c084fc, #7c3aed)', borderRadius: '4px' }}></div>
              <span>Goal</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <div style={{ width: '16px', height: '16px', background: 'linear-gradient(135deg, #34d399, #059669)', borderRadius: '4px' }}></div>
              <span>Path</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <div style={{ width: '16px', height: '16px', background: 'linear-gradient(135deg, #fbbf24, #d97706)', borderRadius: '4px' }}></div>
              <span>Frontier</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <div style={{ width: '16px', height: '16px', background: 'linear-gradient(135deg, #60a5fa, #2563eb)', borderRadius: '4px' }}></div>
              <span>Visited</span>
            </div>
          </div>
          <div style={{ 
            marginTop: '14px', 
            borderTop: '1px solid var(--border-glass)',
            paddingTop: '10px',
            textAlign: 'center',
            fontSize: '12px',
            color: 'var(--text-muted)',
            fontFamily: 'var(--font-mono)'
          }}>
            Visited: {frame.visited.length} cells | Frontier: {frame.frontier.length} cells
          </div>
        </div>
      </div>
    );
  };

  const renderTreeVisualization = (payload: TreePayload) => {
    const frame = payload.frames[currentStep] || payload.frames[0];
    if (!frame) return <div>No frame data</div>;

    // Overlap-free layout: position every node by its in-order index, which
    // guarantees correct left-to-right BST ordering with fixed, non-shrinking
    // spacing between siblings. This never collapses or overlaps subtrees no
    // matter how deep or unbalanced the tree becomes (unlike a recursive
    // halving-offset layout, which runs out of horizontal room within a few
    // levels and stacks nodes on top of each other).
    const NODE_R = 20;
    const SPACING_X = 76;
    const LEVEL_HEIGHT = 92;
    const PAD_X = 50;
    const PAD_Y = 46;

    const nodeById = new Map(frame.nodes.map((n) => [n.id, n]));
    const leftChild = new Map<number, number>();
    const rightChild = new Map<number, number>();
    frame.edges.forEach((edge) => {
      const parentNode = nodeById.get(edge.from);
      const childNode = nodeById.get(edge.to);
      if (!parentNode || !childNode) return;
      if (childNode.value < parentNode.value) leftChild.set(edge.from, edge.to);
      else rightChild.set(edge.from, edge.to);
    });

    const childIds = new Set(frame.edges.map((e) => e.to));
    const rootId = frame.nodes.find((n) => !childIds.has(n.id))?.id;

    const nodePositions = new Map<number, { x: number; y: number }>();
    let slotCount = 0;
    let maxDepth = 0;

    const layoutInOrder = (nodeId: number | undefined, depth: number) => {
      if (nodeId == null) return;
      layoutInOrder(leftChild.get(nodeId), depth + 1);
      nodePositions.set(nodeId, { x: slotCount * SPACING_X, y: depth * LEVEL_HEIGHT });
      slotCount += 1;
      maxDepth = Math.max(maxDepth, depth);
      layoutInOrder(rightChild.get(nodeId), depth + 1);
    };

    if (rootId != null) layoutInOrder(rootId, 0);

    const contentWidth = slotCount > 0 ? (slotCount - 1) * SPACING_X : 0;
    const contentHeight = slotCount > 0 ? maxDepth * LEVEL_HEIGHT : 0;
    const viewW = Math.max(360, contentWidth + PAD_X * 2 + NODE_R * 2);
    const viewH = Math.max(260, contentHeight + PAD_Y * 2 + NODE_R * 2);

    const mapPoint = (p: { x: number; y: number }) => ({ x: p.x + PAD_X, y: p.y + PAD_Y });

    return (
      <div style={{ padding: '24px' }}>
        {STYLE_INJECTION}
        <h3 style={{ textAlign: 'center', marginBottom: '8px', fontWeight: 700 }}>
          Binary Search Tree Insertion
        </h3>
        <p style={{ textAlign: 'center', marginBottom: '20px', fontSize: '12px', color: 'var(--text-muted)' }}>
          {slotCount > 0 ? `${slotCount} node${slotCount === 1 ? '' : 's'} placed - max depth ${maxDepth + 1}` : 'Waiting for the first insertion...'}
          {' '}| Scroll to explore the full tree
        </p>

        <div
          ref={treeContainerRef}
          className="glass-visualizer"
          style={{
            padding: '20px',
            overflow: 'auto',
            minHeight: '320px',
            maxHeight: '65vh',
            background: 'var(--canvas-bg)',
            scrollBehavior: 'smooth'
          }}
        >
          <svg
            width={viewW}
            height={viewH}
            viewBox={`0 0 ${viewW} ${viewH}`}
            style={{ display: 'block', margin: '0 auto' }}
          >
            {renderSVGDefs()}

            {/* Bezier Connectors */}
            {frame.edges.map((edge, idx) => {
              const fromPos = nodePositions.get(edge.from);
              const toPos = nodePositions.get(edge.to);
              if (!fromPos || !toPos) return null;

              const fromMapped = mapPoint(fromPos);
              const toMapped = mapPoint(toPos);

              const controlY = (fromMapped.y + toMapped.y) / 2;
              const dPath = `M ${fromMapped.x} ${fromMapped.y} C ${fromMapped.x} ${controlY}, ${toMapped.x} ${controlY}, ${toMapped.x} ${toMapped.y}`;

              const isLeft = leftChild.get(edge.from) === edge.to;

              return (
                <g key={`edge-${idx}`}>
                  <path
                    d={dPath}
                    fill="none"
                    stroke="var(--border-input)"
                    strokeWidth="2.5"
                    style={{ transition: 'd 0.4s cubic-bezier(0.4, 0, 0.2, 1), stroke 0.3s' }}
                  />
                  <g
                    transform={`translate(${(fromMapped.x + toMapped.x) / 2}, ${(fromMapped.y + toMapped.y) / 2})`}
                    style={{ transition: 'transform 0.4s cubic-bezier(0.4, 0, 0.2, 1)' }}
                  >
                    <circle r="8" fill="var(--bg-glass-solid)" stroke="var(--border-glass)" strokeWidth="1" />
                    <text
                      textAnchor="middle"
                      dy="0.32em"
                      fontSize="9"
                      fontWeight="800"
                      fill="var(--text-muted)"
                    >
                      {isLeft ? 'L' : 'R'}
                    </text>
                  </g>
                </g>
              );
            })}

            {/* Nodes */}
            {frame.nodes.map((node) => {
              const pos = nodePositions.get(node.id);
              if (!pos) return null;
              const mapped = mapPoint(pos);

              const isHighlighted = frame.highlightIds.includes(node.id);
              const isInserted = frame.insertedId === node.id;

              let fill = 'url(#primaryGrad)';
              let filter = 'url(#shadow)';
              let borderStroke = 'var(--bg-glass-solid)';

              if (isInserted) {
                fill = 'url(#sortedGrad)';
                filter = 'drop-shadow(0 0 10px rgba(16,185,129,0.7))';
              } else if (isHighlighted) {
                fill = 'url(#compareGrad)';
                filter = 'drop-shadow(0 0 10px rgba(245,158,11,0.7))';
              }

              return (
                <g
                  key={`node-${node.id}`}
                  data-node-id={node.id}
                  transform={`translate(${mapped.x}, ${mapped.y})`}
                  style={{ transition: 'transform 0.4s cubic-bezier(0.4, 0, 0.2, 1)' }}
                >
                  {/* Mount animation lives on this inner group (no transform
                      attribute of its own) so the CSS scale keyframes never
                      clash with - and silently discard - the outer group's
                      translate() positioning attribute. */}
                  <g className="animate-scale-in">
                    <circle
                      cx="0"
                      cy="0"
                      r={NODE_R}
                      fill={fill}
                      stroke={borderStroke}
                      strokeWidth="2"
                      filter={filter}
                      style={{ transition: 'fill 0.3s, filter 0.3s' }}
                    />
                    {isHighlighted && !isInserted && (
                      <circle
                        cx="0"
                        cy="0"
                        r={NODE_R + 5}
                        fill="none"
                        stroke="#fbbf24"
                        strokeWidth="1.5"
                        opacity="0.5"
                        className="pulse-node"
                      />
                    )}
                    <text
                      x="0"
                      y="0"
                      textAnchor="middle"
                      dy="0.32em"
                      fill="white"
                      fontSize="11"
                      fontWeight="800"
                      fontFamily="var(--font-mono)"
                      pointerEvents="none"
                    >
                      {node.value}
                    </text>
                  </g>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Legend */}
        <div style={{ textAlign: 'center', marginTop: '20px', fontSize: '13px', color: 'var(--text-secondary)' }}>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '20px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <div style={{ width: '16px', height: '16px', background: 'linear-gradient(135deg, #818cf8, #6366f1)', borderRadius: '50%' }}></div>
              <span>Active Nodes</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <div style={{ width: '16px', height: '16px', background: 'linear-gradient(135deg, #fbbf24, #d97706)', borderRadius: '50%' }}></div>
              <span>Comparing</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <div style={{ width: '16px', height: '16px', background: 'linear-gradient(135deg, #34d399, #059669)', borderRadius: '50%' }}></div>
              <span>Inserted</span>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderLinkedListVisualization = (payload: LinkedListPayload) => {
    const frame = payload.frames[currentStep] || payload.frames[0];
    if (!frame || !frame.nodes) return <div>No frame data</div>;

    return (
      <div style={{ padding: '24px' }}>
        {STYLE_INJECTION}
        <h3 style={{ textAlign: 'center', marginBottom: '24px', fontWeight: 700 }}>
          Linked List Simulator
        </h3>

        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '12px',
          marginBottom: '32px',
          padding: '24px',
          flexWrap: 'wrap',
          minHeight: '140px'
        }}>
          {frame.nodes.map((node, idx) => {
            const isHighlighted = frame.highlightIndices.includes(idx);
            
            return (
              <div key={node.id} style={{ display: 'flex', alignItems: 'center', gap: '12px' }} className="animate-scale-in">
                <div 
                  className="glass-visualizer"
                  style={{
                    display: 'flex',
                    border: isHighlighted ? '2px solid #fbbf24' : '1px solid var(--border-glass)',
                    borderRadius: '10px',
                    overflow: 'hidden',
                    width: '90px',
                    height: '52px',
                    boxShadow: isHighlighted ? '0 0 12px rgba(245,158,11,0.3)' : 'var(--card-shadow)',
                    transition: 'all 0.3s'
                  }}
                >
                  <div style={{
                    flex: 2,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: 'var(--font-mono)',
                    fontWeight: 700,
                    fontSize: '15px',
                    color: 'var(--text-primary)',
                    background: isHighlighted ? 'rgba(245,158,11,0.06)' : 'transparent'
                  }}>
                    {node.value}
                  </div>
                  <div style={{
                    flex: 1,
                    borderLeft: '1px solid var(--border-glass)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: 'var(--bg-input)',
                    fontSize: '10px',
                    color: 'var(--text-muted)',
                    fontFamily: 'var(--font-mono)',
                    fontWeight: 600
                  }}>
                    •
                  </div>
                </div>

                {idx < frame.nodes.length - 1 && (
                  <svg width="24" height="16" viewBox="0 0 24 16" fill="none">
                    <path d="M0 8H20M20 8L14 3M20 8L14 13" stroke="var(--text-muted)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </div>
            );
          })}
        </div>

        <div style={{ textAlign: 'center', fontSize: '13px', color: 'var(--text-secondary)' }}>
          <span className="complexity-badge">
            📍 Current Index: {frame.currentIndex !== undefined ? frame.currentIndex : '—'}
          </span>
        </div>
      </div>
    );
  };

  const renderQueueVisualization = (payload: QueuePayload) => {
    const frame = payload.frames[currentStep] || payload.frames[0];
    if (!frame) return <div>No frame data</div>;

    return (
      <div style={{ padding: '24px' }}>
        {STYLE_INJECTION}
        <h3 style={{ textAlign: 'center', marginBottom: '24px', fontWeight: 700 }}>
          Queue Visualizer (FIFO)
        </h3>

        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '140px',
          marginBottom: '28px'
        }}>
          <div 
            className="glass-visualizer"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              padding: '16px 24px',
              width: '100%',
              maxWidth: '680px',
              minHeight: '80px',
              borderTop: '2px solid var(--accent)',
              borderBottom: '2px solid var(--accent)',
              borderRadius: '0px',
              background: 'rgba(99, 102, 241, 0.03)',
              overflowX: 'auto',
              boxShadow: 'inset 0 4px 12px rgba(0,0,0,0.05)'
            }}
          >
            {frame.elements.length === 0 ? (
              <div style={{ color: 'var(--text-muted)', fontSize: '14px', width: '100%', textAlign: 'center', fontWeight: 500 }}>
                Empty Queue Buffer
              </div>
            ) : (
              frame.elements.map((elem, idx) => {
                const isFront = idx === frame.front;
                const isRear = idx === frame.rear;
                
                let tagColor = 'var(--accent)';
                if (isFront) tagColor = '#ef4444';
                else if (isRear) tagColor = '#10b981';

                return (
                  <div 
                    key={elem.id} 
                    className="animate-slide-left"
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '8px'
                    }}
                  >
                    <div style={{
                      width: '54px',
                      height: '54px',
                      background: isFront ? 'linear-gradient(135deg, #ef4444, #dc2626)' : 
                                  isRear ? 'linear-gradient(135deg, #34d399, #059669)' : 
                                  'linear-gradient(135deg, #818cf8, #6366f1)',
                      borderRadius: '10px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'white',
                      fontWeight: 700,
                      fontFamily: 'var(--font-mono)',
                      fontSize: '15px',
                      boxShadow: '0 4px 10px rgba(0,0,0,0.1)'
                    }}>
                      {elem.value}
                    </div>
                    {(isFront || isRear) && (
                      <span style={{ 
                        fontSize: '9px', 
                        fontWeight: 800, 
                        color: tagColor,
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px',
                        background: isFront ? 'rgba(239,68,68,0.1)' : 'rgba(16,185,129,0.1)',
                        padding: '2px 6px',
                        borderRadius: '4px',
                        border: `1px solid ${isFront ? '#fca5a5' : '#a7f3d0'}`
                      }}>
                        {isFront && 'Front'}
                        {isRear && 'Rear'}
                      </span>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div style={{ textAlign: 'center', fontSize: '13px', color: 'var(--text-secondary)' }}>
          <div className="complexity-badge" style={{ textTransform: 'capitalize' }}>
            Operation: <strong>{frame.operation || 'None'}</strong>
          </div>
        </div>
      </div>
    );
  };

  const renderStackVisualization = (payload: StackPayload) => {
    const frame = payload.frames[currentStep] || payload.frames[0];
    if (!frame) return <div>No frame data</div>;

    return (
      <div style={{ padding: '24px' }}>
        {STYLE_INJECTION}
        <h3 style={{ textAlign: 'center', marginBottom: '24px', fontWeight: 700 }}>
          Stack Visualizer (LIFO)
        </h3>

        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'flex-end',
          minHeight: '290px',
          marginBottom: '24px'
        }}>
          <div style={{
            display: 'flex',
            flexDirection: 'column-reverse',
            justifyContent: 'flex-start',
            gap: '8px',
            padding: '16px 12px 12px 12px',
            background: 'rgba(99, 102, 241, 0.03)',
            borderLeft: '4px solid var(--accent)',
            borderRight: '4px solid var(--accent)',
            borderBottom: '4px solid var(--accent)',
            borderBottomLeftRadius: '14px',
            borderBottomRightRadius: '14px',
            width: '130px',
            minHeight: '240px',
            boxShadow: 'inset 0 -8px 24px rgba(99, 102, 241, 0.04)'
          }}>
            {frame.elements.length === 0 ? (
              <div style={{ color: 'var(--text-muted)', fontSize: '12px', textAlign: 'center', margin: 'auto 0', fontWeight: 500 }}>
                Empty Stack
              </div>
            ) : (
              frame.elements.map((elem, idx) => {
                const isTop = idx === frame.top;
                return (
                  <div
                    key={elem.id}
                    className="animate-slide-down"
                    style={{
                      width: '100%',
                      padding: '12px 10px',
                      background: isTop ? 'linear-gradient(135deg, #34d399, #059669)' : 'linear-gradient(135deg, #818cf8, #6366f1)',
                      color: 'white',
                      borderRadius: '8px',
                      fontWeight: 700,
                      fontSize: '14px',
                      fontFamily: 'var(--font-mono)',
                      textAlign: 'center',
                      boxShadow: '0 2px 6px rgba(0,0,0,0.15)',
                      transition: 'all 0.3s',
                      position: 'relative'
                    }}
                  >
                    {elem.value}
                    {isTop && (
                      <span style={{
                        position: 'absolute',
                        right: '-50px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        fontSize: '9px',
                        fontWeight: 800,
                        color: '#10b981',
                        border: '1px solid #a7f3d0',
                        background: 'rgba(16,185,129,0.1)',
                        padding: '2px 5px',
                        borderRadius: '4px',
                        letterSpacing: '0.5px'
                      }}>
                        TOP
                      </span>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div style={{ textAlign: 'center', fontSize: '13px', color: 'var(--text-secondary)' }}>
          <div className="complexity-badge" style={{ textTransform: 'capitalize' }}>
            Operation: <strong>{frame.operation || 'None'}</strong>
          </div>
        </div>
      </div>
    );
  };

  const renderBFSDFSVisualization = (payload: BFSPayload) => {
    const frame = payload.frames[currentStep] || payload.frames[0];
    if (!frame) return <div>No frame data</div>;

    const algoName = payload.algo === 'bfs' ? 'BFS (Breadth-First Search)' : 'DFS (Depth-First Search)';
    const queueStackName = payload.algo === 'bfs' ? 'Queue' : 'Stack';

    const panelItems = frame.queue;
    const slotCount = 6;
    
    const renderSlots = (items: number[], borderColor: string, activeColor: string) => {
      const vals = items.slice(0, slotCount);
      while (vals.length < slotCount) vals.push(-1);
      
      return vals.map((v, i) => (
        <div
          key={`slot-${i}`}
          style={{
            width: '36px',
            height: '36px',
            border: `1px dashed ${v === -1 ? 'var(--border-glass)' : borderColor}`,
            borderRadius: '8px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '12px',
            fontFamily: 'var(--font-mono)',
            fontWeight: 700,
            color: 'white',
            background: v === -1 ? 'transparent' : activeColor,
            boxShadow: v !== -1 ? '0 2px 5px rgba(0,0,0,0.1)' : 'none',
            transition: 'all 0.3s'
          }}
        >
          {v === -1 ? '' : v}
        </div>
      ));
    };

    return (
      <div style={{ padding: '24px' }}>
        {STYLE_INJECTION}
        <h3 style={{ textAlign: 'center', marginBottom: '24px', fontWeight: 700 }}>
          {algoName} Traversal
        </h3>

        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 280px',
          gap: '24px',
          alignItems: 'start'
        }}>
          <div className="glass-visualizer" style={{
            padding: '16px',
            minHeight: '340px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'var(--canvas-bg)'
          }}>
            <svg width="100%" height="320" viewBox="0 0 300 300" style={{ minWidth: '280px' }}>
              {renderSVGDefs()}
              
              {/* Edges */}
              {frame.edges.map((edge, idx) => {
                const fromNode = frame.nodes.find(n => n.id === edge.from);
                const toNode = frame.nodes.find(n => n.id === edge.to);
                if (!fromNode || !toNode) return null;

                const isTraversed = frame.visited.includes(edge.from) && frame.visited.includes(edge.to);

                return (
                  <line
                    key={`edge-${idx}`}
                    x1={fromNode.x}
                    y1={fromNode.y}
                    x2={toNode.x}
                    y2={toNode.y}
                    stroke={isTraversed ? '#10b981' : 'var(--border-input)'}
                    strokeWidth={isTraversed ? '3' : '1.5'}
                    style={{ opacity: isTraversed ? 0.8 : 0.4, transition: 'all 0.3s' }}
                  />
                );
              })}

              {/* Nodes */}
              {frame.nodes.map((node) => {
                const isVisited = frame.visited.includes(node.id);
                const isCurrent = node.id === frame.current;
                const isInQueue = frame.queue.includes(node.id);

                let fill = 'var(--border-input)';
                let filter = 'url(#shadow)';
                
                if (isCurrent) {
                  fill = 'url(#compareGrad)';
                  filter = 'drop-shadow(0 0 8px rgba(245, 158, 11, 0.7))';
                } else if (isVisited) {
                  fill = 'url(#sortedGrad)';
                  filter = 'drop-shadow(0 0 8px rgba(16, 185, 129, 0.5))';
                } else if (isInQueue) {
                  fill = 'url(#primaryGrad)';
                }

                return (
                  <g key={`node-${node.id}`} className="animate-scale-in">
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r="16"
                      fill={fill}
                      stroke="var(--bg-glass-solid)"
                      strokeWidth="2"
                      filter={filter}
                      style={{ transition: 'all 0.3s' }}
                    />
                    {isCurrent && (
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r="21"
                        fill="none"
                        stroke="#fbbf24"
                        strokeWidth="1.5"
                        opacity="0.6"
                        className="pulse-node"
                      />
                    )}
                    <text
                      x={node.x}
                      y={node.y}
                      textAnchor="middle"
                      dy="0.32em"
                      fill={isCurrent || isVisited || isInQueue ? 'white' : 'var(--text-secondary)'}
                      fontSize="10"
                      fontWeight="800"
                      fontFamily="var(--font-mono)"
                    >
                      {node.id}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="glass-visualizer" style={{ padding: '16px', borderLeft: '4px solid #10b981' }}>
              <div style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '10px' }}>
                Visited History
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {renderSlots(frame.visited, '#10b981', 'linear-gradient(135deg, #34d399, #059669)')}
              </div>
            </div>

            <div className="glass-visualizer" style={{ padding: '16px', borderLeft: '4px solid #4f46e5' }}>
              <div style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '10px' }}>
                {queueStackName} State
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {renderSlots(panelItems, '#4f46e5', 'linear-gradient(135deg, #818cf8, #6366f1)')}
              </div>
              <div style={{ marginTop: '10px', fontSize: '10px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                {payload.algo === 'bfs' ? '← FRONT (Dequeue)' : '← TOP (Pop)'}
              </div>
            </div>

            <div className="glass-visualizer" style={{
              padding: '16px',
              textAlign: 'center',
              borderLeft: '4px solid #fbbf24',
              background: 'rgba(245, 158, 11, 0.02)'
            }}>
              <div style={{ fontSize: '11px', fontWeight: 800, color: '#b45309', textTransform: 'uppercase', letterSpacing: '1.5px', marginBottom: '4px' }}>
                Currently Processing
              </div>
              <div style={{
                fontSize: '28px',
                fontWeight: 800,
                color: '#d97706',
                fontFamily: 'var(--font-mono)'
              }}>
                {frame.current !== undefined ? frame.current : '—'}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderTerminalLog = (log: string) => {
    return (
      <div className="glass-visualizer" style={{
        margin: '0px 24px 24px 24px',
        padding: '12px 18px',
        background: 'rgba(7, 10, 18, 0.8)',
        borderLeft: '4px solid var(--accent)',
        fontFamily: 'var(--font-mono)',
        fontSize: '13px',
        lineHeight: '1.5',
        color: '#e2e8f0',
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        boxShadow: 'inset 0 2px 6px rgba(0,0,0,0.3)',
        transition: 'all 0.3s'
      }}>
        <span style={{ color: 'var(--accent)', fontWeight: 800 }}>&gt;_</span>
        <span style={{ flex: 1, color: 'var(--text-primary)' }}>{log || 'Initializing simulation...'}</span>
      </div>
    );
  };

  const renderVisualizationContent = () => {
    if (payload.algo === 'bubble-sort' || payload.algo === 'selection-sort' || payload.algo === 'insertion-sort' || payload.algo === 'quick-sort' || payload.algo === 'merge-sort' || payload.algo === 'heap-sort') {
      return renderSortingVisualization(payload as any);
    } else if (payload.algo === 'binary-search') {
      return renderBinarySearchVisualization(payload);
    } else if (payload.algo === 'bfs' || payload.algo === 'dfs') {
      return renderBFSDFSVisualization(payload as BFSPayload);
    } else if (payload.algo === 'bfs-path' || payload.algo === 'dfs-path' || payload.algo === 'dijkstra-shortest-path') {
      return renderPathfindingVisualization(payload as GridPathPayload | DijkstraGraphPayload);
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
  };

  const currentFrame = payload.frames[currentStep] || payload.frames[0];
  const currentLog = currentFrame?.log || '';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between' }}>
      <div style={{ flex: 1 }}>
        {renderVisualizationContent()}
      </div>
      {renderTerminalLog(currentLog)}
    </div>
  );
}