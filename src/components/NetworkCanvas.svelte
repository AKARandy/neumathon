<script lang="ts">
  import type {
    Backprop2StepState,
    BackpropStepState,
    ParsedNetwork,
    RandomStepState,
  } from '../lib/codeParser';

  interface Props {
    parsed: ParsedNetwork;
    lessonNum: number;
    selectedRow: number;
    selectedNeuron: number;
    activeBackprop: BackpropStepState | null;
    activeBackprop2: Backprop2StepState | null;
    activeRandom: RandomStepState | null;
    onSelectNeuron?: (col: number) => void;
  }

  let {
    parsed,
    lessonNum,
    selectedRow,
    selectedNeuron,
    activeBackprop,
    activeBackprop2,
    activeRandom,
    onSelectNeuron,
  }: Props = $props();

  let hoverInfo = $state<string | null>(null);

  const fmt = (v: number | null, d = 2) => (v === null || !Number.isFinite(v) ? '?' : v.toFixed(d));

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
    if (parsed.mode === 'multi_list' && parsed.multiList) {
      const m = parsed.multiList;
      return `x = ${fmt(m.x, 1)} -> [${m.outputs.map((o) => o.toFixed(2)).join(', ')}] (${m.weights.length} neurons)`;
    }
    if (parsed.mode === 'two_layer_list' && parsed.twoLayer) {
      const t = parsed.twoLayer;
      if (t.y_pred !== null) {
        return `a1 = [${t.a1.map((v) => v.toFixed(2)).join(', ')}] -> y_pred = ${fmt(t.y_pred)}`;
      }
      return `a1 = [${t.a1.map((v) => v.toFixed(2)).join(', ')}] — add w2 to combine`;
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
    if (parsed.mode === 'backprop_2layer' && activeBackprop2) {
      return `Step ${activeBackprop2.step}: y_pred=${fmt(activeBackprop2.y_pred)} | loss=${fmt(activeBackprop2.loss, 3)} | dw1=[${activeBackprop2.dw1.map((v) => v.toFixed(2)).join(', ')}]`;
    }
    if (parsed.mode === 'mlp_sin') {
      return `1 input → ${parsed.mlpSummary.H} pure-Python ReLU neurons → 1 sin(x) prediction`;
    }
    if (parsed.mode === 'backprop' && activeBackprop) {
      return `Step ${activeBackprop.step}: ${fmt(activeBackprop.w)} * ${fmt(liveX, 1)} = ${fmt(activeBackprop.y_pred)}  |  dw = ${activeBackprop.dw >= 0 ? '+' : ''}${fmt(activeBackprop.dw)}`;
    }
    if (parsed.mode === 'random_nudge' && activeRandom) {
      return `Try #${activeRandom.step}: ${activeRandom.kept ? 'KEPT' : 'WASTED'} w_try=${fmt(activeRandom.w_try)} (loss ${fmt(activeRandom.loss_try)})`;
    }
    return parsed.computed.formulaText;
  });

  const matrixNeurons = $derived.by(() => {
    if (!parsed.matrix) return [];
    const total = parsed.matrix.W1.length;
    const cap = Math.min(total, 5);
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
    return [0, 1, -1, H - 1];
  });
</script>

