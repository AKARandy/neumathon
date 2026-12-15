<script lang="ts">
  import type { BackpropStepState, ParsedNetwork, RandomStepState } from '../lib/codeParser';

  interface Props {
    parsed: ParsedNetwork;
    stepNum: number;
    selectedRow: number;
    selectedNeuron: number;
    activeBackprop: BackpropStepState | null;
    activeRandom: RandomStepState | null;
    onSelectNeuron?: (col: number) => void;
  }

  let {
    parsed,
    stepNum,
    selectedRow,
    selectedNeuron,
    activeBackprop,
    activeRandom,
    onSelectNeuron,
  }: Props = $props();

  let hoverInfo = $state<string | null>(null);

  const fmt = (v: number | null, d = 2) => (v === null || !Number.isFinite(v) ? '?' : v.toFixed(d));

  // Active values for single-node mode (incorporates live scrubber when on Step 5 / 6)
  const liveX = $derived(parsed.scalars.x ?? 2.0);
  const liveW = $derived.by(() => {
    if (parsed.mode === 'backprop' && activeBackprop) return activeBackprop.w;
    if (parsed.mode === 'random_nudge' && activeRandom) return activeRandom.w;
    return parsed.scalars.w;
  });
  const liveB = $derived(parsed.has.b ? (parsed.scalars.b ?? 0.0) : null);
  const liveOut = $derived.by(() => {
    if (parsed.mode === 'backprop' && activeBackprop) return activeBackprop.y_pred;
    if (parsed.mode === 'random_nudge' && activeRandom) return activeRandom.w * liveX;
    return parsed.computed.output;
  });
  const liveLoss = $derived.by(() => {
    if (parsed.mode === 'backprop' && activeBackprop) return activeBackprop.loss;
    if (parsed.mode === 'random_nudge' && activeRandom) return activeRandom.loss;
    return parsed.computed.loss;
  });

  const activeFormula = $derived.by(() => {
    if (hoverInfo) return hoverInfo;
    if (parsed.mode === 'multi_scalar' && parsed.computed.multi) {
      const m = parsed.computed.multi;
      if (m.output !== null) {
        return `(${fmt(m.a1)} * ${fmt(parsed.scalars.v1, 1)}) + (${fmt(m.a2)} * ${fmt(parsed.scalars.v2, 1)}) = ${fmt(m.output)}`;
      }
      return 'Add v1, v2, output to combine h1 and h2';
    }
    if (parsed.mode === 'matrix' && parsed.matrix) {
      const r = Math.min(selectedRow, parsed.matrix.X.length - 1);
      const c = Math.min(selectedNeuron, parsed.matrix.W1.length - 1);
      const xv = parsed.matrix.X[r] ?? 0;
      const wv = parsed.matrix.W1[c] ?? 0;
      const bv = parsed.matrix.b1[c] ?? 0;
      const zv = parsed.matrix.z1[r]?.[c] ?? (xv * wv + bv);
      return `Neuron h${c + 1} (row ${r}): ${xv.toFixed(1)} * ${wv.toFixed(1)} ${bv >= 0 ? '+' : '-'} ${Math.abs(bv).toFixed(1)} = ${zv.toFixed(2)}`;
    }
    if (parsed.mode === 'mlp_sin') {
      return `1 input → ${parsed.mlpSummary.H} ReLU circles → 1 output (hover/run to inspect)`;
    }
    if (parsed.mode === 'backprop' && activeBackprop) {
      return `Step ${activeBackprop.step}: ${fmt(activeBackprop.w)} * ${fmt(liveX, 1)} = ${fmt(activeBackprop.y_pred)}  |  dw = ${activeBackprop.dw >= 0 ? '+' : ''}${fmt(activeBackprop.dw)}`;
    }
    if (parsed.mode === 'random_nudge' && activeRandom) {
      return `Try #${activeRandom.step}: ${activeRandom.kept ? 'KEPT' : 'REJECTED'} w_try=${fmt(activeRandom.w_try)} (loss ${fmt(activeRandom.loss_try)})`;
    }
    return parsed.computed.formulaText;
  });

  // Matrix preview nodes (up to 4 visible circles + ellipsis if > 4)
  const matrixNeurons = $derived.by(() => {
    if (!parsed.matrix) return [];
    const total = parsed.matrix.W1.length;
    const cap = Math.min(total, 4);
    const r = Math.min(selectedRow, parsed.matrix.X.length - 1);
    const xv = parsed.matrix.X[r] ?? 0;
    return Array.from({ length: cap }, (_, c) => {
      const wv = parsed.matrix!.W1[c] ?? 0;
      const bv = parsed.matrix!.b1[c] ?? 0;
      const zv = parsed.matrix!.z1[r]?.[c] ?? (xv * wv + bv);
      return { idx: c, wv, bv, zv };
    });
  });

  const mlpPreviewIndices = $derived.by(() => {
    const H = parsed.mlpSummary.H;
    if (H <= 5) return Array.from({ length: H }, (_, i) => i);
    return [0, 1, -1, H - 1]; // -1 renders ellipsis node
  });
