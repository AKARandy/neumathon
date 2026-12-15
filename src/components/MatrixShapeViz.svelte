<script lang="ts">
  const sampleX = [-1.0, 0.5, 1.0, 2.0];
  const sampleW1 = [0.8, 1.2, -0.6, 0.4];
  const sampleB1 = [0.1, -1.0, 0.5, -0.2];

  let numSamples = $state(4);
  let numNeurons = $state(4);
  let hoverRow = $state(1);
  let hoverCol = $state(1);

  const visibleX = $derived(sampleX.slice(0, numSamples));
  const visibleW = $derived(sampleW1.slice(0, numNeurons));
  const visibleB = $derived(sampleB1.slice(0, numNeurons));

  const safeRow = $derived(Math.min(hoverRow, numSamples - 1));
  const safeCol = $derived(Math.min(hoverCol, numNeurons - 1));

  const activeX = $derived(visibleX[safeRow]);
  const activeW = $derived(visibleW[safeCol]);
  const activeB = $derived(visibleB[safeCol]);
  const activeZ = $derived(activeX * activeW + activeB);

  let scaleNeurons = $state(32);
  const scalarVarsNeeded = $derived(scaleNeurons * 3 + 1); // W1 + b1 + W2 + b2
</script>

<figure class="viz-card" id="viz-matrix-shapes">
  <div class="viz-head">
    <div>
      <div class="viz-title">Interactive · How One Line <code>z1 = X @ W1 + b1</code> Replaces Every Loop</div>
      <div class="viz-sub">Hover or click any cell inside <code class="v-y">z1</code> to see which input row and neuron weight it combines.</div>
    </div>
    <span class="shape-formula">
      (<span class="v-x">{numSamples}</span>, 1) @ (1, <span class="v-w">{numNeurons}</span>) + (1, <span class="v-b">{numNeurons}</span>) → (<span class="v-y">{numSamples}</span>, <span class="v-y">{numNeurons}</span>)
    </span>
  </div>

  <div class="matrix-stage">
    <!-- X matrix (N, 1) -->
    <div class="mat-block">
      <div class="mat-label v-x">X ({numSamples}×1)</div>
      <div class="mat-grid" style={`grid-template-columns: 54px;`}>
        {#each visibleX as val, i}
          <button
            type="button"
            class="cell x-cell"
            class:lit={i === safeRow}
            onmouseenter={() => (hoverRow = i)}
            onclick={() => (hoverRow = i)}
          >
            {val.toFixed(1)}
          </button>
        {/each}
      </div>
    </div>

    <span class="op-sym">@</span>

    <!-- W1 (1, H) and b1 (1, H) stacked neatly -->
    <div class="wb-stack">
      <div class="mat-block">
        <div class="mat-label v-w">W1 (1×{numNeurons})</div>
        <div class="mat-grid" style={`grid-template-columns: repeat(${numNeurons}, 54px);`}>
          {#each visibleW as val, j}
            <button
              type="button"
              class="cell w-cell"
              class:lit={j === safeCol}
              onmouseenter={() => (hoverCol = j)}
              onclick={() => (hoverCol = j)}
            >
              {val.toFixed(1)}
            </button>
          {/each}
        </div>
      </div>

      <div class="mat-block">
        <div class="mat-label v-b">+ b1 (1×{numNeurons})</div>
        <div class="mat-grid" style={`grid-template-columns: repeat(${numNeurons}, 54px);`}>
          {#each visibleB as val, j}
            <button
              type="button"
              class="cell b-cell"
              class:lit={j === safeCol}
              onmouseenter={() => (hoverCol = j)}
              onclick={() => (hoverCol = j)}
            >
              {val >= 0 ? '+' : ''}{val.toFixed(1)}
            </button>
          {/each}
        </div>
      </div>
    </div>

    <span class="op-sym">=</span>

    <!-- z1 output (N, H) -->
    <div class="mat-block">
      <div class="mat-label v-y">z1 ({numSamples}×{numNeurons})</div>
      <div class="mat-grid" style={`grid-template-columns: repeat(${numNeurons}, 58px);`}>
        {#each visibleX as xv, i}
          {#each visibleW as wv, j}
            {@const zVal = xv * wv + visibleB[j]}
            <button
              type="button"
              class="cell z-cell"
              class:lit={i === safeRow && j === safeCol}
              onmouseenter={() => { hoverRow = i; hoverCol = j; }}
              onclick={() => { hoverRow = i; hoverCol = j; }}
            >
              {zVal.toFixed(2)}
            </button>
          {/each}
        {/each}
      </div>
    </div>
  </div>

  <div class="cell-inspector">
    <code>z1[{safeRow}, {safeCol}]</code> =
    <span class="v-x">X[{safeRow}] ({activeX.toFixed(1)})</span> ×
    <span class="v-w">W1[{safeCol}] ({activeW.toFixed(1)})</span> +
    <span class="v-b">b1[{safeCol}] ({activeB >= 0 ? '+' : ''}{activeB.toFixed(1)})</span> =
    <strong class="v-y">{activeZ.toFixed(2)}</strong>
    <span class="muted-note"> · ReLU → {Math.max(0, activeZ).toFixed(2)}</span>
  </div>

  <div class="scale-bar">
    <div class="scale-sliders">
      <label class="slider-row">
        <span>Preview samples <code>N</code></span>
        <input type="range" min="2" max="4" step="1" bind:value={numSamples} />
        <span class="slider-val">{numSamples}</span>
      </label>
      <label class="slider-row">
        <span>Preview neurons <code>H</code></span>
        <input type="range" min="2" max="4" step="1" bind:value={numNeurons} />
        <span class="slider-val">{numNeurons}</span>
      </label>
    </div>

    <div class="scale-callout">
      <label class="slider-row">
        <span>Scale up to <strong>{scaleNeurons}</strong> hidden neurons:</span>
        <input type="range" min="2" max="128" step="2" bind:value={scaleNeurons} />
        <span class="slider-val">{scalarVarsNeeded} hand-typed vars vs. <strong>1 line</strong> of NumPy</span>
      </label>
    </div>
  </div>
</figure>

<style>
  .shape-formula {
    font-family: var(--font-mono);
    font-size: 0.78rem;
    font-weight: 600;
    padding: 0.3rem 0.65rem;
    border-radius: 8px;
    background: var(--surface-subtle);
    border: 1px solid var(--border);
  }

  .matrix-stage {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 0.85rem;
    padding: 1rem 0.4rem;
    overflow-x: auto;
  }

  .wb-stack {
    display: flex;
    flex-direction: column;
    gap: 0.65rem;
  }

  .mat-block {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.35rem;
  }

  .mat-label {
    font-family: var(--font-mono);
    font-size: 0.74rem;
    font-weight: 700;
  }

  .mat-grid {
    display: grid;
    gap: 4px;
  }

  .cell {
    font-family: var(--font-mono);
    font-size: 0.78rem;
    padding: 0.42rem 0.25rem;
    border-radius: 6px;
    border: 1px solid var(--border);
    background: var(--surface-subtle);
    color: var(--text);
    cursor: pointer;
    transition: background 110ms ease, border-color 110ms ease, transform 100ms ease;
    text-align: center;
  }

  .cell.x-cell.lit {
    background: color-mix(in srgb, var(--var-x) 18%, var(--surface));
    border-color: var(--var-x);
    color: var(--var-x);
    font-weight: 700;
  }

  .cell.w-cell.lit {
    background: color-mix(in srgb, var(--var-w) 18%, var(--surface));
    border-color: var(--var-w);
    color: var(--var-w);
    font-weight: 700;
  }

  .cell.b-cell.lit {
    background: color-mix(in srgb, var(--var-b) 18%, var(--surface));
    border-color: var(--var-b);
    color: var(--var-b);
    font-weight: 700;
  }

  .cell.z-cell.lit {
    background: color-mix(in srgb, var(--var-y) 20%, var(--surface));
    border-color: var(--var-y);
    color: var(--var-y);
    font-weight: 700;
    transform: scale(1.04);
  }

  .op-sym {
    font-family: var(--font-mono);
    font-size: 1.25rem;
    font-weight: 700;
    color: var(--text-muted);
  }

  .cell-inspector {
    padding: 0.7rem 0.9rem;
    border-radius: 8px;
    background: var(--surface-subtle);
    border: 1px solid var(--border);
    font-family: var(--font-mono);
    font-size: 0.82rem;
    text-align: center;
  }

  .muted-note {
    color: var(--text-muted);
  }

  .scale-bar {
    margin-top: 0.85rem;
    display: flex;
    flex-direction: column;
    gap: 0.65rem;
  }

  .scale-sliders {
    display: grid;
    grid-template-columns: 1fr;
    gap: 0.65rem;
  }

  @media (min-width: 640px) {
    .scale-sliders {
      grid-template-columns: 1fr 1fr;
    }
  }

  .scale-callout {
    padding: 0.65rem 0.85rem;
    border-radius: 8px;
    background: var(--callout-bg);
    border: 1px solid var(--border);
  }
</style>
