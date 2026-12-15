<script lang="ts">
  import { onMount } from 'svelte';
  import type { ParsedNetwork } from '../lib/codeParser';

  interface Props {
    parsed: ParsedNetwork;
  }

  let { parsed }: Props = $props();

  // Interactive JS MLP sandbox state for Lesson 11 (H hidden ReLU neurons fitting sin(x))
  let activeH = $state(20);
  let epoch = $state(0);
  let currentLoss = $state(0.5);
  let training = $state(false);
  let trainTimer: ReturnType<typeof setInterval> | null = null;

  const N_TRAIN = 48;
  const xsTrain = Array.from({ length: N_TRAIN }, (_, i) => -Math.PI + (i / (N_TRAIN - 1)) * 2 * Math.PI);
  const ysTrain = xsTrain.map((x) => Math.sin(x));

  let w1 = $state<number[]>([]);
  let b1 = $state<number[]>([]);
  let w2 = $state<number[]>([]);
  let b2 = $state(0);

  const initWeights = (H: number) => {
    const nw1: number[] = [];
    const nb1: number[] = [];
    const nw2: number[] = [];
    for (let j = 0; j < H; j++) {
      // Spread deterministic initial hinges across [-pi, pi] for clean fast convergence
      nw1.push((j % 2 === 0 ? 1 : -1) * (0.7 + ((j * 17) % 10) * 0.08));
      nb1.push(-Math.PI + ((j + 0.5) / H) * 2 * Math.PI);
      nw2.push((j % 2 === 0 ? 1 : -1) * 0.18);
    }
    w1 = nw1;
    b1 = nb1;
    w2 = nw2;
    b2 = 0;
    epoch = 0;
    currentLoss = evalLoss(nw1, nb1, nw2, 0);
  };

  const forwardOne = (x: number, lw1: number[], lb1: number[], lw2: number[], lb2: number) => {
    let sum = lb2;
    for (let j = 0; j < lw1.length; j++) {
      const z = lw1[j] * x + lb1[j];
      if (z > 0) sum += z * lw2[j];
    }
    return sum;
  };

  const evalLoss = (lw1: number[], lb1: number[], lw2: number[], lb2: number) => {
    let tot = 0;
    for (let i = 0; i < N_TRAIN; i++) {
      const diff = forwardOne(xsTrain[i], lw1, lb1, lw2, lb2) - ysTrain[i];
      tot += diff * diff;
    }
    return tot / N_TRAIN;
  };

  const stepTrain = (iters: number, lrVal: number) => {
    const H = w1.length;
    if (H === 0) return;
    const nw1 = [...w1];
    const nb1 = [...b1];
    const nw2 = [...w2];
    let nb2 = b2;
    const lrUse = Math.max(0.004, Math.min(0.05, lrVal));

    for (let it = 0; it < iters; it++) {
      const dw1 = new Array(H).fill(0);
      const db1 = new Array(H).fill(0);
      const dw2 = new Array(H).fill(0);
      let db2 = 0;

      for (let i = 0; i < N_TRAIN; i++) {
        const x = xsTrain[i];
        const y = ysTrain[i];
        const z1: number[] = new Array(H);
        const a1: number[] = new Array(H);
        let yp = nb2;
        for (let j = 0; j < H; j++) {
          const z = nw1[j] * x + nb1[j];
          z1[j] = z;
          const a = z > 0 ? z : 0;
          a1[j] = a;
          yp += a * nw2[j];
        }
        const dl = (2 * (yp - y)) / N_TRAIN;
        db2 += dl;
        for (let j = 0; j < H; j++) {
          dw2[j] += a1[j] * dl;
          if (z1[j] > 0) {
            const dz = dl * nw2[j];
            dw1[j] += x * dz;
            db1[j] += dz;
          }
        }
      }

      for (let j = 0; j < H; j++) {
        nw1[j] -= lrUse * dw1[j];
        nb1[j] -= lrUse * db1[j];
        nw2[j] -= lrUse * dw2[j];
      }
      nb2 -= lrUse * db2;
    }

    w1 = nw1;
    b1 = nb1;
    w2 = nw2;
    b2 = nb2;
    epoch += iters;
    currentLoss = evalLoss(nw1, nb1, nw2, nb2);
  };

  const stopTrain = () => {
    training = false;
    if (trainTimer) {
      clearInterval(trainTimer);
      trainTimer = null;
    }
  };

  const toggleTrain = () => {
    if (training) {
      stopTrain();
      return;
    }
    training = true;
    trainTimer = setInterval(() => {
      stepTrain(25, parsed.mlpSummary.lr);
      if (epoch >= 2500) stopTrain();
    }, 55);
  };

  onMount(() => {
    activeH = parsed.mlpSummary.H || 20;
    initWeights(activeH);
    stepTrain(350, 0.018);
    return () => stopTrain();
  });

  // Coordinate helpers for curve SVG (280 x 146)
  const mapX = (xv: number, xMin: number, xMax: number) => 28 + ((xv - xMin) / (xMax - xMin)) * 234;
  const mapY = (yv: number, yMin: number, yMax: number) => 126 - ((yv - yMin) / (yMax - yMin)) * 104;