</script>

<div class="canvas-shell">
  <div class="canvas-topbar">
    <span class="canvas-label">Visualizer · Live from Code</span>
    {#if parsed.mode !== 'empty'}
      <span class="canvas-hint">Hover nodes to inspect values</span>
    {/if}
  </div>

  <div class="canvas-stage">
    {#if parsed.mode === 'empty'}
      <div class="empty-prompt">
        <div class="empty-circle">?</div>
        <p class="empty-title">Start typing on the left (or hit <strong>Cheat</strong>)</p>
        <p class="empty-sub">Nodes and wires spawn live as you type predetermined variable names.</p>
      </div>
    {:else if parsed.mode === 'multi_scalar'}
      {@const mx = parsed.scalars.x ?? 2.0}
      {@const m = parsed.computed.multi}
      <svg viewBox="0 0 540 240" class="net-svg" role="img" aria-label="2-layer multi-neuron network">
        <defs>
          <marker id="arr-m" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#7A7E85" />
          </marker>
        </defs>

        <!-- Wires input -> h1, h2 -->
        {#if parsed.scalars.w1 !== null}
          <line x1="118" y1="112" x2="226" y2="68" stroke="#CF8E6D" stroke-width="2.2" marker-end="url(#arr-m)" />
          <text x="164" y="76" text-anchor="middle" class="edge-txt" fill="#CF8E6D">w1={fmt(parsed.scalars.w1, 1)}</text>
        {/if}
        {#if parsed.scalars.w2 !== null}
          <line x1="118" y1="128" x2="226" y2="172" stroke="#CF8E6D" stroke-width="2.2" marker-end="url(#arr-m)" />
          <text x="164" y="166" text-anchor="middle" class="edge-txt" fill="#CF8E6D">w2={fmt(parsed.scalars.w2, 1)}</text>
        {/if}

        <!-- Wires h1, h2 -> output -->
        {#if parsed.scalars.v1 !== null}
          <line x1="294" y1="68" x2="404" y2="112" stroke="#CF8E6D" stroke-width="2.2" marker-end="url(#arr-m)" />
          <text x="356" y="76" text-anchor="middle" class="edge-txt" fill="#CF8E6D">v1={fmt(parsed.scalars.v1, 1)}</text>
        {/if}
        {#if parsed.scalars.v2 !== null}
          <line x1="294" y1="172" x2="404" y2="128" stroke="#CF8E6D" stroke-width="2.2" marker-end="url(#arr-m)" />
          <text x="356" y="166" text-anchor="middle" class="edge-txt" fill="#CF8E6D">v2={fmt(parsed.scalars.v2, 1)}</text>
        {/if}

        <!-- Input node -->
        <g
          role="button"
          tabindex="0"
          class="node-g"
          onmouseenter={() => (hoverInfo = `Input x = ${fmt(mx, 1)}`)}
          onmouseleave={() => (hoverInfo = null)}
        >
          <circle cx="88" cy="120" r="30" fill="#1E1F22" stroke="#56A8F5" stroke-width="2.6" />
          <text x="88" y="116" text-anchor="middle" class="node-k" fill="#56A8F5">x</text>
          <text x="88" y="133" text-anchor="middle" class="node-v">{fmt(mx, 1)}</text>
        </g>

        <!-- Hidden neuron 1 -->
        <g
          role="button"
          tabindex="0"
          class="node-g"
          onmouseenter={() => (hoverInfo = `h1: ${fmt(mx, 1)} * ${fmt(parsed.scalars.w1, 1)} + (${fmt(parsed.scalars.b1 ?? 0, 1)}) = ${fmt(m?.a1 ?? null)}`)}
          onmouseleave={() => (hoverInfo = null)}
        >
          <circle cx="260" cy="64" r="30" fill="#1E1F22" stroke="#2AACB8" stroke-width="2.5" />
          <text x="260" y="60" text-anchor="middle" class="node-k" fill="#2AACB8">a1</text>
          <text x="260" y="77" text-anchor="middle" class="node-v">{fmt(m?.a1 ?? null)}</text>
          {#if parsed.scalars.b1 !== null}
            <rect x="239" y="21" width="42" height="18" rx="4" fill="#2B2D30" stroke="#2AACB8" stroke-width="1" />
            <text x="260" y="34" text-anchor="middle" class="badge-txt" fill="#2AACB8">{parsed.scalars.b1 >= 0 ? '+' : ''}{fmt(parsed.scalars.b1, 1)}</text>
          {/if}
        </g>

        <!-- Hidden neuron 2 -->
        {#if parsed.scalars.w2 !== null}
          <g
            role="button"
            tabindex="0"
            class="node-g"
            onmouseenter={() => (hoverInfo = `h2: ${fmt(mx, 1)} * ${fmt(parsed.scalars.w2, 1)} + (${fmt(parsed.scalars.b2 ?? 0, 1)}) = ${fmt(m?.a2 ?? null)}`)}
            onmouseleave={() => (hoverInfo = null)}
          >
            <circle cx="260" cy="176" r="30" fill="#1E1F22" stroke="#2AACB8" stroke-width="2.5" />
            <text x="260" y="172" text-anchor="middle" class="node-k" fill="#2AACB8">a2</text>
            <text x="260" y="189" text-anchor="middle" class="node-v">{fmt(m?.a2 ?? null)}</text>
            {#if parsed.scalars.b2 !== null}
              <rect x="239" y="198" width="42" height="18" rx="4" fill="#2B2D30" stroke="#2AACB8" stroke-width="1" />
              <text x="260" y="211" text-anchor="middle" class="badge-txt" fill="#2AACB8">{parsed.scalars.b2 >= 0 ? '+' : ''}{fmt(parsed.scalars.b2, 1)}</text>
            {/if}
          </g>
        {/if}

        <!-- Output node -->
        {#if parsed.has.output}
          <g
            role="button"
            tabindex="0"
            class="node-g"
            onmouseenter={() => (hoverInfo = `output: (${fmt(m?.a1 ?? null)} * ${fmt(parsed.scalars.v1, 1)}) + (${fmt(m?.a2 ?? null)} * ${fmt(parsed.scalars.v2, 1)}) = ${fmt(m?.output ?? null)}`)}
            onmouseleave={() => (hoverInfo = null)}
          >
            <circle cx="436" cy="120" r="32" fill="#1E1F22" stroke="#6AAB73" stroke-width="2.6" />
            <text x="436" y="116" text-anchor="middle" class="node-k" fill="#6AAB73">output</text>
            <text x="436" y="133" text-anchor="middle" class="node-v">{fmt(m?.output ?? null)}</text>
          </g>
        {/if}
      </svg>
    {:else if parsed.mode === 'matrix' && parsed.matrix}
      {@const r = Math.min(selectedRow, parsed.matrix.X.length - 1)}
      {@const xv = parsed.matrix.X[r] ?? 0}
      {@const nCount = matrixNeurons.length}
      {@const gapY = nCount <= 2 ? 96 : nCount === 3 ? 68 : 52}
      {@const startY = 120 - ((nCount - 1) * gapY) / 2}
      <svg viewBox="0 0 540 240" class="net-svg" role="img" aria-label="Matrix neurons diagram">
        <defs>
          <marker id="arr-mat" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#CF8E6D" />
          </marker>
        </defs>

        <!-- Input sample circle -->
        <circle cx="120" cy="120" r="32" fill="#1E1F22" stroke="#56A8F5" stroke-width="2.8" />
        <text x="120" y="115" text-anchor="middle" class="node-k" fill="#56A8F5">X[{r}]</text>
        <text x="120" y="133" text-anchor="middle" class="node-v">{xv.toFixed(1)}</text>

        <!-- Hidden neuron circles -->
        {#each matrixNeurons as mn, i}
          {@const cy = startY + i * gapY}
          {@const active = mn.idx === selectedNeuron}
          <line
            x1="154"
            y1="120"
            x2="342"
            y2={cy}
            stroke="#CF8E6D"
            stroke-width={active ? 2.6 : 1.7}
            opacity={active ? 1 : 0.65}
            marker-end="url(#arr-mat)"
          />
          <text x="248" y={(120 + cy) / 2 - 6} text-anchor="middle" class="edge-txt" fill="#CF8E6D">
            {mn.wv.toFixed(1)}
          </text>

          <g
            role="button"
            tabindex="0"
            class="node-g"
            onmouseenter={() => onSelectNeuron?.(mn.idx)}
            onclick={() => onSelectNeuron?.(mn.idx)}
            onkeydown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelectNeuron?.(mn.idx);
              }
            }}
          >
            <circle
              cx="374"
              cy={cy}
              r={nCount > 3 ? 22 : 28}
              fill="#1E1F22"
              stroke={active ? '#6AAB73' : '#2AACB8'}
              stroke-width={active ? 3 : 2}
            />
            <text x="374" y={cy - 3} text-anchor="middle" class="node-k" fill={active ? '#6AAB73' : '#2AACB8'}>
              h{mn.idx + 1}
            </text>
            <text x="374" y={cy + 13} text-anchor="middle" class="node-v-sm">{mn.zv.toFixed(2)}</text>
            <rect x="408" y={cy - 10} width="46" height="20" rx="4" fill="#2B2D30" stroke="#2AACB8" stroke-width="1" />
            <text x="431" y={cy + 4} text-anchor="middle" class="badge-txt" fill="#2AACB8">
              {mn.bv >= 0 ? '+' : ''}{mn.bv.toFixed(1)}
            </text>
          </g>
        {/each}
      </svg>
    {:else if parsed.mode === 'mlp_sin'}
      {@const H = parsed.mlpSummary.H}
      <svg viewBox="0 0 540 240" class="net-svg" role="img" aria-label="1 to H to 1 MLP architecture">
        <defs>
          <marker id="arr-mlp" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#CF8E6D" />
          </marker>
        </defs>

        <!-- Layer labels -->
        <text x="90" y="28" text-anchor="middle" class="layer-hdr" fill="#56A8F5">Input (1)</text>
        <text x="270" y="28" text-anchor="middle" class="layer-hdr" fill="#2AACB8">Hidden ({H} ReLU)</text>
        <text x="450" y="28" text-anchor="middle" class="layer-hdr" fill="#6AAB73">Output (1)</text>

        <!-- Connections -->
        {#each mlpPreviewIndices as idx, pos}
          {@const cy = 62 + pos * 46}
          {#if idx !== -1}
            <line x1="120" y1="128" x2="242" y2={cy} stroke="#CF8E6D" stroke-width="1.6" opacity="0.65" marker-end="url(#arr-mlp)" />
            <line x1="298" y1={cy} x2="418" y2="128" stroke="#CF8E6D" stroke-width="1.6" opacity="0.65" marker-end="url(#arr-mlp)" />
          {/if}
        {/each}

        <text x="180" y="64" text-anchor="middle" class="edge-txt" fill="#CF8E6D">W1 (1×{H})</text>
        <text x="360" y="64" text-anchor="middle" class="edge-txt" fill="#CF8E6D">W2 ({H}×1)</text>

        <!-- Input x circle -->
        <circle cx="90" cy="128" r="28" fill="#1E1F22" stroke="#56A8F5" stroke-width="2.6" />
        <text x="90" y="124" text-anchor="middle" class="node-k" fill="#56A8F5">X</text>
        <text x="90" y="140" text-anchor="middle" class="node-v-sm">(60×1)</text>

        <!-- Hidden ReLU circles (compressed) -->
        {#each mlpPreviewIndices as idx, pos}
          {@const cy = 62 + pos * 46}
          {#if idx === -1}
            <text x="270" y={cy + 5} text-anchor="middle" class="dots-txt" fill="#7A7E85">⋮ ({H - 3} more)</text>
          {:else}
            <circle cx="270" cy={cy} r="20" fill="#1E1F22" stroke="#2AACB8" stroke-width="2" />
            <text x="270" y={cy + 4} text-anchor="middle" class="node-v-sm" fill="#6AAB73">h{idx + 1}</text>
          {/if}
        {/each}

        <!-- Output circle -->
        <circle cx="450" cy="128" r="28" fill="#1E1F22" stroke="#6AAB73" stroke-width="2.6" />
        <text x="450" y="124" text-anchor="middle" class="node-k" fill="#6AAB73">y_pred</text>
        <text x="450" y="140" text-anchor="middle" class="node-v-sm">sin(x)</text>
      </svg>
    {:else}
      <!-- SINGLE / RELU / RANDOM / BACKPROP CIRCLES -->
      {@const showBackprop = parsed.mode === 'backprop' && (parsed.has.dw || parsed.has.loss)}
      {@const hasLossNode = parsed.has.loss && (liveLoss !== null || stepNum >= 5)}
      {@const xPos = hasLossNode ? 90 : 115}
      {@const midPos = hasLossNode ? 255 : 270}
      {@const outPos = hasLossNode ? 255 : 425}
      {@const lossPos = 445}
      <svg viewBox="0 0 540 240" class="net-svg" role="img" aria-label="Single neuron computation graph">
        <defs>
          <marker id="arr-fwd" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#7A7E85" />
          </marker>
          <marker id="arr-bwd" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#F75464" />
          </marker>
        </defs>

        {#if hasLossNode}
          <!-- 3-circle flow: x -> y_pred -> loss (matches Mockup 1!) -->
          {#if parsed.has.w}
            <line x1={xPos + 34} y1="112" x2={outPos - 36} y2="112" stroke="#7A7E85" stroke-width="2.2" marker-end="url(#arr-fwd)" />
            <text x={(xPos + outPos) / 2} y="96" text-anchor="middle" class="edge-txt" fill="#CF8E6D">
              w = {fmt(liveW)}
            </text>
          {/if}

          <line x1={outPos + 34} y1="112" x2={lossPos - 36} y2="112" stroke="#7A7E85" stroke-width="2.2" marker-end="url(#arr-fwd)" />
          <text x={(outPos + lossPos) / 2} y="96" text-anchor="middle" class="edge-txt" fill="#BCBEC4">
            (y_pred - y_true)²
          </text>

          {#if showBackprop && activeBackprop}
            <!-- Coral-red backward arrows flowing right-to-left -->
            <line x1={lossPos - 36} y1="136" x2={outPos + 36} y2="136" stroke="#F75464" stroke-width="2.4" marker-end="url(#arr-bwd)" />
            <text x={(outPos + lossPos) / 2} y="156" text-anchor="middle" class="edge-txt" fill="#F75464">
              dL/dy = {fmt(activeBackprop.dloss_dy, 1)}
            </text>

            <line x1={outPos - 36} y1="136" x2={xPos + 36} y2="136" stroke="#F75464" stroke-width="2.4" marker-end="url(#arr-bwd)" />
            <text x={(xPos + outPos) / 2} y="156" text-anchor="middle" class="edge-txt" fill="#F75464">
              dw = {fmt(activeBackprop.dw, 1)}
            </text>
          {/if}

          <!-- Node: x -->
          <g
            role="button"
            tabindex="0"
            class="node-g"
            onmouseenter={() => (hoverInfo = `Input x = ${fmt(liveX, 1)}`)}
            onmouseleave={() => (hoverInfo = null)}
          >
            <circle cx={xPos} cy="120" r="32" fill="#1E1F22" stroke="#56A8F5" stroke-width="2.8" />
            <text x={xPos} y="116" text-anchor="middle" class="node-k" fill="#56A8F5">x:</text>
            <text x={xPos} y="135" text-anchor="middle" class="node-v">{fmt(liveX, 1)}</text>
          </g>

          <!-- Node: y_pred -->
          <g
            role="button"
            tabindex="0"
            class="node-g"
            onmouseenter={() => (hoverInfo = `y_pred = ${fmt(liveW)} * ${fmt(liveX, 1)} = ${fmt(liveOut)}`)}
            onmouseleave={() => (hoverInfo = null)}
          >
            <circle cx={outPos} cy="120" r="32" fill="#1E1F22" stroke="#6AAB73" stroke-width="2.8" />
            <text x={outPos} y="116" text-anchor="middle" class="node-k" fill="#6AAB73">y_pred:</text>
            <text x={outPos} y="135" text-anchor="middle" class="node-v">{fmt(liveOut)}</text>
          </g>

          <!-- Node: loss -->
          <g
            role="button"
            tabindex="0"
            class="node-g"
            onmouseenter={() => (hoverInfo = `loss = (${fmt(liveOut)} - ${fmt(parsed.scalars.y_true ?? 6.0, 1)})² = ${fmt(liveLoss)}`)}
            onmouseleave={() => (hoverInfo = null)}
          >
            <circle cx={lossPos} cy="120" r="32" fill="#1E1F22" stroke="#F75464" stroke-width="2.8" />
            <text x={lossPos} y="116" text-anchor="middle" class="node-k" fill="#F75464">loss:</text>
            <text x={lossPos} y="135" text-anchor="middle" class="node-v">{fmt(liveLoss)}</text>
          </g>
        {:else}
          <!-- Classic 1-neuron spawn flow (matches Mockup A!): x -> (+b / ReLU) -> output -->
          {#if parsed.has.w || parsed.has.b || parsed.has.output}
            <line x1={xPos + 34} y1="120" x2={midPos - 36} y2="120" stroke="#7A7E85" stroke-width="2.2" marker-end="url(#arr-fwd)" />
            {#if parsed.has.w}
              <text x={(xPos + midPos) / 2} y="106" text-anchor="middle" class="edge-txt" fill="#CF8E6D">
                w = {fmt(liveW, 1)}
              </text>
            {/if}
          {/if}

          {#if parsed.has.output}
            <line x1={midPos + 34} y1="120" x2={outPos - 36} y2="120" stroke="#7A7E85" stroke-width="2.2" marker-end="url(#arr-fwd)" />
          {/if}

          <!-- Input x circle -->
          {#if parsed.has.x}
            <g
              role="button"
              tabindex="0"
              class="node-g"
              onmouseenter={() => (hoverInfo = `Input x = ${fmt(liveX, 1)}`)}
              onmouseleave={() => (hoverInfo = null)}
            >
              <circle cx={xPos} cy="120" r="32" fill="#1E1F22" stroke="#56A8F5" stroke-width="2.8" />
              <text x={xPos} y="116" text-anchor="middle" class="node-k" fill="#56A8F5">x:</text>
              <text x={xPos} y="135" text-anchor="middle" class="node-v">{fmt(liveX, 1)}</text>
            </g>
          {/if}

          <!-- Neuron / Bias (+ ReLU badge) circle -->
          {#if parsed.has.w || parsed.has.b || parsed.has.relu}
            <g
              role="button"
              tabindex="0"
              class="node-g"
              opacity={parsed.has.relu && !parsed.computed.reluActive ? 0.52 : 1}
              onmouseenter={() => (hoverInfo = `z = ${fmt(liveX, 1)} * ${fmt(liveW ?? 1, 1)} ${liveB !== null ? (liveB >= 0 ? '+ ' + fmt(liveB, 1) : '- ' + fmt(Math.abs(liveB), 1)) : ''} = ${fmt(parsed.computed.z)}`)}
              onmouseleave={() => (hoverInfo = null)}
            >
              <circle
                cx={midPos}
                cy="120"
                r="32"
                fill="#1E1F22"
                stroke={parsed.has.b ? '#2AACB8' : '#CF8E6D'}
                stroke-width="2.8"
              />
              {#if parsed.has.b}
                <text x={midPos} y="116" text-anchor="middle" class="node-k" fill="#2AACB8">
                  + b:
                </text>
                <text x={midPos} y="135" text-anchor="middle" class="node-v">{fmt(liveB, 1)}</text>
              {:else}
                <text x={midPos} y="124" text-anchor="middle" class="node-k" fill="#CF8E6D">w · x</text>
              {/if}

              {#if parsed.has.relu}
                <rect x={midPos - 26} y="66" width="52" height="20" rx="5" fill="#2B2D30" stroke={parsed.computed.reluActive ? '#6AAB73' : '#F75464'} stroke-width="1.2" />
                <text x={midPos} y="80" text-anchor="middle" class="badge-txt" fill={parsed.computed.reluActive ? '#6AAB73' : '#F75464'}>
                  {parsed.computed.reluActive ? 'ReLU ✓' : 'ReLU = 0'}
                </text>
              {/if}
            </g>
          {/if}

          <!-- Output circle -->
          {#if parsed.has.output}
            <g
              role="button"
              tabindex="0"
              class="node-g"
              onmouseenter={() => (hoverInfo = parsed.computed.formulaText)}
              onmouseleave={() => (hoverInfo = null)}
            >
              <circle cx={outPos} cy="120" r="32" fill="#1E1F22" stroke="#6AAB73" stroke-width="2.8" />
              <text x={outPos} y="116" text-anchor="middle" class="node-k" fill="#6AAB73">output:</text>
              <text x={outPos} y="135" text-anchor="middle" class="node-v">{fmt(liveOut)}</text>
            </g>
          {/if}
        {/if}
      </svg>
    {/if}

    {#if activeFormula}
      <div class="formula-pill">{activeFormula}</div>
    {/if}
  </div>
</div>

<style>
  .canvas-shell {
    display: flex;
    flex-direction: column;
    background: var(--pc-canvas);
    background-image:
      linear-gradient(to right, rgba(255, 255, 255, 0.035) 1px, transparent 1px),
      linear-gradient(to bottom, rgba(255, 255, 255, 0.035) 1px, transparent 1px);
    background-size: 24px 24px;
    border-bottom: 1px solid var(--pc-border);
    min-height: 230px;
    flex: 1 1 250px;
  }

  .canvas-topbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 14px;
    background: var(--pc-chrome);
    border-bottom: 1px solid var(--pc-border);
    font-size: 12px;
  }

  .canvas-label {
    font-weight: 600;
    color: var(--pc-text);
  }

  .canvas-hint {
    color: var(--pc-muted);
    font-size: 12px;
  }

  .canvas-stage {
    position: relative;
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 12px 14px 14px;
    min-height: 196px;
  }

  .net-svg {
    width: 100%;
    max-width: 540px;
    height: auto;
    display: block;
  }

  .empty-prompt {
    text-align: center;
    max-width: 340px;
    padding: 16px;
  }

  .empty-circle {
    width: 52px;
    height: 52px;
    margin: 0 auto 12px;
    border-radius: 50%;
    border: 2px dashed var(--pc-border);
    display: grid;
    place-items: center;
    font-family: var(--font-mono);
    font-size: 18px;
    color: var(--pc-muted);
  }

  .empty-title {
    margin: 0 0 4px;
    font-size: 13.5px;
    color: var(--pc-text);
  }

  .empty-sub {
    margin: 0;
    font-size: 12.5px;
    color: var(--pc-muted);
  }

  .formula-pill {
    margin-top: 6px;
    padding: 5px 12px;
    border-radius: 6px;
    background: var(--pc-chrome);
    border: 1px solid var(--pc-border);
    font-family: var(--font-mono);
    font-size: 12.5px;
    color: var(--pc-text);
    text-align: center;
    max-width: 100%;
  }

  .node-g {
    cursor: pointer;
    outline: none;
  }

  .node-k {
    font-family: var(--font-mono);
    font-size: 12.5px;
    font-weight: 700;
  }

  .node-v {
    font-family: var(--font-mono);
    font-size: 14px;
    font-weight: 700;
    fill: var(--pc-text);
  }

  .node-v-sm {
    font-family: var(--font-mono);
    font-size: 12px;
    font-weight: 600;
    fill: var(--pc-text);
  }

  .edge-txt {
    font-family: var(--font-mono);
    font-size: 12.5px;
    font-weight: 600;
  }

  .badge-txt {
    font-family: var(--font-mono);
    font-size: 12px;
    font-weight: 700;
  }

  .layer-hdr {
    font-family: var(--font-mono);
    font-size: 12px;
    font-weight: 700;
  }

  .dots-txt {
    font-family: var(--font-mono);
    font-size: 12px;
    font-weight: 600;
  }
</style>
