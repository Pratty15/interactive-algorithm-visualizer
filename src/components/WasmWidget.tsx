import { useMemo, useRef, useState } from 'react';

function fibJS(n: number) {
  let a = 0;
  let b = 1;
  for (let i = 0; i < n; i++) {
    const next = a + b;
    a = b;
    b = next;
  }
  return a;
}

export default function WasmWidget() {
  const wasmInstanceRef = useRef<WebAssembly.Instance | null>(null);
  const [n, setN] = useState(30);
  const [status, setStatus] = useState('WASM not loaded');
  const [output, setOutput] = useState<string>('');

  const wasmUrl = useMemo(() => '/wasm/compute.wasm', []);

  const loadWasm = async () => {
    try {
      setStatus(`Loading ${wasmUrl}...`);
      const res = await fetch(wasmUrl);
      if (!res.ok) {
        if (res.status === 404) {
          setStatus(`No WASM found at ${wasmUrl} (using JS fallback)`);
          wasmInstanceRef.current = null;
          return;
        }
        throw new Error(`HTTP ${res.status} while fetching ${wasmUrl}`);
      }
      const bytes = await res.arrayBuffer();
      const mod = await WebAssembly.instantiate(bytes, {});
      wasmInstanceRef.current = mod.instance;
      setStatus('WASM loaded (expects exported fib(n))');
    } catch (err: any) {
      wasmInstanceRef.current = null;
      setStatus(`WASM load failed: ${err?.message || String(err)}`);
    }
  };

  const compute = async () => {
    const wasm = wasmInstanceRef.current;
    if (!wasm) {
      setOutput(`fib(${n}) = ${fibJS(n)} (JS fallback)`);
      return;
    }

    const exp = wasm.exports as any;
    const fib = typeof exp?.fib === 'function' ? exp.fib : null;
    if (!fib) {
      setOutput(`fib(${n}) = ${fibJS(n)} (WASM missing export fib)`);
      return;
    }

    try {
      const v = fib(n);
      setOutput(`fib(${n}) = ${String(v)} (from WASM)`);
    } catch (err: any) {
      setOutput(`fib(${n}) = ${fibJS(n)} (WASM error: ${err?.message || String(err)})`);
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <label>
          n:
          <input
            style={{ marginLeft: 8 }}
            type="number"
            min={0}
            value={n}
            onChange={(e) => setN(Number(e.target.value))}
          />
        </label>
        <button type="button" onClick={loadWasm}>
          Load WASM
        </button>
        <button type="button" onClick={compute}>
          Compute
        </button>
      </div>
      <p style={{ marginTop: 12, marginBottom: 0 }}>{status}</p>
      <div id="wasm-output" style={{ marginTop: 12 }}>{output}</div>
    </div>
  );
}

