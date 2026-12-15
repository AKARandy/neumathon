<script lang="ts">
  import { onMount } from 'svelte';

  // Live 60fps in-browser MLP fitting sin(x) on [-pi, pi]
  // Exact same math as python/07_working_mlp_sin.py — supports 1 or 2 hidden layers!

  const N = 64;
  const xs = Array.from({ length: N }, (_, i) => -Math.PI + (i / (N - 1)) * (2 * Math.PI));
  const ysTrue = xs.map((x) => Math.sin(x));

  // Deterministic PRNG (Mulberry32) so reset gives clean reproducible results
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

  let hiddenSize = $state(24);
  let depth = $state<1 | 2>(1);
  let lr = $state(0.012);
  let showPieces = $state(true);
  let isTraining = $state(false);
  let epoch = $state(0);
  let currentLoss = $state(0.5);
  let lossHistory = $state<number[]>([]);
  let seedCounter = $state(7);

  // Network parameters (1-hidden: W1[H], b1[H], W2[H], b2; 2-hidden adds Wm[H*H], bm[H])
  let W1: Float64Array = new Float64Array(0);
  let b1: Float64Array = new Float64Array(0);
  let Wm: Float64Array = new Float64Array(0);
  let bm: Float64Array = new Float64Array(0);
  let W2: Float64Array = new Float64Array(0);
  let b2 = 0;

  let preds = $state<number[]>(xs.map(() => 0));
  let pieceCurves = $state<number[][]>([]);

  let rafId: number | null = null;

  function initNetwork(nextSeed = seedCounter) {
    stopTraining();
    const rng = mulberry32(nextSeed);
    const H = hiddenSize;

    W1 = new Float64Array(H);
    b1 = new Float64Array(H);
    W2 = new Float64Array(H);
    b2 = 0;

    for (let j = 0; j < H; j++) {
      W1[j] = randn(rng) * 0.6;
      b1[j] = (rng() * 2 - 1) * 1.6;
      W2[j] = randn(rng) * 0.25;
    }

    if (depth === 2) {
      Wm = new Float64Array(H * H);
      bm = new Float64Array(H);
      const scale = Math.sqrt(2 / H) * 0.65;
      for (let i = 0; i < H * H; i++) Wm[i] = randn(rng) * scale;
      for (let j = 0; j < H; j++) bm[j] = 0;
    } else {
      Wm = new Float64Array(0);
      bm = new Float64Array(0);
    }

    epoch = 0;
    lossHistory = [];
    evaluate();
  }

  function evaluate() {
    const H = hiddenSize;
    const out = new Array<number>(N);
    let sumSq = 0;

    if (depth === 1) {
      const pieces: number[][] = [];
      const pieceLimit = Math.min(H, 14);
      for (let j = 0; j < pieceLimit; j++) pieces.push(new Array<number>(N));

      for (let i = 0; i < N; i++) {
        const x = xs[i];
        let y = b2;
        for (let j = 0; j < H; j++) {
          const z = W1[j] * x + b1[j];
          const contrib = z > 0 ? W2[j] * z : 0;
          y += contrib;
          if (j < pieceLimit) pieces[j][i] = contrib;
        }
        out[i] = y;
        const d = y - ysTrue[i];
        sumSq += d * d;
      }
      pieceCurves = pieces;
    } else {
      const a1 = new Float64Array(H);
      for (let i = 0; i < N; i++) {
        const x = xs[i];
        for (let j = 0; j < H; j++) {
          const z = W1[j] * x + b1[j];
          a1[j] = z > 0 ? z : 0;
        }
        let y = b2;
        for (let k = 0; k < H; k++) {
          let z2 = bm[k];
          const offset = k * H;
          for (let j = 0; j < H; j++) z2 += a1[j] * Wm[offset + j];
          const a2 = z2 > 0 ? z2 : 0;
          y += a2 * W2[k];
        }
        out[i] = y;
        const d = y - ysTrue[i];
        sumSq += d * d;
      }
      pieceCurves = [];
    }

    preds = out;
    currentLoss = sumSq / N;
    if (lossHistory.length === 0) {
      lossHistory = [currentLoss];
    }
  }

  function trainSteps(count: number) {
    const H = hiddenSize;
    const stepLr = lr;

    if (depth === 1) {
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
        let sumSq = 0;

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
          const diff = y - ysTrue[i];
          sumSq += diff * diff;
          const dlossDy = (2 * diff) / N;
          db2 += dlossDy;
          for (let j = 0; j < H; j++) {
            dW2[j] += a1[j] * dlossDy;
            if (z1[j] > 0) {
              const dz = dlossDy * W2[j];
              dW1[j] += x * dz;
              db1[j] += dz;
            }
          }
        }

        for (let j = 0; j < H; j++) {
          W1[j] -= stepLr * dW1[j];
          b1[j] -= stepLr * db1[j];
          W2[j] -= stepLr * dW2[j];
        }
        b2 -= stepLr * db2;
        epoch += 1;

        if (s === count - 1) {
          currentLoss = sumSq / N;
          lossHistory = [...lossHistory.slice(-79), currentLoss];
        }
      }
    } else {
      const dW1 = new Float64Array(H);
      const db1 = new Float64Array(H);
      const dWm = new Float64Array(H * H);
      const dbm = new Float64Array(H);
      const dW2 = new Float64Array(H);
      const z1 = new Float64Array(H);
      const a1 = new Float64Array(H);
      const z2 = new Float64Array(H);
      const a2 = new Float64Array(H);
      const da1 = new Float64Array(H);

      for (let s = 0; s < count; s++) {
        dW1.fill(0);
        db1.fill(0);
        dWm.fill(0);
        dbm.fill(0);
        dW2.fill(0);
        let db2 = 0;
        let sumSq = 0;

        for (let i = 0; i < N; i++) {
          const x = xs[i];
          for (let j = 0; j < H; j++) {
            const z = W1[j] * x + b1[j];
            z1[j] = z;
            a1[j] = z > 0 ? z : 0;
          }
          let y = b2;
          for (let k = 0; k < H; k++) {
            let sum = bm[k];
            const off = k * H;
            for (let j = 0; j < H; j++) sum += a1[j] * Wm[off + j];
            z2[k] = sum;
            a2[k] = sum > 0 ? sum : 0;
            y += a2[k] * W2[k];
          }

          const diff = y - ysTrue[i];
          sumSq += diff * diff;
          const dlossDy = (2 * diff) / N;
          db2 += dlossDy;
          da1.fill(0);

          for (let k = 0; k < H; k++) {
            dW2[k] += a2[k] * dlossDy;
            if (z2[k] > 0) {
              const dz2 = dlossDy * W2[k];
              dbm[k] += dz2;
              const off = k * H;
              for (let j = 0; j < H; j++) {
                dWm[off + j] += a1[j] * dz2;
                da1[j] += Wm[off + j] * dz2;
              }
            }
          }

          for (let j = 0; j < H; j++) {
            if (z1[j] > 0) {
              dW1[j] += x * da1[j];
              db1[j] += da1[j];
            }
          }
        }

        for (let j = 0; j < H; j++) {
          W1[j] -= stepLr * dW1[j];
          b1[j] -= stepLr * db1[j];
          bm[j] -= stepLr * dbm[j];
          W2[j] -= stepLr * dW2[j];
        }
        for (let idx = 0; idx < H * H; idx++) {
          Wm[idx] -= stepLr * dWm[idx];
        }
        b2 -= stepLr * db2;
        epoch += 1;

        if (s === count - 1) {
          currentLoss = sumSq / N;
          lossHistory = [...lossHistory.slice(-79), currentLoss];
        }
      }
    }

    evaluate();
  }

  function loop() {
    if (!isTraining) return;
    trainSteps(depth === 1 ? 12 : 6);
    if (epoch >= 4000 || !Number.isFinite(currentLoss)) {
      stopTraining();
      return;
    }
    rafId = requestAnimationFrame(loop);
  }

  function toggleTrain() {
    if (isTraining) {
      stopTraining();
    } else {
      isTraining = true;
      rafId = requestAnimationFrame(loop);
    }
  }

  function stopTraining() {
    isTraining = false;
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function reseed() {
    seedCounter += 1;
    initNetwork(seedCounter);
  }

  function setDepth(nextDepth: 1 | 2) {
    depth = nextDepth;
    initNetwork(seedCounter);
  }

  function handleHiddenChange() {
    initNetwork(seedCounter);
  }

  onMount(() => {
    initNetwork(7);
    return () => stopTraining();
  });

  // Main plot: x in [-pi, pi], y in [-1.5, 1.5]
  const W = 560;
  const H = 260;
  const pad = { top: 18, right: 20, bottom: 32, left: 42 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const sx = (val: number) => pad.left + ((val + Math.PI) / (2 * Math.PI)) * plotW;
  const sy = (val: number) => pad.top + ((1.5 - Math.max(-1.6, Math.min(1.6, val))) / 3.0) * plotH;

  function toPath(arr: number[]): string {
    return arr
      .map((y, i) => `${i === 0 ? 'M' : 'L'} ${sx(xs[i]).toFixed(1)} ${sy(y).toFixed(1)}`)
      .join(' ');
  }

  const sinPath = toPath(ysTrue);
  const predPath = $derived(toPath(preds));
  const piecePaths = $derived(pieceCurves.map((arr) => toPath(arr)));

  // Sparkline for loss history
  const sparkPath = $derived.by(() => {
    if (lossHistory.length < 2) return '';
    const maxL = Math.max(0.05, ...lossHistory);
    return lossHistory
      .map((v, i) => {
        const px = (i / (lossHistory.length - 1)) * 180;
        const py = 44 - (Math.min(maxL, v) / maxL) * 38;
        return `${i === 0 ? 'M' : 'L'} ${px.toFixed(1)} ${py.toFixed(1)}`;
      })
      .join(' ');
  });

  const paramCount = $derived(
    depth === 1 ? hiddenSize * 3 + 1 : hiddenSize * 2 + hiddenSize * hiddenSize + hiddenSize + hiddenSize + 1
  );
</script>

<figure class="viz-card" id="viz-sin-mlp">
  <div class="viz-head">
    <div>
      <div class="viz-title">Live MLP Lab · Straight ReLU Hinges Folding Into <code>sin(x)</code></div>
      <div class="viz-sub">
        Real gradient descent running live in your browser: <code>1 → {depth === 1 ? hiddenSize : `${hiddenSize} → ${hiddenSize}`} → 1</code> ({paramCount} weights & biases).
      </div>
    </div>

    <div class="seg-tabs" role="tablist">
      <button type="button" role="tab" aria-selected={depth === 1} class:active={depth === 1} onclick={() => setDepth(1)}>
        1 Hidden Layer
      </button>
      <button type="button" role="tab" aria-selected={depth === 2} class:active={depth === 2} onclick={() => setDepth(2)}>
        2 Hidden Layers
      </button>
    </div>
  </div>

  <svg viewBox={`0 0 ${W} ${H}`} class="plot-svg" role="img" aria-label="Live MLP approximating sin(x) from ReLU pieces">
    <clipPath id="clip-sin">
      <rect x={pad.left} y={pad.top} width={plotW} height={plotH} />
    </clipPath>

    <!-- Axes -->
    <line x1={pad.left} y1={sy(0)} x2={W - pad.right} y2={sy(0)} stroke="var(--border-strong)" />
    <line x1={sx(0)} y1={pad.top} x2={sx(0)} y2={H - pad.bottom} stroke="var(--border-strong)" />

    <text x={sx(-Math.PI)} y={H - 10} text-anchor="middle" class="axis-lbl">-π</text>
    <text x={sx(-Math.PI / 2)} y={H - 10} text-anchor="middle" class="axis-lbl">-π/2</text>
    <text x={sx(0)} y={H - 10} text-anchor="middle" class="axis-lbl">0</text>
    <text x={sx(Math.PI / 2)} y={H - 10} text-anchor="middle" class="axis-lbl">π/2</text>
    <text x={sx(Math.PI)} y={H - 10} text-anchor="middle" class="axis-lbl">π</text>

    {#each [-1, 0, 1] as ty}
      <text x={pad.left - 8} y={sy(ty) + 4} text-anchor="end" class="axis-lbl">{ty}</text>
    {/each}

    <g clip-path="url(#clip-sin)">
      <!-- Individual hidden ReLU pieces (visible in 1-hidden-layer mode!) -->
      {#if depth === 1 && showPieces}
        {#each piecePaths as pp}
          <path d={pp} fill="none" stroke="var(--var-w)" stroke-width="1" opacity="0.28" />
        {/each}
      {/if}

      <!-- True sin(x) target -->
      <path d={sinPath} fill="none" stroke="var(--text-muted)" stroke-width="2.2" stroke-dasharray="6 5" />

      <!-- MLP prediction -->
      <path d={predPath} fill="none" stroke="var(--var-y)" stroke-width="3" />
    </g>

    <text x={W - pad.right} y={pad.top + 12} text-anchor="end" class="axis-lbl">
      dashed = sin(x) · solid = MLP y_pred
    </text>
  </svg>

  <div class="lab-controls">
    <div class="lab-buttons">
      <button type="button" id="mlp-train-btn" class="btn-primary" onclick={toggleTrain}>
        {isTraining ? 'Pause Training' : epoch === 0 ? 'Train MLP Live' : 'Resume Training'}
      </button>
      <button type="button" id="mlp-step-btn" class="btn-secondary" onclick={() => trainSteps(25)}>
        +25 Epochs
      </button>
      <button type="button" id="mlp-reset-btn" class="btn-secondary" onclick={reseed}>
        Reset Weights
      </button>
    </div>

    <div class="lab-metrics">
      <div class="metric">
        <span class="metric-lbl">Epoch</span>
        <span class="metric-val">{epoch}</span>
      </div>
      <div class="metric">
        <span class="metric-lbl">MSE Loss</span>
        <span class="metric-val v-loss">
          {Number.isFinite(currentLoss) ? currentLoss.toFixed(5) : 'NaN (lr too high!)'}
        </span>
      </div>
      <svg viewBox="0 0 184 48" class="spark-svg" aria-label="Loss history sparkline">
        <rect x="0" y="0" width="184" height="48" rx="6" fill="var(--surface-subtle)" stroke="var(--border)" />
        {#if sparkPath}
          <path d={sparkPath} fill="none" stroke="var(--var-loss)" stroke-width="1.8" transform="translate(2, 1)" />
        {/if}
      </svg>
    </div>
  </div>

  <div class="sliders-two">
    <label class="slider-row">
      <span>Hidden neurons <code>H</code></span>
      <input id="slider-mlp-h" type="range" min="4" max="48" step="4" bind:value={hiddenSize} onchange={handleHiddenChange} />
      <span class="slider-val">{hiddenSize}</span>
    </label>

    <label class="slider-row">
      <span>Learning rate <code>lr</code></span>
      <input id="slider-mlp-lr" type="range" min="0.002" max="0.04" step="0.002" bind:value={lr} />
      <span class="slider-val">{lr.toFixed(3)}</span>
    </label>
  </div>

  {#if depth === 1}
    <label class="parts-toggle">
      <input type="checkbox" bind:checked={showPieces} />
      <span>Show faint individual hidden ReLU pieces summing up into the wave</span>
    </label>
  {/if}
</figure>

<style>
  .plot-svg {
    width: 100%;
    height: auto;
    display: block;
    margin: 0.4rem 0 0.75rem;
  }

  .axis-lbl {
    font-family: var(--font-mono);
    font-size: 10.5px;
    fill: var(--text-muted);
  }

  .lab-controls {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.85rem;
    padding: 0.75rem 0;
    border-top: 1px solid var(--border);
    border-bottom: 1px solid var(--border);
    margin-bottom: 0.75rem;
  }

  .lab-buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 0.45rem;
  }

  .lab-metrics {
    display: flex;
    align-items: center;
    gap: 1rem;
    flex-wrap: wrap;
  }

  .metric {
    display: flex;
    flex-direction: column;
    gap: 0.08rem;
  }

  .metric-lbl {
    font-family: var(--font-mono);
    font-size: 0.68rem;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--text-muted);
  }

  .metric-val {
    font-family: var(--font-mono);
    font-size: 0.9rem;
    font-weight: 700;
  }

  .spark-svg {
    width: 140px;
    height: 36px;
    display: block;
  }

  .sliders-two {
    display: grid;
    grid-template-columns: 1fr;
    gap: 0.75rem 1.75rem;
  }

  @media (min-width: 640px) {
    .sliders-two {
      grid-template-columns: 1fr 1fr;
    }
  }

  .parts-toggle {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    margin-top: 0.7rem;
    font-size: 0.82rem;
    color: var(--text-muted);
    cursor: pointer;
  }
</style>
