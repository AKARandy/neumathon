<script lang="ts">
  interface Props {
    X: number[];
    W1: number[];
    b1: number[];
    z1: number[][];
    selectedRow: number;
    selectedNeuron: number;
    onSelect: (row: number, col: number) => void;
  }

  let { X, W1, b1, z1, selectedRow, selectedNeuron, onSelect }: Props = $props();

  const safeRow = $derived(Math.min(selectedRow, Math.max(0, X.length - 1)));
  const safeCol = $derived(Math.min(selectedNeuron, Math.max(0, W1.length - 1)));

  const ax = $derived(X[safeRow] ?? 0);
  const aw = $derived(W1[safeCol] ?? 0);
  const ab = $derived(b1[safeCol] ?? 0);
  const az = $derived(z1[safeRow]?.[safeCol] ?? (ax * aw + ab));
</script>

<div class="ml-panel">
  <div class="ml-head">
    <span class="ml-title">Matrix Lens</span>
    <span class="ml-shapes">
      <span class="tok-input">({X.length}×1)</span> @
      <span class="tok-weight">(1×{W1.length})</span> +
      <span class="tok-bias">(1×{b1.length})</span> =
      <span class="tok-output">({z1.length}×{W1.length})</span>
    </span>
  </div>

  <div class="ml-grid-row">
    <!-- X (N x 1) -->
    <div class="mat-box">
      <div class="mat-hdr tok-input">X ({X.length}×1)</div>
      <div class="mat-cells" style="grid-template-columns: 52px;">
        {#each X as xv, r}
          <button
            type="button"
            class="m-cell"
            class:lit-x={r === safeRow}
            onmouseenter={() => onSelect(r, safeCol)}
            onclick={() => onSelect(r, safeCol)}
          >
            {xv.toFixed(1)}
          </button>
        {/each}
      </div>
    </div>

    <span class="op">@</span>

    <!-- W1 (1 x H) -->
    <div class="mat-box">
      <div class="mat-hdr tok-weight">W1 (1×{W1.length})</div>
      <div class="mat-cells" style={`grid-template-columns: repeat(${W1.length}, 52px);`}>
        {#each W1 as wv, c}
          <button
            type="button"
            class="m-cell"
            class:lit-w={c === safeCol}
            onmouseenter={() => onSelect(safeRow, c)}
            onclick={() => onSelect(safeRow, c)}
          >
            {wv.toFixed(1)}
          </button>
        {/each}
      </div>
    </div>

    <span class="op">+</span>

    <!-- b1 (1 x H) -->
    <div class="mat-box">
      <div class="mat-hdr tok-bias">b1 (1×{b1.length})</div>
      <div class="mat-cells" style={`grid-template-columns: repeat(${b1.length}, 52px);`}>
        {#each b1 as bv, c}
          <button
            type="button"
            class="m-cell"
            class:lit-b={c === safeCol}
            onmouseenter={() => onSelect(safeRow, c)}
            onclick={() => onSelect(safeRow, c)}
          >
            {bv >= 0 ? '+' : ''}{bv.toFixed(1)}
          </button>
        {/each}
      </div>
    </div>

    <span class="op">=</span>

    <!-- z1 (N x H) -->
    <div class="mat-box">
      <div class="mat-hdr tok-output">z1 ({z1.length}×{W1.length})</div>
      <div class="mat-cells" style={`grid-template-columns: repeat(${W1.length}, 56px);`}>
        {#each z1 as rowVals, r}
          {#each rowVals as zv, c}
            <button
              type="button"
              class="m-cell"
              class:lit-z={r === safeRow && c === safeCol}
              onmouseenter={() => onSelect(r, c)}
              onclick={() => onSelect(r, c)}
            >
              {zv.toFixed(2)}
            </button>
          {/each}
        {/each}
      </div>
    </div>
  </div>

  <div class="ml-readout">
    Column {safeCol + 1} of <span class="tok-weight">W1</span> &amp; <span class="tok-bias">b1</span> = Neuron h{safeCol + 1}
    &nbsp;|&nbsp;
    <span class="tok-input">{ax.toFixed(1)}</span> *
    <span class="tok-weight">{aw.toFixed(1)}</span> +
    (<span class="tok-bias">{ab.toFixed(1)}</span>) =
    <span class="tok-output">{az.toFixed(2)}</span>
  </div>
</div>

<style>
  .ml-panel {
    padding: 10px 14px 12px;
    background: var(--pc-editor);
    border-bottom: 1px solid var(--pc-border);
  }

  .ml-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 10px;
  }

  .ml-title {
    font-size: 12.5px;
    font-weight: 600;
    color: var(--pc-text);
  }

  .ml-shapes {
    font-family: var(--font-mono);
    font-size: 12px;
    color: var(--pc-muted);
  }

  .ml-grid-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 8px;
    overflow-x: auto;
    padding: 4px 0;
  }

  .mat-box {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
  }

  .mat-hdr {
    font-family: var(--font-mono);
    font-size: 12px;
    font-weight: 600;
  }

  .mat-cells {
    display: grid;
    gap: 3px;
  }

  .m-cell {
    font-family: var(--font-mono);
    font-size: 12px;
    padding: 4px 3px;
    border-radius: 4px;
    border: 1px solid var(--pc-border);
    background: var(--pc-chrome);
    color: var(--pc-text);
    cursor: pointer;
    text-align: center;
  }

  .m-cell.lit-x {
    background: rgba(86, 168, 245, 0.22);
    border-color: var(--role-input);
    color: var(--role-input);
    font-weight: 700;
  }

  .m-cell.lit-w {
    background: rgba(207, 142, 109, 0.24);
    border-color: var(--role-weight);
    color: var(--role-weight);
    font-weight: 700;
  }

  .m-cell.lit-b {
    background: rgba(42, 172, 184, 0.24);
    border-color: var(--role-bias);
    color: var(--role-bias);
    font-weight: 700;
  }

  .m-cell.lit-z {
    background: rgba(106, 171, 115, 0.24);
    border-color: var(--role-output);
    color: var(--role-output);
    font-weight: 700;
  }

  .op {
    font-family: var(--font-mono);
    font-size: 14px;
    font-weight: 700;
    color: var(--pc-muted);
  }

  .ml-readout {
    margin-top: 10px;
    padding: 6px 10px;
    border-radius: 5px;
    background: var(--pc-canvas);
    border: 1px solid var(--pc-border);
    font-family: var(--font-mono);
    font-size: 12px;
    color: var(--pc-text);
    text-align: center;
  }
</style>
