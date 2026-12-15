<script lang="ts">
  import type { ParsedNetwork } from '../lib/codeParser';

  interface Props {
    parsed: ParsedNetwork;
    selectedRow: number;
    selectedNeuron: number;
    onSelectRow: (row: number) => void;
    onSelectNeuron: (col: number) => void;
  }

  let { parsed, selectedRow, selectedNeuron, onSelectRow, onSelectNeuron }: Props = $props();

  const fmt = (v: number, d = 2) => (Number.isFinite(v) ? v.toFixed(d) : '?');
</script>

{#if parsed.mode === 'matrix' && parsed.matrix}
  {@const m = parsed.matrix}
  {@const rows = m.X.length}
  {@const cols = m.W1[0]?.length ?? 1}
  {@const D = m.X[0]?.length ?? 1}
  {@const safeRow = Math.min(selectedRow, rows - 1)}
  {@const safeCol = Math.min(selectedNeuron, cols - 1)}
  {@const xRow = m.X[safeRow] ?? [0]}
  {@const wCol = m.W1.map((row) => row[safeCol] ?? 0)}
  {@const bv = m.b1[safeCol] ?? 0}
  {@const zv = m.Z1[safeRow]?.[safeCol] ?? (xRow.reduce((s, v, k) => s + v * (wCol[k] ?? 0), 0) + bv)}

  <div class="lens-shell">
    <div class="lens-hdr">
      <span class="lens-title">Matrix Lens · Pure Python 2D Lists (Click any row/col)</span>
      <span class="lens-shape">({rows}×{D}) · ({D}×{cols}) → ({rows}×{cols})</span>
    </div>

    <div class="lens-grids">
      <div class="mat-card">
        <div class="mat-name tok-input">X [{rows}×{D}]</div>
        <div class="mat-2d">
          {#each m.X as rowVals, r}
            <button
              type="button"
              class="mat-cell cell-input"
              class:active={r === safeRow}
              onclick={() => onSelectRow(r)}
            >
              {rowVals.map((v) => fmt(v, 1)).join('  ')}
            </button>
          {/each}
        </div>
      </div>

      <span class="op-sym">·</span>

      <div class="mat-card">
        <div class="mat-name tok-weight">W1 [{m.W1.length}×{cols}]</div>
        <div class="mat-2d">
          {#each m.W1 as wRow}
            <div class="mat-row">
              {#each wRow as val, c}
                <button
                  type="button"
                  class="mat-cell cell-weight"
                  class:active={c === safeCol}
                  onclick={() => onSelectNeuron(c)}
                >
                  {fmt(val, 1)}
                </button>
              {/each}
            </div>
          {/each}
        </div>
        <div class="mat-sub">
          <span class="tok-bias">b1</span> = [{m.b1.map((v) => fmt(v, 1)).join(', ')}]
        </div>
      </div>

      <span class="op-sym">=</span>

      <div class="mat-card">
        <div class="mat-name tok-output">Z1 [{rows}×{cols}]</div>
        <div class="mat-2d">
          {#each m.Z1 as rowVals, r}
            <div class="mat-row">
              {#each rowVals as val, c}
                <button
                  type="button"
                  class="mat-cell cell-out"
                  class:active={r === safeRow && c === safeCol}
                  class:row-hilite={r === safeRow}
                  class:col-hilite={c === safeCol}
                  onclick={() => {
                    onSelectRow(r);
                    onSelectNeuron(c);
                  }}
                >
                  {fmt(val, 2)}
                </button>
              {/each}
            </div>
          {/each}
        </div>
      </div>
    </div>

    <div class="lens-explain">
      <code>Z1[{safeRow}][{safeCol}]</code> =
      {#each xRow as xv, k}
        {#if k > 0} + {/if}
        <span class="tok-input">{fmt(xv, 1)}</span>×<span class="tok-weight">{fmt(wCol[k] ?? 0, 1)}</span>
      {/each}
      {bv >= 0 ? ' + ' : ' - '}
      <span class="tok-bias">{fmt(Math.abs(bv), 1)}</span>
      = <strong class="tok-output">{fmt(zv, 2)}</strong>
      <span class="muted-note"> (Row {safeRow}, Neuron {safeCol})</span>
    </div>
  </div>
{:else if parsed.mode === 'mlp_sin'}
  {@const H = parsed.mlpSummary.H}
  {@const N = parsed.mlpSummary.n}
  <div class="lens-shell compact">
    <div class="lens-hdr">
      <span class="lens-title">List Shapes · Pure Python (1 → {H} → 1)</span>
      <span class="lens-shape">Zero NumPy</span>
    </div>
    <div class="shape-pills">
      <span class="shape-pill"><span class="tok-input">X</span> len({N})</span>
      <span class="shape-pill"><span class="tok-weight">w1</span> len({H})</span>
      <span class="shape-pill"><span class="tok-bias">b1</span> len({H})</span>
      <span class="shape-pill"><span class="tok-weight">w2</span> len({H})</span>
      <span class="shape-pill"><span class="tok-target">Y_true</span> len({N})</span>
      <span class="shape-pill"><span class="tok-output">Y_pred</span> len({N})</span>
    </div>
  </div>
{/if}

<style>
  .lens-shell {
    background: var(--pc-console);
    border-bottom: 1px solid var(--pc-border);
    padding: 10px 14px 12px;
  }

  .lens-shell.compact {
    padding: 9px 14px;
  }

  .lens-hdr {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 10px;
    flex-wrap: wrap;
  }

  .lens-title {
    font-size: 12px;
    font-weight: 600;
    color: var(--pc-text);
  }

  .lens-shape {
    font-family: var(--font-mono);
    font-size: 11.5px;
    color: #2aacb8;
  }

  .lens-grids {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
  }

  .mat-card {
    background: var(--pc-editor);
    border: 1px solid var(--pc-border);
    border-radius: 6px;
    padding: 8px;
  }

  .mat-name {
    font-family: var(--font-mono);
    font-size: 11px;
    font-weight: 700;
    margin-bottom: 6px;
  }

  .mat-sub {
    margin-top: 6px;
    font-family: var(--font-mono);
    font-size: 11px;
    color: var(--pc-muted);
  }

  .mat-2d {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .mat-row {
    display: flex;
    gap: 4px;
  }

  .mat-cell {
    min-width: 44px;
    padding: 4px 6px;
    border-radius: 4px;
    border: 1px solid var(--pc-border);
    background: var(--pc-chrome);
    color: var(--pc-text);
    font-family: var(--font-mono);
    font-size: 12px;
    cursor: pointer;
    text-align: center;
  }

  .mat-cell.row-hilite,
  .mat-cell.col-hilite {
    border-color: rgba(106, 171, 115, 0.45);
  }

  .mat-cell.active {
    background: rgba(106, 171, 115, 0.22);
    border-color: #6aab73;
    color: #ffffff;
    font-weight: 700;
  }

  .cell-input.active {
    background: rgba(86, 168, 245, 0.22);
    border-color: #56a8f5;
  }

  .cell-weight.active {
    background: rgba(207, 142, 109, 0.22);
    border-color: #cf8e6d;
  }

  .op-sym {
    font-family: var(--font-mono);
    font-size: 16px;
    font-weight: 700;
    color: var(--pc-muted);
  }

  .lens-explain {
    margin-top: 10px;
    font-family: var(--font-mono);
    font-size: 12px;
    color: var(--pc-text);
    background: var(--pc-editor);
    border: 1px solid var(--pc-border);
    border-radius: 5px;
    padding: 6px 10px;
  }

  .muted-note {
    color: var(--pc-muted);
  }

  .shape-pills {
    display: flex;
    flex-wrap: wrap;
    gap: 7px;
  }

  .shape-pill {
    font-family: var(--font-mono);
    font-size: 11.5px;
    background: var(--pc-editor);
    border: 1px solid var(--pc-border);
    padding: 4px 8px;
    border-radius: 5px;
    color: var(--pc-text);
  }
</style>
