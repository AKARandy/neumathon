<script lang="ts">
  // Interactive 1 -> 2 -> 1 network:
  // a1 = ReLU(w1*x + b1), a2 = ReLU(w2*x + b2), y_pred = v1*a1 + v2*a2 + b_out
  let w1 = $state(1.0);
  let b1 = $state(0.0);
  let v1 = $state(1.0);

  let w2 = $state(1.0);
  let b2 = $state(-1.0);
  let v2 = $state(-2.0);

  let showParts = $state(true);

  const n1Fn = (x: number) => v1 * Math.max(0, w1 * x + b1);
  const n2Fn = (x: number) => v2 * Math.max(0, w2 * x + b2);
  const sumFn = (x: number) => n1Fn(x) + n2Fn(x);

  // Target tent curve: rises from x=0 to x=1 (peak 1), drops from x=1 to x=2
  const targetFn = (x: number) => {
    if (x <= 0 || x >= 2) return 0;
    return x <= 1 ? x : 2 - x;
  };

  function presetTent() {
    w1 = 1.0; b1 = 0.0; v1 = 1.0;
    w2 = 1.0; b2 = -1.0; v2 = -2.0;
  }

  function presetStep() {
    w1 = 2.0; b1 = 0.0; v1 = 0.5;
    w2 = 2.0; b2 = -2.0; v2 = -0.5;
  }

  function presetValley() {
    w1 = 1.0; b1 = 0.5; v1 = -1.0;
    w2 = 1.0; b2 = -0.5; v2 = 2.0;
  }

  const W = 540;
  const H = 240;
  const pad = { top: 18, right: 20, bottom: 32, left: 40 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const sx = (val: number) => pad.left + ((val - -1.5) / 4.5) * plotW;
  const sy = (val: number) => pad.top + ((2.2 - val) / 4.2) * plotH;

  function buildPath(fn: (x: number) => number): string {
    const pts: string[] = [];
    for (let i = 0; i <= 140; i++) {
      const xi = -1.5 + (i / 140) * 4.5;
      const yi = Math.max(-2.2, Math.min(2.4, fn(xi)));
      pts.push(`${i === 0 ? 'M' : 'L'} ${sx(xi).toFixed(1)} ${sy(yi).toFixed(1)}`);
    }
    return pts.join(' ');
  }

  const targetPath = buildPath(targetFn);
  const part1Path = $derived(buildPath(n1Fn));
  const part2Path = $derived(buildPath(n2Fn));
  const sumPath = $derived(buildPath(sumFn));
</script>

<figure class="viz-card" id="viz-multi-neuron">
  <div class="viz-head">
    <div>
      <div class="viz-title">Interactive · Adding 2 ReLU Neurons Together Builds a Bend/Tent</div>
      <div class="viz-sub">
        Two hidden neurons (<span class="v-w">dashed orange</span> + <span class="v-b">dashed teal</span>) feed into one output neuron (<span class="v-y">solid emerald sum</span>).
      </div>
    </div>
    <div class="preset-btns">
      <button type="button" class="btn-secondary" onclick={presetTent}>Tent</button>
      <button type="button" class="btn-secondary" onclick={presetStep}>Flat Step</button>
      <button type="button" class="btn-secondary" onclick={presetValley}>V-Shape</button>
    </div>
  </div>

  <svg viewBox={`0 0 ${W} ${H}`} class="plot-svg" role="img" aria-label="Two hidden ReLU neurons summed into a bent tent curve">
    <clipPath id="clip-multi">
      <rect x={pad.left} y={pad.top} width={plotW} height={plotH} />
    </clipPath>

    <line x1={pad.left} y1={sy(0)} x2={W - pad.right} y2={sy(0)} stroke="var(--border-strong)" />
    <line x1={sx(0)} y1={pad.top} x2={sx(0)} y2={H - pad.bottom} stroke="var(--border-strong)" />

    {#each [-1, 0, 1, 2, 3] as tx}
      <text x={sx(tx)} y={H - 10} text-anchor="middle" class="axis-lbl">{tx}</text>
    {/each}
    {#each [-1, 0, 1, 2] as ty}
      <text x={pad.left - 8} y={sy(ty) + 4} text-anchor="end" class="axis-lbl">{ty}</text>
    {/each}

    <g clip-path="url(#clip-multi)">
      <!-- Subtle reference tent -->
      <path d={targetPath} fill="none" stroke="var(--text-muted)" stroke-width="1.6" stroke-dasharray="5 5" opacity="0.55" />

      {#if showParts}
        <path d={part1Path} fill="none" stroke="var(--var-w)" stroke-width="1.8" stroke-dasharray="4 4" opacity="0.85" />
        <path d={part2Path} fill="none" stroke="var(--var-b)" stroke-width="1.8" stroke-dasharray="4 4" opacity="0.85" />
      {/if}

      <path d={sumPath} fill="none" stroke="var(--var-y)" stroke-width="3" />
    </g>
  </svg>

  <div class="neuron-cols">
    <div class="neuron-box">
      <div class="neuron-head v-w">Hidden Neuron 1: v1 · ReLU(w1·x + b1)</div>
      <label class="slider-row">
        <span><code>w1</code></span>
        <input type="range" min="-2.5" max="2.5" step="0.1" bind:value={w1} />
        <span class="slider-val">{w1.toFixed(1)}</span>
      </label>
      <label class="slider-row">
        <span><code>b1</code></span>
        <input type="range" min="-2.5" max="2.5" step="0.1" bind:value={b1} />
        <span class="slider-val">{b1.toFixed(1)}</span>
      </label>
      <label class="slider-row">
        <span>out <code>v1</code></span>
        <input type="range" min="-2.5" max="2.5" step="0.1" bind:value={v1} />
        <span class="slider-val">{v1.toFixed(1)}</span>
      </label>
    </div>

    <div class="neuron-box">
      <div class="neuron-head v-b">Hidden Neuron 2: v2 · ReLU(w2·x + b2)</div>
      <label class="slider-row">
        <span><code>w2</code></span>
        <input type="range" min="-2.5" max="2.5" step="0.1" bind:value={w2} />
        <span class="slider-val">{w2.toFixed(1)}</span>
      </label>
      <label class="slider-row">
        <span><code>b2</code></span>
        <input type="range" min="-2.5" max="2.5" step="0.1" bind:value={b2} />
        <span class="slider-val">{b2.toFixed(1)}</span>
      </label>
      <label class="slider-row">
        <span>out <code>v2</code></span>
        <input type="range" min="-2.5" max="2.5" step="0.1" bind:value={v2} />
        <span class="slider-val">{v2.toFixed(1)}</span>
      </label>
    </div>
  </div>

  <label class="parts-toggle">
    <input type="checkbox" bind:checked={showParts} />
    <span>Show individual hidden neuron curves behind the sum</span>
  </label>
</figure>

<style>
  .preset-btns {
    display: flex;
    gap: 0.4rem;
    flex-wrap: wrap;
  }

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

  .neuron-cols {
    display: grid;
    grid-template-columns: 1fr;
    gap: 0.85rem;
  }

  @media (min-width: 640px) {
    .neuron-cols {
      grid-template-columns: 1fr 1fr;
    }
  }

  .neuron-box {
    padding: 0.75rem 0.9rem;
    border-radius: 9px;
    background: var(--surface-subtle);
    border: 1px solid var(--border);
    display: flex;
    flex-direction: column;
    gap: 0.45rem;
  }

  .neuron-head {
    font-family: var(--font-mono);
    font-size: 0.76rem;
    font-weight: 700;
    margin-bottom: 0.15rem;
  }

  .parts-toggle {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    margin-top: 0.75rem;
    font-size: 0.82rem;
    color: var(--text-muted);
    cursor: pointer;
  }
</style>