</script>

{#if parsed.mode === 'relu_curve' && parsed.reluCurve}
  {@const rc = parsed.reluCurve}
  {@const ptsLinear = Array.from({ length: 40 }, (_, i) => {
    const xv = -3 + (i / 39) * 7;
    const yv = Math.max(-4, Math.min(7, rc.w * xv + rc.b));
    return `${mapX(xv, -3, 4).toFixed(1)},${mapY(yv, -4, 7).toFixed(1)}`;
  }).join(' ')}
  {@const ptsRelu = Array.from({ length: 70 }, (_, i) => {
    const xv = -3 + (i / 69) * 7;
    const yv = Math.max(-4, Math.min(7, rc.useRelu ? Math.max(0, rc.w * xv + rc.b) : rc.w * xv + rc.b));
    return `${mapX(xv, -3, 4).toFixed(1)},${mapY(yv, -4, 7).toFixed(1)}`;
  }).join(' ')}
  {@const hx = rc.hingeX !== null && rc.hingeX >= -3 && rc.hingeX <= 4 ? rc.hingeX : null}

  <div class="curve-shell">
    <div class="curve-hdr">
      <span class="curve-title">ReLU + Bias Hinge Curve</span>
      {#if !rc.hasBias}
        <span class="hinge-badge muted">No bias b -> hinge stuck at x = 0.0</span>
      {:else if hx !== null}
        <span class="hinge-badge">Bias b = {rc.b.toFixed(1)} slides bend to x = {hx.toFixed(2)}</span>
      {/if}
    </div>

    <svg viewBox="0 0 280 144" class="curve-svg" role="img" aria-label="ReLU hinge plot">
      <!-- Zero axes -->
      <line x1="28" y1={mapY(0, -4, 7)} x2="262" y2={mapY(0, -4, 7)} stroke="#393B40" stroke-width="1" />
      <line x1={mapX(0, -3, 4)} y1="18" x2={mapX(0, -3, 4)} y2="128" stroke="#393B40" stroke-width="1" />

      {#if rc.useRelu}
        <polyline points={ptsLinear} fill="none" stroke="#7A7E85" stroke-width="1.4" stroke-dasharray="4 3" />
      {/if}
      <polyline points={ptsRelu} fill="none" stroke="#6AAB73" stroke-width="2.6" />

      {#if hx !== null && rc.useRelu}
        <circle cx={mapX(hx, -3, 4)} cy={mapY(0, -4, 7)} r="5" fill="#2AACB8" stroke="#1E1F22" stroke-width="1.5" />
        <text x={mapX(hx, -3, 4)} y="139" text-anchor="middle" class="axis-txt" fill="#2AACB8">
          x={hx.toFixed(2)}
        </text>
      {/if}
    </svg>
  </div>

{:else if parsed.mode === 'two_layer_list' && parsed.twoLayer}
  {@const t = parsed.twoLayer}
  {@const xMin = -2.0}
  {@const xMax = 3.0}
  {@const yMin = -2.5}
  {@const yMax = 2.5}
  {@const sumPts = Array.from({ length: 60 }, (_, i) => {
    const xv = xMin + (i / 59) * (xMax - xMin);
    let yv = t.b2;
    for (let j = 0; j < t.w1.length; j++) {
      const a = Math.max(0, xv * t.w1[j] + (t.b1[j] ?? 0));
      yv += a * (t.w2[j] ?? 0);
    }
    return `${mapX(xv, xMin, xMax).toFixed(1)},${mapY(Math.max(yMin, Math.min(yMax, yv)), yMin, yMax).toFixed(1)}`;
  }).join(' ')}

  <div class="curve-shell">
    <div class="curve-hdr">
      <span class="curve-title">2-Layer Curve · ReLU Hinges Fold Into a Tent</span>
      <span class="hinge-badge">Dashed: individual neurons · Solid: combined y_pred</span>
    </div>

    <svg viewBox="0 0 280 144" class="curve-svg" role="img" aria-label="2-layer combined tent curve">
      <line x1="28" y1={mapY(0, yMin, yMax)} x2="262" y2={mapY(0, yMin, yMax)} stroke="#393B40" stroke-width="1" />
      <line x1={mapX(0, xMin, xMax)} y1="18" x2={mapX(0, xMin, xMax)} y2="128" stroke="#393B40" stroke-width="1" />

      {#each t.w1 as w1j, j}
        {@const ptsPart = Array.from({ length: 50 }, (_, i) => {
          const xv = xMin + (i / 49) * (xMax - xMin);
          const a = Math.max(0, xv * w1j + (t.b1[j] ?? 0));
          const contrib = a * (t.w2[j] ?? 0);
          return `${mapX(xv, xMin, xMax).toFixed(1)},${mapY(Math.max(yMin, Math.min(yMax, contrib)), yMin, yMax).toFixed(1)}`;
        }).join(' ')}
        <polyline
          points={ptsPart}
          fill="none"
          stroke={j % 2 === 0 ? '#2AACB8' : '#CF8E6D'}
          stroke-width="1.4"
          stroke-dasharray="3 3"
          opacity="0.7"
        />
      {/each}

      {#if t.y_pred !== null}
        <polyline points={sumPts} fill="none" stroke="#6AAB73" stroke-width="2.6" />
        <circle
          cx={mapX(Math.max(xMin, Math.min(xMax, t.x)), xMin, xMax)}
          cy={mapY(Math.max(yMin, Math.min(yMax, t.y_pred)), yMin, yMax)}
          r="4.5"
          fill="#56A8F5"
          stroke="#1E1F22"
          stroke-width="1.4"
        />
      {/if}
    </svg>
  </div>

{:else if parsed.mode === 'mlp_sin'}
  {@const hasPyRun = Boolean(parsed.mlpSummary.xs && parsed.mlpSummary.preds && parsed.mlpSummary.xs.length > 4)}
  {@const sinPts = Array.from({ length: 64 }, (_, i) => {
    const xv = -Math.PI + (i / 63) * 2 * Math.PI;
    return `${mapX(xv, -Math.PI, Math.PI).toFixed(1)},${mapY(Math.sin(xv), -1.35, 1.35).toFixed(1)}`;
  }).join(' ')}
  {@const predPts = hasPyRun
    ? parsed.mlpSummary.xs!
        .map((xv, i) => {
          const yv = Math.max(-1.35, Math.min(1.35, parsed.mlpSummary.preds![i] ?? 0));
          return `${mapX(xv, -Math.PI, Math.PI).toFixed(1)},${mapY(yv, -1.35, 1.35).toFixed(1)}`;
        })
        .join(' ')
    : Array.from({ length: 64 }, (_, i) => {
        const xv = -Math.PI + (i / 63) * 2 * Math.PI;
        const yv = Math.max(-1.35, Math.min(1.35, forwardOne(xv, w1, b1, w2, b2)));
        return `${mapX(xv, -Math.PI, Math.PI).toFixed(1)},${mapY(yv, -1.35, 1.35).toFixed(1)}`;
      }).join(' ')}

  <div class="curve-shell">
    <div class="curve-hdr">
      <span class="curve-title">sin(x) Fit · {hasPyRun ? 'From Pure Python Run!' : 'Live ReLU Sandbox'}</span>
      {#if hasPyRun}
        <span class="hinge-badge">Python preds plotted ({parsed.mlpSummary.preds?.length} pts)</span>
      {:else}
        <span class="hinge-badge">Epoch {epoch} · MSE {currentLoss.toFixed(4)}</span>
      {/if}
    </div>

    {#if !hasPyRun}
      <div class="mlp-controls">
        <label class="h-slider">
          <span>H = {activeH}</span>
          <input
            type="range"
            min="4"
            max="32"
            step="2"
            value={activeH}
            oninput={(e) => {
              stopTrain();
              activeH = parseInt((e.target as HTMLInputElement).value, 10);
              initWeights(activeH);
            }}
          />
        </label>
        <button type="button" class="pc-mini-btn green" onclick={toggleTrain}>
          {training ? '⏸ Pause' : '▶ Train Live'}
        </button>
        <button
          type="button"
          class="pc-mini-btn"
          onclick={() => {
            stopTrain();
            initWeights(activeH);
          }}
        >
          Reset
        </button>
      </div>
    {/if}

    <svg viewBox="0 0 280 144" class="curve-svg" role="img" aria-label="MLP fitting sin(x)">
      <line x1="28" y1={mapY(0, -1.35, 1.35)} x2="262" y2={mapY(0, -1.35, 1.35)} stroke="#393B40" stroke-width="1" />
      <polyline points={sinPts} fill="none" stroke="#868A91" stroke-width="1.6" stroke-dasharray="4 3" />
      <polyline points={predPts} fill="none" stroke="#6AAB73" stroke-width="2.5" />
      <text x="145" y="139" text-anchor="middle" class="axis-txt" fill="#868A91">
        Gray dashed: sin(x) · Green: MLP y_pred
      </text>
    </svg>
  </div>
{/if}

<style>
  .curve-shell {
    background: var(--pc-console);
    border-bottom: 1px solid var(--pc-border);
    padding: 10px 14px 12px;
  }

  .curve-hdr {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 8px;
    flex-wrap: wrap;
  }

  .curve-title {
    font-size: 12px;
    font-weight: 600;
    color: var(--pc-text);
  }

  .hinge-badge {
    font-family: var(--font-mono);
    font-size: 11px;
    color: #2aacb8;
    background: rgba(42, 172, 184, 0.12);
    border: 1px solid rgba(42, 172, 184, 0.3);
    padding: 2px 7px;
    border-radius: 4px;
  }

  .hinge-badge.muted {
    color: #e5c07b;
    background: rgba(229, 192, 123, 0.1);
    border-color: rgba(229, 192, 123, 0.3);
  }

  .mlp-controls {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 8px;
    flex-wrap: wrap;
  }

  .h-slider {
    display: flex;
    align-items: center;
    gap: 6px;
    font-family: var(--font-mono);
    font-size: 11.5px;
    color: var(--pc-text);
  }

  .pc-mini-btn {
    border: 1px solid var(--pc-border);
    background: var(--pc-chrome);
    color: var(--pc-text);
    border-radius: 4px;
    padding: 3px 9px;
    font-size: 11.5px;
    font-weight: 600;
    cursor: pointer;
  }

  .pc-mini-btn.green {
    background: var(--pc-green);
    border-color: var(--pc-green);
    color: #ffffff;
  }

  .curve-svg {
    width: 100%;
    max-width: 420px;
    height: auto;
    display: block;
    margin: 0 auto;
    background: var(--pc-editor);
    border: 1px solid var(--pc-border);
    border-radius: 6px;
  }

  .axis-txt {
    font-family: var(--font-mono);
    font-size: 10px;
  }
</style>
