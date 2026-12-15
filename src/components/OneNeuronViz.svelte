<script lang="ts">
  let x = $state(2.0);
  let w = $state(0.5);
  const targetSlope = 3.0;

  const yTrue = $derived(targetSlope * x);
  const yPred = $derived(w * x);
  const diff = $derived(yPred - yTrue);
  const loss = $derived(diff * diff);
  const isClose = $derived(loss < 0.04);

  // Plot geometry: x in [-1, 4], y in [-3, 12]
  const W = 380;
  const H = 240;
  const pad = { top: 18, right: 20, bottom: 32, left: 38 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  function sx(val: number): number {
    return pad.left + ((val - -1) / 5) * plotW;
  }
  function sy(val: number): number {
    return pad.top + ((12 - val) / 15) * plotH;
  }

  const lineY1 = $derived(w * -1);
  const lineY2 = $derived(w * 4);
  const trueY1 = targetSlope * -1;
  const trueY2 = targetSlope * 4;
</script>

<figure class="viz-card" id="viz-one-neuron">
  <div class="viz-head">
    <div>
      <div class="viz-title">Interactive · 1 Input, 1 Neuron, 1 Output</div>
      <div class="viz-sub">Drag <code class="v-w">w</code> until the emerald prediction dot lands on the target dot (<code class="v-loss">loss = 0</code>).</div>
    </div>
    <span class="badge-live" class:solved={isClose}>
      {isClose ? '✓ Dead on!' : `loss = ${loss.toFixed(2)}`}
    </span>
  </div>

  <div class="viz-grid">
    <!-- Left: Wiring diagram + live equation -->
    <div class="wiring-pane">
      <svg viewBox="0 0 320 132" class="wiring-svg" role="img" aria-label="Single neuron diagram multiplying x by w to get y_pred">
        <defs>
          <marker id="arr-muted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--border-strong)" />
          </marker>
        </defs>

        <!-- Wires -->
        <line x1="76" y1="64" x2="132" y2="64" stroke="var(--border-strong)" stroke-width="2" marker-end="url(#arr-muted)" />
        <line x1="196" y1="64" x2="242" y2="64" stroke="var(--border-strong)" stroke-width="2" marker-end="url(#arr-muted)" />

        <!-- Input x -->
        <circle cx="46" cy="64" r="28" fill="var(--surface)" stroke="var(--var-x)" stroke-width="2.5" />
        <text x="46" y="59" text-anchor="middle" class="svg-sym" fill="var(--var-x)">x</text>
        <text x="46" y="76" text-anchor="middle" class="svg-num" fill="var(--text)">{x.toFixed(1)}</text>

        <!-- Weight label on wire -->
        <rect x="86" y="34" width="44" height="22" rx="6" fill="var(--surface-subtle)" stroke="var(--var-w)" stroke-width="1.4" />
        <text x="108" y="49" text-anchor="middle" class="svg-small" fill="var(--var-w)">× {w.toFixed(2)}</text>

        <!-- Neuron -->
        <circle cx="164" cy="64" r="30" fill="var(--surface-subtle)" stroke="var(--var-w)" stroke-width="2.5" />
        <text x="164" y="60" text-anchor="middle" class="svg-small" fill="var(--text-muted)">neuron</text>
        <text x="164" y="76" text-anchor="middle" class="svg-sym" fill="var(--var-w)">w · x</text>

        <!-- Output y_pred -->
        <circle cx="274" cy="64" r="30" fill="var(--surface)" stroke="var(--var-y)" stroke-width="2.5" />
        <text x="274" y="58" text-anchor="middle" class="svg-small" fill="var(--var-y)">y_pred</text>
        <text x="274" y="76" text-anchor="middle" class="svg-num" fill="var(--text)">{yPred.toFixed(2)}</text>

        <!-- Target footer -->
        <text x="274" y="114" text-anchor="middle" class="svg-small" fill="var(--text-muted)">
          target y_true = {yTrue.toFixed(2)}
        </text>
      </svg>

      <div class="live-math">
        <div class="math-row">
          <span class="v-y">y_pred</span> = <span class="v-w">{w.toFixed(2)}</span> × <span class="v-x">{x.toFixed(1)}</span> = <strong>{yPred.toFixed(2)}</strong>
        </div>
        <div class="math-row">
          <span class="v-loss">loss</span> = ({yPred.toFixed(2)} − {yTrue.toFixed(2)})² = <strong class="v-loss">{loss.toFixed(2)}</strong>
        </div>
      </div>

      <div class="sliders">
        <label class="slider-row">
          <span>Input <code class="v-x">x</code></span>
          <input id="slider-one-x" type="range" min="0.5" max="3.5" step="0.5" bind:value={x} />
          <span class="slider-val">{x.toFixed(1)}</span>
        </label>
        <label class="slider-row">
          <span>Weight <code class="v-w">w</code></span>
          <input id="slider-one-w" type="range" min="-1.0" max="5.0" step="0.05" bind:value={w} />
          <span class="slider-val">{w.toFixed(2)}</span>
        </label>
      </div>
    </div>

    <!-- Right: (x, y) graph -->
    <div class="graph-pane">
      <svg viewBox={`0 0 ${W} ${H}`} class="plot-svg" role="img" aria-label="Graph of line y = w * x versus target point">
        <clipPath id="clip-one-neuron">
          <rect x={pad.left} y={pad.top} width={plotW} height={plotH} />
        </clipPath>

        <!-- Subtle axes -->
        <line x1={pad.left} y1={sy(0)} x2={W - pad.right} y2={sy(0)} stroke="var(--border-strong)" stroke-width="1" />
        <line x1={sx(0)} y1={pad.top} x2={sx(0)} y2={H - pad.bottom} stroke="var(--border-strong)" stroke-width="1" />

        <!-- Axis labels -->
        {#each [0, 1, 2, 3, 4] as tx}
          <text x={sx(tx)} y={H - 10} text-anchor="middle" class="axis-lbl">{tx}</text>
        {/each}
        {#each [0, 3, 6, 9, 12] as ty}
          <text x={pad.left - 8} y={sy(ty) + 4} text-anchor="end" class="axis-lbl">{ty}</text>
        {/each}

        <g clip-path="url(#clip-one-neuron)">
          <!-- True hidden rule y = 3x -->
          <line
            x1={sx(-1)} y1={sy(trueY1)} x2={sx(4)} y2={sy(trueY2)}
            stroke="var(--text-muted)" stroke-width="1.5" stroke-dasharray="5 5" opacity="0.6"
          />

          <!-- Neuron line y = w * x -->
          <line
            x1={sx(-1)} y1={sy(lineY1)} x2={sx(4)} y2={sy(lineY2)}
            stroke="var(--var-y)" stroke-width="2.6"
          />

          <!-- Error bar between y_pred and y_true -->
          <line
            x1={sx(x)} y1={sy(yPred)} x2={sx(x)} y2={sy(yTrue)}
            stroke="var(--var-loss)" stroke-width="3" stroke-dasharray="4 3"
          />

          <!-- Origin pin -->
          <circle cx={sx(0)} cy={sy(0)} r="3.5" fill="var(--text-muted)" />

          <!-- Target point -->
          <circle cx={sx(x)} cy={sy(yTrue)} r="6" fill="var(--surface)" stroke="var(--text)" stroke-width="2.2" />

          <!-- Prediction point -->
          <circle cx={sx(x)} cy={sy(yPred)} r="6" fill="var(--var-y)" />
        </g>

        <text x={W - pad.right} y={pad.top + 12} text-anchor="end" class="legend-lbl" fill="var(--text-muted)">
          dashed = true rule (3x)
        </text>
      </svg>
    </div>
  </div>
</figure>

<style>
  .viz-grid {
    display: grid;
    grid-template-columns: 1fr;
    gap: 1.25rem;
    align-items: center;
  }

  @media (min-width: 720px) {
    .viz-grid {
      grid-template-columns: 1fr 1.15fr;
    }
  }

  .wiring-svg,
  .plot-svg {
    width: 100%;
    height: auto;
    display: block;
  }

  .svg-sym {
    font-family: var(--font-mono);
    font-size: 13px;
    font-weight: 700;
  }

  .svg-num {
    font-family: var(--font-mono);
    font-size: 13px;
    font-weight: 600;
  }

  .svg-small {
    font-family: var(--font-mono);
    font-size: 11px;
    font-weight: 600;
  }

  .axis-lbl,
  .legend-lbl {
    font-family: var(--font-mono);
    font-size: 10.5px;
    fill: var(--text-muted);
  }

  .live-math {
    margin: 0.5rem 0 0.85rem;
    padding: 0.65rem 0.85rem;
    border-radius: 8px;
    background: var(--surface-subtle);
    border: 1px solid var(--border);
    font-family: var(--font-mono);
    font-size: 0.82rem;
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }

  .sliders {
    display: flex;
    flex-direction: column;
    gap: 0.55rem;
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