<div class="canvas-shell">
  <div class="canvas-topbar">
    <span class="canvas-label">Visualizer · Live from Python</span>
    {#if parsed.mode !== 'empty'}
      <span class="canvas-hint">Hover circles to inspect</span>
    {/if}
  </div>

  <div class="canvas-stage">
    {#if parsed.mode === 'empty'}
      <div class="empty-prompt">
        <div class="empty-circle">?</div>
        <p class="empty-title">Start typing in the editor (or hit <strong>Cheat</strong>)</p>
        <p class="empty-sub">Circles and arrows appear live as you write variables.</p>
      </div>

    {:else if parsed.mode === 'multi_list' && parsed.multiList}
      {@const m = parsed.multiList}
      {@const count = m.weights.length}
      {@const gapY = count <= 2 ? 88 : count === 3 ? 64 : count <= 5 ? 44 : 32}
      {@const startY = 122 - ((count - 1) * gapY) / 2}
      <svg viewBox="0 0 540 244" class="net-svg" role="img" aria-label="Single input multi-neuron list diagram">
        <defs>
          <marker id="arr-ml" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#CF8E6D" />
          </marker>
        </defs>

        <g
          role="button"
          tabindex="0"
          class="node-g"
          onmouseenter={() => (hoverInfo = `Input x = ${fmt(m.x, 1)} (shared by all ${count} neurons)`)}
          onmouseleave={() => (hoverInfo = null)}
        >
          <circle cx="104" cy="122" r="32" fill="#1E1F22" stroke="#56A8F5" stroke-width="2.8" />
          <text x="104" y="117" text-anchor="middle" class="node-k" fill="#56A8F5">x</text>
          <text x="104" y="135" text-anchor="middle" class="node-v">{fmt(m.x, 1)}</text>
        </g>

        {#each m.weights as wj, i}
          {@const cy = startY + i * gapY}
          {@const bj = m.biases[i] ?? 0}
          {@const outj = m.outputs[i] ?? 0}
          {@const r = count > 4 ? 17 : count > 3 ? 21 : 26}
          <line x1="138" y1="122" x2={346 - r} y2={cy} stroke="#CF8E6D" stroke-width="2" marker-end="url(#arr-ml)" />
          <text x="234" y={(122 + cy) / 2 - 5} text-anchor="middle" class="edge-txt" fill="#CF8E6D">
            w={wj.toFixed(1)}
          </text>

          <g
            role="button"
            tabindex="0"
            class="node-g"
            onmouseenter={() => (hoverInfo = `h${i + 1}: ${fmt(m.x, 1)} * ${wj.toFixed(1)} ${bj >= 0 ? '+' : '-'} ${Math.abs(bj).toFixed(1)} -> ${outj.toFixed(2)}`)}
            onmouseleave={() => (hoverInfo = null)}
          >
            <circle cx="352" cy={cy} {r} fill="#1E1F22" stroke={outj > 0 ? '#6AAB73' : '#7A7E85'} stroke-width="2.4" />
            <text x="352" y={cy - 2} text-anchor="middle" class="node-k" fill="#2AACB8">h{i + 1}</text>
            <text x="352" y={cy + 12} text-anchor="middle" class="node-v-sm">{outj.toFixed(2)}</text>

            <rect x="386" y={cy - 10} width="54" height="20" rx="4" fill="#2B2D30" stroke="#2AACB8" stroke-width="1" />
            <text x="413" y={cy + 4} text-anchor="middle" class="badge-txt" fill="#2AACB8">
              b={bj >= 0 ? '+' : ''}{bj.toFixed(1)}
            </text>
          </g>
        {/each}
      </svg>

    {:else if parsed.mode === 'two_layer_list' && parsed.twoLayer}
      {@const t = parsed.twoLayer}
      {@const count = t.w1.length}
      {@const gapY = count <= 2 ? 96 : count === 3 ? 68 : 48}
      {@const startY = 122 - ((count - 1) * gapY) / 2}
      <svg viewBox="0 0 540 244" class="net-svg" role="img" aria-label="2-layer ReLU network">
        <defs>
          <marker id="arr-tl" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#7A7E85" />
          </marker>
        </defs>

        <text x="86" y="24" text-anchor="middle" class="layer-hdr" fill="#56A8F5">Input</text>
        <text x="260" y="24" text-anchor="middle" class="layer-hdr" fill="#2AACB8">Layer 1 (ReLU)</text>
        <text x="440" y="24" text-anchor="middle" class="layer-hdr" fill="#6AAB73">Layer 2</text>

        <g
          role="button"
          tabindex="0"
          class="node-g"
          onmouseenter={() => (hoverInfo = `Input x = ${fmt(t.x, 1)}`)}
          onmouseleave={() => (hoverInfo = null)}
        >
          <circle cx="86" cy="126" r="30" fill="#1E1F22" stroke="#56A8F5" stroke-width="2.6" />
          <text x="86" y="121" text-anchor="middle" class="node-k" fill="#56A8F5">x</text>
          <text x="86" y="138" text-anchor="middle" class="node-v">{fmt(t.x, 1)}</text>
        </g>

        {#each t.w1 as w1j, i}
          {@const cy = startY + i * gapY}
          {@const b1j = t.b1[i] ?? 0}
          {@const a1j = t.a1[i] ?? 0}
          {@const w2j = t.w2[i] ?? 0}
          <line x1="118" y1="126" x2="226" y2={cy} stroke="#CF8E6D" stroke-width="2" marker-end="url(#arr-tl)" />
          <text x="166" y={(126 + cy) / 2 - 5} text-anchor="middle" class="edge-txt" fill="#CF8E6D">
            w1={w1j.toFixed(1)}
          </text>

          {#if t.y_pred !== null}
            <line x1="292" y1={cy} x2="404" y2="126" stroke="#CF8E6D" stroke-width="2" marker-end="url(#arr-tl)" />
            <text x="352" y={(cy + 126) / 2 - 5} text-anchor="middle" class="edge-txt" fill="#CF8E6D">
              w2={w2j.toFixed(1)}
            </text>
          {/if}

          <g
            role="button"
            tabindex="0"
            class="node-g"
            opacity={a1j > 0 ? 1 : 0.62}
            onmouseenter={() => (hoverInfo = `a1[${i}] = ReLU(${fmt(t.x, 1)}*${w1j.toFixed(1)} + ${b1j.toFixed(1)}) = ${a1j.toFixed(2)}`)}
            onmouseleave={() => (hoverInfo = null)}
          >
            <circle cx="260" cy={cy} r="28" fill="#1E1F22" stroke="#2AACB8" stroke-width="2.5" />
            <text x="260" y={cy - 4} text-anchor="middle" class="node-k" fill="#2AACB8">a1[{i}]</text>
            <text x="260" y={cy + 13} text-anchor="middle" class="node-v-sm">{a1j.toFixed(2)}</text>
            <rect x="236" y={i === 0 ? cy - 42 : cy + 25} width="48" height="17" rx="4" fill="#2B2D30" stroke="#2AACB8" stroke-width="1" />
            <text x="260" y={i === 0 ? cy - 30 : cy + 37} text-anchor="middle" class="badge-txt" fill="#2AACB8">
              {b1j >= 0 ? '+' : ''}{b1j.toFixed(1)}
            </text>
          </g>
        {/each}

        {#if t.y_pred !== null}
          <g
            role="button"
            tabindex="0"
            class="node-g"
            onmouseenter={() => (hoverInfo = `y_pred = sum(a1[j]*w2[j]) + ${t.b2.toFixed(1)} = ${fmt(t.y_pred)}`)}
            onmouseleave={() => (hoverInfo = null)}
          >
            <circle cx="440" cy="126" r="32" fill="#1E1F22" stroke="#6AAB73" stroke-width="2.6" />
            <text x="440" y="121" text-anchor="middle" class="node-k" fill="#6AAB73">y_pred</text>
            <text x="440" y="139" text-anchor="middle" class="node-v">{fmt(t.y_pred)}</text>
          </g>
        {/if}
      </svg>

    {:else if parsed.mode === 'backprop_2layer' && activeBackprop2}
      {@const s = activeBackprop2}
      <svg viewBox="0 0 560 252" class="net-svg" role="img" aria-label="2-layer forward and backward backprop flow">
        <defs>
          <marker id="arr-fwd2" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#7A7E85" />
          </marker>
          <marker id="arr-bwd2" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#F75464" />
          </marker>
        </defs>

        <!-- Top forward wires -->
        <line x1="94" y1="112" x2="174" y2="66" stroke="#7A7E85" stroke-width="2" marker-end="url(#arr-fwd2)" />
        <text x="128" y="76" text-anchor="middle" class="edge-txt" fill="#CF8E6D">{s.w1[0].toFixed(2)}</text>

        <line x1="94" y1="126" x2="174" y2="170" stroke="#7A7E85" stroke-width="2" marker-end="url(#arr-fwd2)" />
        <text x="128" y="160" text-anchor="middle" class="edge-txt" fill="#CF8E6D">{s.w1[1].toFixed(2)}</text>

        <line x1="230" y1="64" x2="322" y2="108" stroke="#7A7E85" stroke-width="2" marker-end="url(#arr-fwd2)" />
        <text x="280" y="76" text-anchor="middle" class="edge-txt" fill="#CF8E6D">{s.w2[0].toFixed(2)}</text>

        <line x1="230" y1="172" x2="322" y2="124" stroke="#7A7E85" stroke-width="2" marker-end="url(#arr-fwd2)" />
        <text x="280" y="162" text-anchor="middle" class="edge-txt" fill="#CF8E6D">{s.w2[1].toFixed(2)}</text>

        <line x1="388" y1="110" x2="454" y2="110" stroke="#7A7E85" stroke-width="2" marker-end="url(#arr-fwd2)" />

        <!-- Coral-red BACKWARD wires -->
        <line x1="454" y1="132" x2="388" y2="132" stroke="#F75464" stroke-width="2.4" marker-end="url(#arr-bwd2)" />
        <text x="421" y="150" text-anchor="middle" class="edge-txt" fill="#F75464">dL={s.dloss_dy.toFixed(2)}</text>

        <line x1="322" y1="130" x2="232" y2="82" stroke="#F75464" stroke-width="1.8" stroke-dasharray="4 3" marker-end="url(#arr-bwd2)" />
        <line x1="322" y1="134" x2="232" y2="184" stroke="#F75464" stroke-width="1.8" stroke-dasharray="4 3" marker-end="url(#arr-bwd2)" />
        <text x="280" y="205" text-anchor="middle" class="edge-txt" fill="#F75464">dw2=[{s.dw2[0].toFixed(2)}, {s.dw2[1].toFixed(2)}]</text>

        <line x1="174" y1="84" x2="94" y2="132" stroke="#F75464" stroke-width="1.8" stroke-dasharray="4 3" marker-end="url(#arr-bwd2)" />
        <line x1="174" y1="186" x2="94" y2="138" stroke="#F75464" stroke-width="1.8" stroke-dasharray="4 3" marker-end="url(#arr-bwd2)" />
        <text x="134" y="220" text-anchor="middle" class="edge-txt" fill="#F75464">dw1=[{s.dw1[0].toFixed(2)}, {s.dw1[1].toFixed(2)}]</text>

        <!-- Circles -->
        <circle cx="64" cy="122" r="28" fill="#1E1F22" stroke="#56A8F5" stroke-width="2.6" />
        <text x="64" y="117" text-anchor="middle" class="node-k" fill="#56A8F5">x</text>
        <text x="64" y="134" text-anchor="middle" class="node-v-sm">{fmt(parsed.scalars.x ?? 1.5, 1)}</text>

        <g opacity={s.z1[0] > 0 ? 1 : 0.48}>
          <circle cx="204" cy="64" r="26" fill="#1E1F22" stroke="#2AACB8" stroke-width="2.4" />
          <text x="204" y="60" text-anchor="middle" class="node-k" fill="#2AACB8">a1[0]</text>
          <text x="204" y="76" text-anchor="middle" class="node-v-sm">{s.a1[0].toFixed(2)}</text>
        </g>

        <g opacity={s.z1[1] > 0 ? 1 : 0.48}>
          <circle cx="204" cy="176" r="26" fill="#1E1F22" stroke="#2AACB8" stroke-width="2.4" />
          <text x="204" y="172" text-anchor="middle" class="node-k" fill="#2AACB8">a1[1]</text>
          <text x="204" y="188" text-anchor="middle" class="node-v-sm">{s.a1[1].toFixed(2)}</text>
        </g>

        <circle cx="356" cy="120" r="30" fill="#1E1F22" stroke="#6AAB73" stroke-width="2.6" />
        <text x="356" y="115" text-anchor="middle" class="node-k" fill="#6AAB73">y_pred</text>
        <text x="356" y="133" text-anchor="middle" class="node-v-sm">{s.y_pred.toFixed(2)}</text>

        <circle cx="490" cy="120" r="30" fill="#1E1F22" stroke="#F75464" stroke-width="2.6" />
        <text x="490" y="115" text-anchor="middle" class="node-k" fill="#F75464">loss</text>
        <text x="490" y="133" text-anchor="middle" class="node-v-sm">{s.loss.toFixed(3)}</text>
      </svg>

    {:else if parsed.mode === 'matrix' && parsed.matrix}
      {@const r = Math.min(selectedRow, parsed.matrix.X.length - 1)}
      {@const xv = parsed.matrix.X[r] ?? 0}
      {@const nCount = matrixNeurons.length}
      {@const gapY = nCount <= 2 ? 96 : nCount === 3 ? 68 : 48}
      {@const startY = 120 - ((nCount - 1) * gapY) / 2}
      <svg viewBox="0 0 540 240" class="net-svg" role="img" aria-label="2D list matrix neurons diagram">
        <defs>
          <marker id="arr-mat" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#CF8E6D" />
          </marker>
        </defs>

        <circle cx="120" cy="120" r="32" fill="#1E1F22" stroke="#56A8F5" stroke-width="2.8" />
        <text x="120" y="115" text-anchor="middle" class="node-k" fill="#56A8F5">X[{r}][0]</text>
        <text x="120" y="133" text-anchor="middle" class="node-v">{xv.toFixed(1)}</text>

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
              r={nCount > 3 ? 21 : 28}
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
      {@const N = parsed.mlpSummary.n}
      <svg viewBox="0 0 540 240" class="net-svg" role="img" aria-label="1 to H to 1 pure-Python MLP architecture">
        <defs>
          <marker id="arr-mlp" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#CF8E6D" />
          </marker>
        </defs>

        <text x="90" y="28" text-anchor="middle" class="layer-hdr" fill="#56A8F5">Input (1)</text>
        <text x="270" y="28" text-anchor="middle" class="layer-hdr" fill="#2AACB8">Hidden ({H} ReLU)</text>
        <text x="450" y="28" text-anchor="middle" class="layer-hdr" fill="#6AAB73">Output (1)</text>

        {#each mlpPreviewIndices as idx, pos}
          {@const cy = 62 + pos * 46}
          {#if idx !== -1}
            <line x1="120" y1="128" x2="242" y2={cy} stroke="#CF8E6D" stroke-width="1.6" opacity="0.65" marker-end="url(#arr-mlp)" />
            <line x1="298" y1={cy} x2="418" y2="128" stroke="#CF8E6D" stroke-width="1.6" opacity="0.65" marker-end="url(#arr-mlp)" />
          {/if}
        {/each}

        <text x="180" y="64" text-anchor="middle" class="edge-txt" fill="#CF8E6D">w1[{H}]</text>
        <text x="360" y="64" text-anchor="middle" class="edge-txt" fill="#CF8E6D">w2[{H}]</text>

        <circle cx="90" cy="128" r="28" fill="#1E1F22" stroke="#56A8F5" stroke-width="2.6" />
        <text x="90" y="124" text-anchor="middle" class="node-k" fill="#56A8F5">xs</text>
        <text x="90" y="140" text-anchor="middle" class="node-v-sm">{N} pts</text>

        {#each mlpPreviewIndices as idx, pos}
          {@const cy = 62 + pos * 46}
          {#if idx === -1}
            <text x="270" y={cy + 5} text-anchor="middle" class="dots-txt" fill="#7A7E85">⋮ ({H - 3} more)</text>
          {:else}
            <circle cx="270" cy={cy} r="20" fill="#1E1F22" stroke="#2AACB8" stroke-width="2" />
            <text x="270" y={cy + 4} text-anchor="middle" class="node-v-sm" fill="#6AAB73">h{idx + 1}</text>
          {/if}
        {/each}

        <circle cx="450" cy="128" r="28" fill="#1E1F22" stroke="#6AAB73" stroke-width="2.6" />
        <text x="450" y="124" text-anchor="middle" class="node-k" fill="#6AAB73">preds</text>
        <text x="450" y="140" text-anchor="middle" class="node-v-sm">sin(x)</text>
      </svg>

    {:else}
      <!-- SINGLE / LOSS / RANDOM / BACKPROP / RELU / BIAS CIRCLES -->
      {@const showBackprop = parsed.mode === 'backprop' && (parsed.has.dw || parsed.has.loss)}
      {@const hasLossNode = parsed.has.loss && (liveLoss !== null || lessonNum === 2 || lessonNum === 3 || lessonNum === 4)}
      {@const xPos = hasLossNode ? 90 : 115}
      {@const midPos = 270}
      {@const outPos = hasLossNode ? 255 : 425}
      {@const lossPos = 445}
      <svg viewBox="0 0 540 240" class="net-svg" role="img" aria-label="Neuron computation graph">
        <defs>
          <marker id="arr-fwd" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#7A7E85" />
          </marker>
          <marker id="arr-bwd" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#F75464" />
          </marker>
        </defs>

        {#if hasLossNode}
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
            <line x1={lossPos - 36} y1="136" x2={outPos + 36} y2="136" stroke="#F75464" stroke-width="2.4" marker-end="url(#arr-bwd)" />
            <text x={(outPos + lossPos) / 2} y="156" text-anchor="middle" class="edge-txt" fill="#F75464">
              dL/dy = {fmt(activeBackprop.dloss_dy, 1)}
            </text>

            <line x1={outPos - 36} y1="136" x2={xPos + 36} y2="136" stroke="#F75464" stroke-width="2.4" marker-end="url(#arr-bwd)" />
            <text x={(xPos + outPos) / 2} y="156" text-anchor="middle" class="edge-txt" fill="#F75464">
              dw = {fmt(activeBackprop.dw, 1)}
            </text>
          {/if}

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
          <!-- Pure 1-neuron spawn flow (Lesson 1 has NO bias badge: x -> neuron(w) -> y_pred) -->
          {#if parsed.has.w || parsed.has.b || parsed.has.output}
            <line x1={xPos + 34} y1="120" x2={midPos - 36} y2="120" stroke="#7A7E85" stroke-width="2.2" marker-end="url(#arr-fwd)" />
          {/if}

          {#if parsed.has.output}
            <line x1={midPos + 34} y1="120" x2={outPos - 36} y2="120" stroke="#7A7E85" stroke-width="2.2" marker-end="url(#arr-fwd)" />
          {/if}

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

          {#if parsed.has.w || parsed.has.b || parsed.has.relu}
            <g
              role="button"
              tabindex="0"
              class="node-g"
              opacity={parsed.has.relu && !parsed.computed.reluActive ? 0.55 : 1}
              onmouseenter={() => (hoverInfo = `z = ${fmt(liveX, 1)} * ${fmt(liveW ?? 1, 1)}${liveB !== null ? (liveB >= 0 ? ' + ' + fmt(liveB, 1) : ' - ' + fmt(Math.abs(liveB), 1)) : ''} = ${fmt(parsed.computed.z)}`)}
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
                <text x={midPos} y="115" text-anchor="middle" class="node-k" fill="#CF8E6D">× {fmt(liveW, 1)}</text>
                <text x={midPos} y="135" text-anchor="middle" class="node-k" fill="#2AACB8">
                  {liveB !== null && liveB >= 0 ? '+' : '-'} {fmt(liveB !== null ? Math.abs(liveB) : 0, 1)}
                </text>
              {:else}
                <text x={midPos} y="116" text-anchor="middle" class="node-k" fill="#CF8E6D">w:</text>
                <text x={midPos} y="135" text-anchor="middle" class="node-v">{fmt(liveW, 1)}</text>
              {/if}

              {#if parsed.has.relu}
                <rect x={midPos - 26} y="66" width="52" height="20" rx="5" fill="#2B2D30" stroke={parsed.computed.reluActive ? '#6AAB73' : '#F75464'} stroke-width="1.2" />
                <text x={midPos} y="80" text-anchor="middle" class="badge-txt" fill={parsed.computed.reluActive ? '#6AAB73' : '#F75464'}>
                  {parsed.computed.reluActive ? 'ReLU ✓' : 'ReLU = 0'}
                </text>
              {/if}
            </g>
          {/if}

          {#if parsed.has.output}
            <g
              role="button"
              tabindex="0"
              class="node-g"
              onmouseenter={() => (hoverInfo = parsed.computed.formulaText)}
              onmouseleave={() => (hoverInfo = null)}
            >
              <circle cx={outPos} cy="120" r="32" fill="#1E1F22" stroke="#6AAB73" stroke-width="2.8" />
              <text x={outPos} y="116" text-anchor="middle" class="node-k" fill="#6AAB73">y_pred:</text>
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
    min-height: 225px;
    flex: 1 1 240px;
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
    max-width: 560px;
    height: auto;
    display: block;
  }

  .empty-prompt {
    text-align: center;
    max-width: 340px;
    padding: 16px;
  }

  .empty-circle {
    width: 50px;
    height: 50px;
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
    font-size: 12.2px;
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
    font-size: 12px;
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
    font-size: 11.5px;
    font-weight: 600;
    fill: var(--pc-text);
  }

  .edge-txt {
    font-family: var(--font-mono);
    font-size: 11.5px;
    font-weight: 600;
  }

  .badge-txt {
    font-family: var(--font-mono);
    font-size: 11.5px;
    font-weight: 700;
  }

  .layer-hdr {
    font-family: var(--font-mono);
    font-size: 11.5px;
    font-weight: 700;
  }

  .dots-txt {
    font-family: var(--font-mono);
    font-size: 12px;
    font-weight: 600;
  }
</style>
