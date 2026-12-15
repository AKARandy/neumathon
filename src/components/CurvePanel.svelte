<script lang="ts">
  import { onMount } from 'svelte';
  import type { ParsedNetwork } from '../lib/codeParser';
  import type { PySnapshot } from '../lib/pyodideClient';

  interface Props {
    parsed: ParsedNetwork;
    snapshot: PySnapshot | null;
  }

  let { parsed, snapshot }: Props = $props();

  // ---- Step 7 sin(x) MLP live canvas engine ----
  const N = 60;
  const xs = Array.from({ length: N }, (_, i) => -Math.PI + (i / (N - 1)) * (2 * Math.PI));
  const ysTrue = xs.map((x) => Math.sin(x));

  function mulberry32(seed: number) {
    let a = seed >>> 0;
    return () => {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function randn(rng: () => number): number {
    const u1 = Math.max(1e-7, rng());
    const u2 = rng();
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  }

  let isTraining = $state(false);
  let epoch = $state(0);
  let mseLoss = $state(0.5);
  let preds = $state<number[]>(xs.map(() => 0));
  let pieceCurves = $state<number[][]>([]);
  let lastSnapshotUsed = $state(false);

  let W1 = new Float64Array(0);
  let b1 = new Float64Array(0);
  let W2 = new Float64Array(0);
  let b2 = 0;
  let activeH = $state(32);
  let rafId: number | null = null;

  function stopTraining() {
    isTraining = false;
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function initMlp(H: number) {
    stopTraining();
    activeH = H;
    lastSnapshotUsed = false;
    const rng = mulberry32(7);
    W1 = new Float64Array(H);
    b1 = new Float64Array(H);
    W2 = new Float64Array(H);
    b2 = 0;

    for (let j = 0; j < H; j++) {
      W1[j] = randn(rng) * 0.6;
      b1[j] = (rng() * 2 - 1) * 1.5;
      W2[j] = randn(rng) * 0.25;
    }
    epoch = 0;
    evaluateMlp();
  }

  function evaluateMlp() {
    const H = activeH;
    const out = new Array<number>(N);
    const pieces: number[][] = [];
    const limit = Math.min(H, 10);
    for (let j = 0; j < limit; j++) pieces.push(new Array<number>(N));

    let sumSq = 0;
    for (let i = 0; i < N; i++) {
      const x = xs[i];
      let y = b2;
      for (let j = 0; j < H; j++) {
        const z = W1[j] * x + b1[j];
        const contrib = z > 0 ? W2[j] * z : 0;
        y += contrib;
        if (j < limit) pieces[j][i] = contrib;
      }
      out[i] = y;
      sumSq += (y - ysTrue[i]) ** 2;
    }
    preds = out;
    pieceCurves = pieces;
    mseLoss = sumSq / N;
  }

  function trainChunk(count: number) {
    const H = activeH;
    const lr = Math.max(0.001, Math.min(0.1, parsed.mlpSummary.lr || 0.01));
    const dW1 = new Float64Array(H);
    const db1 = new Float64Array(H);
    const dW2 = new Float64Array(H);
    const z1 = new Float64Array(H);
    const a1 = new Float64Array(H);

    for (let s = 0; s < count; s++) {
      dW1.fill(0);
      db1.fill(0);
      dW2.fill(0);
      let db2 = 0;
      for (let i = 0; i < N; i++) {
        const x = xs[i];
        let y = b2;
        for (let j = 0; j < H; j++) {
          const z = W1[j] * x + b1[j];
          z1[j] = z;
          const a = z > 0 ? z : 0;
          a1[j] = a;
          y += a * W2[j];
        }
        const dloss = (2 * (y - ysTrue[i])) / N;
        db2 += dloss;
        for (let j = 0; j < H; j++) {
          dW2[j] += a1[j] * dloss;
          if (z1[j] > 0) {
            const dz = dloss * W2[j];
            dW1[j] += x * dz;
            db1[j] += dz;
          }
        }
      }
      for (let j = 0; j < H; j++) {
        W1[j] -= lr * dW1[j];
        b1[j] -= lr * db1[j];
        W2[j] -= lr * dW2[j];
      }
      b2 -= lr * db2;
      epoch += 1;
    }
    lastSnapshotUsed = false;
    evaluateMlp();
  }

  function loop() {
    if (!isTraining) return;
    trainChunk(25);
    if (epoch >= 3000 || !Number.isFinite(mseLoss)) {
      stopTraining();
      return;
    }
    rafId = requestAnimationFrame(loop);
  }

  function toggleTrain() {
    if (isTraining) stopTraining();
    else {
      if (lastSnapshotUsed) initMlp(parsed.mlpSummary.H);
      isTraining = true;
      rafId = requestAnimationFrame(loop);
    }
  }

  onMount(() => {
    initMlp(parsed.mlpSummary.H);
    return () => stopTraining();
  });

  // Sync if user edits H in code
  $effect(() => {
    const codeH = parsed.mlpSummary.H;
    if (parsed.mode === 'mlp_sin' && codeH !== activeH) {
      initMlp(codeH);
    }
  });

  // Reflect actual Pyodide output arrays whenever Step 7 Run completes
  $effect(() => {
    const arrs = snapshot?._arrays as Record<string, unknown> | undefined;
    if (parsed.mode === 'mlp_sin' && arrs && Array.isArray(arrs.pred)) {
      const pyPred = (arrs.pred as number[][]).map((row) => (Array.isArray(row) ? Number(row[0]) : Number(row)));
      if (pyPred.length === N) {
        stopTraining();
        preds = pyPred;
        mseLoss = typeof snapshot?.loss === 'number' ? snapshot.loss : mseLoss;
        epoch = 3000;
        lastSnapshotUsed = true;
      }
    }
  });

  // Plot geometry for Step 4 ReLU curve
  const W = 520;
  const H = 174;
  const pad = { top: 14, right: 18, bottom: 26, left: 36 };
  const pW = W - pad.left - pad.right;
  const pH = H - pad.top - pad.bottom;

  const rx = (v: number) => pad.left + ((v + 2.5) / 6.0) * pW;
  const ry = (v: number) => pad.top + ((5.5 - Math.max(-3.5, Math.min(5.5, v))) / 9.0) * pH;

  function buildReluPath(fn: (x: number) => number): string {
    const pts: string[] = [];
    for (let i = 0; i <= 90; i++) {
      const xi = -2.5 + (i / 90) * 6.0;
      pts.push(`${i === 0 ? 'M' : 'L'} ${rx(xi).toFixed(1)} ${ry(fn(xi)).toFixed(1)}`);
    }
    return pts.join(' ');
  }

  // Plot geometry for Step 7 sin(x)
  const sx = (v: number) => pad.left + ((v + Math.PI) / (2 * Math.PI)) * pW;
  const sy = (v: number) => pad.top + ((1.4 - Math.max(-1.5, Math.min(1.5, v))) / 2.8) * pH;
  const toSinPath = (arr: number[]) =>
    arr.map((v, i) => `${i === 0 ? 'M' : 'L'} ${sx(xs[i]).toFixed(1)} ${sy(v).toFixed(1)}`).join(' ');
  const targetSinPath = toSinPath(ysTrue);
</script>

<div class="cp-panel">
  {#if parsed.mode === 'relu_curve' && parsed.reluCurve}
    {@const rc = parsed.reluCurve}
    {@const rawPath = buildReluPath((x) => rc.w * x + rc.b)}
    {@const outPath = buildReluPath((x) => { const z = rc.w * x + rc.b; return rc.useRelu ? Math.max(0, z) : z; })}
    <div class="cp-head">
      <span>ReLU + Bias Curve · y = {rc.useRelu ? 'ReLU(' : ''}{rc.w.toFixed(1)}x {rc.b >= 0 ? '+' : '-'} {Math.abs(rc.b).toFixed(1)}{rc.useRelu ? ')' : ''}</span>
      {#if rc.useRelu && rc.hingeX !== null}
        <span class="tok-bias">bend at x = {rc.hingeX.toFixed(2)}</span>
      {:else if !rc.useRelu}
        <span class="tok-weight">no ReLU = straight line</span>
      {/if}
    </div>

    <svg viewBox={`0 0 ${W} ${H}`} class="cp-svg" role="img" aria-label="ReLU and bias curve">
      <clipPath id="clip-relu-c"><rect x={pad.left} y={pad.top} width={pW} height={pH} /></clipPath>
      <line x1={pad.left} y1={ry(0)} x2={W - pad.right} y2={ry(0)} stroke="#393B40" />
      <line x1={rx(0)} y1={pad.top} x2={rx(0)} y2={H - pad.bottom} stroke="#393B40" />

      {#each [-2, -1, 0, 1, 2, 3] as tx}
        <text x={rx(tx)} y={H - 8} text-anchor="middle" class="ax-txt">{tx}</text>
      {/each}
      {#each [-2, 0, 2, 4] as ty}
        <text x={pad.left - 8} y={ry(ty) + 4} text-anchor="end" class="ax-txt">{ty}</text>
      {/each}

      <g clip-path="url(#clip-relu-c)">
        {#if rc.useRelu}
          <path d={rawPath} fill="none" stroke="#CF8E6D" stroke-width="1.5" stroke-dasharray="4 4" opacity="0.55" />
        {/if}
        <path d={outPath} fill="none" stroke="#6AAB73" stroke-width="2.6" />

        {#each rc.sampleX as xv}
          {@const zv = rc.w * xv + rc.b}
          {@const yv = rc.useRelu ? Math.max(0, zv) : zv}
          <circle cx={rx(xv)} cy={ry(yv)} r="3.2" fill="#6AAB73" />
        {/each}

        {#if rc.useRelu && rc.hingeX !== null && rc.hingeX >= -2.5 && rc.hingeX <= 3.5}
          <circle cx={rx(rc.hingeX)} cy={ry(0)} r="5.5" fill="#2AACB8" stroke="#1E1F22" stroke-width="1.5" />
        {/if}
      </g>
    </svg>
  {:else}
    <div class="cp-head">
      <div class="cp-title-row">
        <span>sin(x) Fit ({activeH} ReLU pieces)</span>
        <span class="cp-metrics">
          epoch <strong>{epoch}</strong> · <span class="tok-loss">loss {Number.isFinite(mseLoss) ? mseLoss.toFixed(4) : 'NaN'}</span>
        </span>
      </div>
      <div class="cp-btns">
        <button id="mlp-train-btn" type="button" class="pc-btn-green" onclick={toggleTrain}>
          {isTraining ? 'Pause' : epoch === 0 ? 'Train Live' : 'Resume'}
        </button>
        <button id="mlp-reset-btn" type="button" class="pc-btn" onclick={() => initMlp(parsed.mlpSummary.H)}>
          Reset
        </button>
      </div>
    </div>

    <svg viewBox={`0 0 ${W} ${H}`} class="cp-svg" role="img" aria-label="MLP fitting sin(x)">
      <clipPath id="clip-sin-c"><rect x={pad.left} y={pad.top} width={pW} height={pH} /></clipPath>
      <line x1={pad.left} y1={sy(0)} x2={W - pad.right} y2={sy(0)} stroke="#393B40" />
      <line x1={sx(0)} y1={pad.top} x2={sx(0)} y2={H - pad.bottom} stroke="#393B40" />

      <text x={sx(-Math.PI)} y={H - 8} text-anchor="middle" class="ax-txt">-π</text>
      <text x={sx(0)} y={H - 8} text-anchor="middle" class="ax-txt">0</text>
      <text x={sx(Math.PI)} y={H - 8} text-anchor="middle" class="ax-txt">π</text>
      {#each [-1, 0, 1] as ty}
        <text x={pad.left - 8} y={sy(ty) + 4} text-anchor="end" class="ax-txt">{ty}</text>
      {/each}

      <g clip-path="url(#clip-sin-c)">
        {#if !lastSnapshotUsed}
          {#each pieceCurves as pc}
            <path d={toSinPath(pc)} fill="none" stroke="#CF8E6D" stroke-width="1" opacity="0.28" />
          {/each}
        {/if}
        <path d={targetSinPath} fill="none" stroke="#9AA7B0" stroke-width="1.8" stroke-dasharray="5 4" />
        <path d={toSinPath(preds)} fill="none" stroke="#6AAB73" stroke-width="2.6" />
      </g>
    </svg>
  {/if}
</div>

<style>
  .cp-panel {
    padding: 10px 14px 8px;
    background: var(--pc-editor);
    border-bottom: 1px solid var(--pc-border);
  }

  .cp-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 6px;
    font-size: 12px;
    font-weight: 600;
    color: var(--pc-text);
  }

  .cp-title-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
  }

  .cp-metrics {
    font-family: var(--font-mono);
    font-weight: 500;
    color: var(--pc-muted);
  }

  .cp-btns {
    display: flex;
    gap: 6px;
  }

  .pc-btn-green {
    border: none;
    background: var(--pc-green);
    color: #fff;
    font-size: 12px;
    font-weight: 600;
    padding: 4px 10px;
    border-radius: 5px;
    cursor: pointer;
  }

  .pc-btn-green:hover {
    background: var(--pc-green-hover);
  }

  .pc-btn {
    border: 1px solid var(--pc-border);
    background: var(--pc-chrome);
    color: var(--pc-text);
    font-size: 12px;
    font-weight: 600;
    padding: 4px 10px;
    border-radius: 5px;
    cursor: pointer;
  }

  .cp-svg {
    width: 100%;
    height: auto;
    display: block;
  }

  .ax-txt {
    font-family: var(--font-mono);
    font-size: 12px;
    fill: var(--pc-muted);
  }
</style>
