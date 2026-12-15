// Dedicated Web Worker for Pyodide 314.x (CPython 3.14 + NumPy)
// Lazy-loaded on first Run click so initial page load ships 0 MB of WASM.

const PYODIDE_BASE = 'https://cdn.jsdelivr.net/pyodide/v314.0.8/full/';

let pyodide = null;
let loadingPromise = null;
let numpyLoaded = false;

const SNAPSHOT_HELPER = `
import json as _nm_json
import math as _nm_math

def _nm_extract_snapshot(ns):
    scalar_keys = (
        'x', 'w', 'b', 'output', 'y_pred', 'y_true', 'loss', 'total_loss',
        'dw', 'db', 'db2', 'dloss_dy', 'lr', 'H',
        'b2', 'b_out', 'z', 'accepted', 'kept', 'wasted'
    )
    array_keys = (
        'X', 'Y_true', 'Y_pred', 'Z1', 'w1', 'b1', 'w2', 'z1', 'a1', 'W1', 'W2',
        'dw1', 'db1', 'dw2', 'da1', 'dz1', 'y_true', 'y_pred', 'data_x',
        'xs', 'ys', 'preds', 'outputs', 'weights', 'biases'
    )
    out = {}
    try:
        for k in scalar_keys:
            if k in ns:
                v = ns[k]
                if hasattr(v, 'item') and getattr(v, 'size', 2) == 1:
                    v = v.item()
                if isinstance(v, (int, float)) and not isinstance(v, bool):
                    if _nm_math.isfinite(float(v)):
                        out[k] = float(v)
        arrays = {}
        for k in array_keys:
            if k in ns:
                v = ns[k]
                if hasattr(v, 'tolist'):
                    size = getattr(v, 'size', 0)
                    if size <= 128:
                        arrays[k] = v.tolist()
                elif isinstance(v, (list, tuple)) and len(v) <= 128:
                    arrays[k] = list(v)
        if arrays:
            out['_arrays'] = arrays
    except Exception:
        pass
    return _nm_json.dumps(out)
`;

async function ensurePyodide() {
  if (pyodide) return pyodide;
  if (!loadingPromise) {
    self.postMessage({ type: 'status', status: 'loading', message: 'Loading Python 3.14 (Pyodide)...' });
    loadingPromise = (async () => {
      const mod = await import(`${PYODIDE_BASE}pyodide.mjs`);
      const instance = await mod.loadPyodide({ indexURL: PYODIDE_BASE });
      await instance.runPythonAsync(SNAPSHOT_HELPER);
      pyodide = instance;
      self.postMessage({ type: 'status', status: 'ready', message: 'Python 3.14 ready' });
      return instance;
    })();
  }
  return loadingPromise;
}

self.onmessage = async (event) => {
  const { id, type, code, checkCode } = event.data;

  if (type !== 'run') return;

  try {
    const py = await ensurePyodide();

    if (!numpyLoaded && /\bnumpy\b/.test(code)) {
      self.postMessage({ type: 'status', status: 'loading', message: 'Loading NumPy...' });
      await py.loadPackage('numpy');
      numpyLoaded = true;
      self.postMessage({ type: 'status', status: 'ready', message: 'Python 3.14 + NumPy ready' });
    } else if (/\bimport\b|\bfrom\b/.test(code)) {
      await py.loadPackagesFromImports(code);
    }

    const stdoutLines = [];
    const stderrLines = [];

    py.setStdout({
      batched: (text) => stdoutLines.push(text),
    });
    py.setStderr({
      batched: (text) => stderrLines.push(text),
    });

    const namespace = py.globals.get('dict')();
    const startTime = performance.now();

    try {
      await py.runPythonAsync(code, { globals: namespace });

      let snapshot = null;
      try {
        const extractor = py.globals.get('_nm_extract_snapshot');
        const jsonStr = extractor(namespace);
        snapshot = JSON.parse(jsonStr);
        if (extractor && typeof extractor.destroy === 'function') extractor.destroy();
      } catch {
        snapshot = null;
      }

      let checkPassed = null;
      let checkMessage = '';
      if (checkCode) {
        try {
          await py.runPythonAsync(checkCode, { globals: namespace });
          checkPassed = true;
          checkMessage = 'All checks passed!';
        } catch (checkErr) {
          checkPassed = false;
          const raw = String(checkErr?.message || checkErr);
          const lines = raw.trim().split('\n');
          checkMessage = lines[lines.length - 1] || raw;
        }
      }

      const elapsedMs = Math.round(performance.now() - startTime);
      self.postMessage({
        id,
        type: 'result',
        ok: true,
        stdout: stdoutLines.join('\n'),
        stderr: stderrLines.join('\n'),
        elapsedMs,
        checkPassed,
        checkMessage,
        snapshot,
      });
    } finally {
      namespace.destroy();
    }
  } catch (err) {
    self.postMessage({
      id,
      type: 'result',
      ok: false,
      stdout: '',
      stderr: String(err?.message || err),
      elapsedMs: 0,
      checkPassed: null,
      checkMessage: '',
      snapshot: null,
    });
  }
};
