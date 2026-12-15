// Shared singleton bridge to the Pyodide 314.x Web Worker.
// Keeps one Python + NumPy runtime warm across every interactive code cell on the page.

import { pyodideStatus } from './stores';

export interface PyRunResult {
  ok: boolean;
  stdout: string;
  stderr: string;
  elapsedMs: number;
  checkPassed: boolean | null;
  checkMessage: string;
}

interface PendingJob {
  resolve: (result: PyRunResult) => void;
  reject: (err: Error) => void;
}

let worker: Worker | null = null;
let jobCounter = 0;
const pending = new Map<number, PendingJob>();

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
      pyodideStatus.set({ status: data.status, message: data.message });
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
        });
      }
    }
  };
  worker.onerror = (err) => {
    const msg = err.message || 'Python worker crashed';
    pyodideStatus.set({ status: 'error', message: msg });
    for (const [, job] of pending) {
      job.reject(new Error(msg));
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
    });
  }
  pending.clear();
  pyodideStatus.set({ status: 'idle', message: 'Runtime reset (loads on next Run)' });
}
