<script lang="ts">
  let useRelu = $state(true);
  let unlockBias = $state(false);
  let w = $state(1.6);
  let b = $state(0.0);

  const effectiveB = $derived(unlockBias ? b : 0.0);
  const sampleX = [-1.5, -0.5, 0.0, 0.5, 1.0, 2.0, 2.5];
  const targetFn = (x: number) => Math.max(0, 2 * x - 1);
  const predFn = (x: number) => {
    const z = w * x + effectiveB;
    return useRelu ? Math.max(0, z) : z;
  };

  const mse = $derived(
    sampleX.reduce((acc, x) => acc + (predFn(x) - targetFn(x)) ** 2, 0) / sampleX.length
  );

  const hingeX = $derived(Math.abs(w) > 0.05 ? -effectiveB / w : null);
  const solved = $derived(mse < 0.03);

  // Plot geometry: x in [-2, 3], y in [-2, 5]
  const W = 540;
  const H = 240;
  const pad = { top: 18, right: 20, bottom: 32, left: 40 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const sx = (val: number) => pad.left + ((val - -2) / 5) * plotW;
  const sy = (val: number) => pad.top + ((5 - val) / 7) * plotH;

  function buildPath(fn: (x: number) => number): string {
    const pts: string[] = [];
    for (let i = 0; i <= 120; i++) {
      const xi = -2 + (i / 120) * 5;
      pts.push(`${i === 0 ? 'M' : 'L'} ${sx(xi).toFixed(1)} ${sy(fn(xi)).toFixed(1)}`);
    }
    return pts.join(' ');
  }

  const targetPath = buildPath(targetFn);
  const rawZPath = $derived(buildPath((x) => w * x + effectiveB));
  const predPath = $derived(buildPath(predFn));

  function snapToSolution() {
    useRelu = true;
    unlockBias = true;
    w = 2.0;
    b = -1.0;
  }
</script>

<figure class="viz-card" id="viz-relu-bias">
  <div class="viz-head">
    <div>
      <div class="viz-title">Interactive · Why ReLU Bends, and Why Bias Unpins the Bend</div>
      <div class="viz-sub">
        Target: <code>max(0, 2x − 1)</code> (bends at <code>x = 0.5</code>). Try matching it with <code class="v-b">b</code> locked at 0 first — then unlock <code class="v-b">b</code>!
      </div>
    </div>
    <span class="badge-live" class:solved={solved}>
      {solved ? '✓ Matched!' : `avg loss = ${mse.toFixed(2)}`}
    </span>
  </div>

  <div class="toggle-strip">
    <label class="toggle-pill">
      <input id="toggle-relu" type="checkbox" bind:checked={useRelu} />
      <span>ReLU: <strong>{useRelu ? 'ON (max(0, z))' : 'OFF (linear z)'}</strong></span>
    </label>

    <label class="toggle-pill">
      <input id="toggle-bias" type="checkbox" bind:checked={unlockBias} />
      <span>Bias <code class="v-b">b</code>: <strong>{unlockBias ? 'UNLOCKED' : 'LOCKED at 0'}</strong></span>
    </label>

    <button type="button" class="btn-secondary" onclick={snapToSolution}>
      Show Solution (w=2, b=-1)
    </button>
  </div>

  <svg viewBox={`0 0 ${W} ${H}`} class="plot-svg" role="img" aria-label="ReLU and bias curve visualizer">
    <clipPath id="clip-relu-bias">
      <rect x={pad.left} y={pad.top} width={plotW} height={plotH} />
    </clipPath>

    <!-- Axes -->
    <line x1={pad.left} y1={sy(0)} x2={W - pad.right} y2={sy(0)} stroke="var(--border-strong)" />
    <line x1={sx(0)} y1={pad.top} x2={sx(0)} y2={H - pad.bottom} stroke="var(--border-strong)" />

    {#each [-2, -1, 0, 1, 2, 3] as tx}
      <text x={sx(tx)} y={H - 10} text-anchor="middle" class="axis-lbl">{tx}</text>
    {/each}
    {#each [-2, 0, 2, 4] as ty}
      <text x={pad.left - 8} y={sy(ty) + 4} text-anchor="end" class="axis-lbl">{ty}</text>
    {/each}

    <g clip-path="url(#clip-relu-bias)">
      <!-- Target bent line -->
      <path d={targetPath} fill="none" stroke="var(--text-muted)" stroke-width="2.2" stroke-dasharray="6 5" />

      <!-- Raw z = w*x + b -->
      {#if useRelu}
        <path d={rawZPath} fill="none" stroke="var(--var-w)" stroke-width="1.4" stroke-dasharray="3 4" opacity="0.6" />
      {/if}

      <!-- Output prediction curve -->
      <path d={predPath} fill="none" stroke="var(--var-y)" stroke-width="3" />

      <!-- Hinge dot where z = 0 -->
      {#if useRelu && hingeX !== null && hingeX >= -2 && hingeX <= 3}
        <circle cx={sx(hingeX)} cy={sy(0)} r="6" fill="var(--var-b)" stroke="var(--surface)" stroke-width="2" />
        <text x={sx(hingeX)} y={sy(0) - 11} text-anchor="middle" class="hinge-lbl">
          bend at x = {hingeX.toFixed(2)}
        </text>
      {/if}
    </g>
  </svg>

  <div class="sliders-two">
    <label class="slider-row">
      <span>Weight <code class="v-w">w</code> (tilt)</span>
      <input id="slider-relu-w" type="range" min="-3" max="3.5" step="0.1" bind:value={w} />
      <span class="slider-val">{w.toFixed(1)}</span>
    </label>

    <label class="slider-row" class:disabled={!unlockBias}>
      <span>Bias <code class="v-b">b</code> (slide bend)</span>
      <input id="slider-relu-b" type="range" min="-3" max="3" step="0.1" bind:value={b} disabled={!unlockBias} />
      <span class="slider-val">{effectiveB >= 0 ? '+' : ''}{effectiveB.toFixed(1)}</span>
    </label>
  </div>
</figure>

<style>
  .toggle-strip {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.65rem;
    margin-bottom: 0.7rem;
  }

  .toggle-pill {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    padding: 0.38rem 0.75rem;
    border-radius: 8px;
    border: 1px solid var(--border);
    background: var(--surface-subtle);
    font-size: 0.82rem;
    cursor: pointer;
  }

  .plot-svg {
    width: 100%;
    height: auto;
    display: block;
    margin-bottom: 0.75rem;
  }

  .axis-lbl {
    font-family: var(--font-mono);
    font-size: 10.5px;
    fill: var(--text-muted);
  }

  .hinge-lbl {
    font-family: var(--font-mono);
    font-size: 10.5px;
    font-weight: 700;
    fill: var(--var-b);
  }

  .sliders-two {
    display: grid;
    grid-template-columns: 1fr;
    gap: 0.65rem;
  }

  @media (min-width: 640px) {
    .sliders-two {
      grid-template-columns: 1fr 1fr;
    }
  }

  .disabled {
    opacity: 0.5;
  }

  .badge-live {
    font-family: var(--font-mono);
    font-size: 0.78rem;
    font-weight: 600;
    padding: 0.28rem 0.65rem;
    border-radius: 999px;
    background: color-mix(in srgb, var(--var-loss) 12%, transparent);
    color: var(--var-loss);
    white-space: nowrap;
  }

  .badge-live.solved {
    background: color-mix(in srgb, var(--var-y) 16%, transparent);
    color: var(--var-y);
  }
</style>
