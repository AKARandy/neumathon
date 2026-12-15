// Shared singleton bridge to the Pyodide 314.x Web Worker.

export type PyodideStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface PyodideStatusState {
  status: PyodideStatus;
  message: string;
}

export interface PySnapshot {
  [key: string]: number | Record<string, unknown> | undefined;
  _arrays?: Record<string, unknown>;
}

export interface PyRunResult {
  ok: boolean;
  stdout: string;
  stderr: string;
  elapsedMs: number;
  checkPassed: boolean | null;
  checkMessage: string;
  snapshot?: PySnapshot | null;
}

interface PendingJob {
  resolve: (result: PyRunResult) => void;
  reject: (err: Error) => void;
}

let worker: Worker | null = null;
let jobCounter = 0;
const pending = new Map<number, PendingJob>();
const statusListeners = new Set<(state: PyodideStatusState) => void>();
let currentStatus: PyodideStatusState = { status: 'idle', message: 'Python 3.14 (loads on Run)' };

function emitStatus(next: PyodideStatusState) {
  currentStatus = next;
  for (const fn of statusListeners) fn(next);
}

export function onPyodideStatus(fn: (state: PyodideStatusState) => void): () => void {
  statusListeners.add(fn);
  fn(currentStatus);
  return () => statusListeners.delete(fn);
}

function getWorkerUrl(): string {
  const base = import.meta.env.BASE_URL || '/';
  const normalized = base.endsWith('/') ? base : `${base}/`;
  return `${normalized}pyodide-worker.js`;
}

function getWorker(): Worker {
  if (worker) return worker;

  worker = new Worker(getWorkerUrl(), { type: 'module' });
  worker.onmessage = (event) => {
    const data = event.data;
    if (data.type === 'status') {
      emitStatus({ status: data.status, message: data.message });
      return;
    }
    if (data.type === 'result') {
      const job = pending.get(data.id);
      if (job) {
        pending.delete(data.id);
        job.resolve({
          ok: data.ok,
          stdout: data.stdout,
          stderr: data.stderr,
          elapsedMs: data.elapsedMs,
          checkPassed: data.checkPassed,
          checkMessage: data.checkMessage,
          snapshot: data.snapshot ?? null,
        });
      }
    }
  };
  worker.onerror = (err) => {
    const detail = err.message || (err.filename ? `Worker error in ${err.filename}` : 'Python worker failed to start');
    worker = null;
    emitStatus({ status: 'error', message: detail });
    for (const [, job] of pending) {
      job.reject(new Error(detail));
    }
    pending.clear();
  };
  return worker;
}

export function runPython(code: string, checkCode?: string): Promise<PyRunResult> {
  return new Promise((resolve, reject) => {
    const id = ++jobCounter;
    pending.set(id, { resolve, reject });
    getWorker().postMessage({ id, type: 'run', code, checkCode });
  });
}

export function restartPythonWorker() {
  if (worker) {
    worker.terminate();
    worker = null;
  }
  for (const [, job] of pending) {
    job.resolve({
      ok: false,
      stdout: '',
      stderr: 'Execution stopped — Python runtime restarted.',
      elapsedMs: 0,
      checkPassed: null,
      checkMessage: '',
      snapshot: null,
    });
  }
  pending.clear();
  emitStatus({ status: 'idle', message: 'Runtime reset (loads on Run)' });
}
