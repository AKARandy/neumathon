// Dedicated Web Worker for Pyodide 314.x (CPython 3.14 + NumPy)
// Lazy-loaded on first Run click so initial page load ships 0 MB of WASM.

const PYODIDE_BASE = 'https://cdn.jsdelivr.net/pyodide/v314.0.8/full/';

let pyodide = null;
let loadingPromise = null;
let numpyLoaded = false;

async function ensurePyodide() {
  if (pyodide) return pyodide;
  if (!loadingPromise) {
    self.postMessage({ type: 'status', status: 'loading', message: 'Loading Python 3.14 (Pyodide)...' });
    loadingPromise = (async () => {
      const mod = await import(`${PYODIDE_BASE}pyodide.mjs`);
      const instance = await mod.loadPyodide({ indexURL: PYODIDE_BASE });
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
    });
  }
};
