<script lang="ts">
  const x = 2.0;
  const yTrue = 6.0;

  let mode = $state<'random' | 'backprop'>('random');
  let w = $state(0.5);
  let lr = $state(0.05);
  let steps = $state(0);
  let accepted = $state(0);
  let rejected = $state(0);
  let lastTryW = $state<number | null>(null);
  let lastOutcome = $state<'kept' | 'rejected' | 'step' | null>(null);
  let trail = $state<number[]>([0.5]);
  let autoRunning = $state(false);
  let dims = $state(1);

  const lossAt = (weight: number) => (weight * x - yTrue) ** 2;
  const slopeAt = (weight: number) => 2 * (weight * x - yTrue) * x;

  const currentLoss = $derived(lossAt(w));
  const currentDw = $derived(slopeAt(w));
  const hitChancePct = $derived(Math.pow(0.5, dims) * 100);

  let timer: ReturnType<typeof setInterval> | null = null;

  function stopAuto() {
    autoRunning = false;
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
  }

  function reset() {
    stopAuto();
    w = 0.5;
    steps = 0;
    accepted = 0;
    rejected = 0;
    lastTryW = null;
    lastOutcome = null;
    trail = [0.5];
  }

  function switchMode(next: 'random' | 'backprop') {
    mode = next;
    reset();
  }

  function stepOnce() {
    steps += 1;
    if (mode === 'random') {
      const nudge = (Math.random() - 0.5) * 0.9;
      const candidate = Math.max(-0.5, Math.min(6.5, w + nudge));
      lastTryW = candidate;
      if (lossAt(candidate) < lossAt(w)) {
        w = candidate;
        accepted += 1;
        lastOutcome = 'kept';
        trail = [...trail.slice(-16), w];
      } else {
        rejected += 1;
        lastOutcome = 'rejected';
      }
    } else {
      const dw = slopeAt(w);
      const nextW = w - lr * dw;
      lastTryW = null;
      w = Math.max(-1.5, Math.min(7.5, nextW));
      accepted += 1;
      lastOutcome = 'step';
      trail = [...trail.slice(-16), w];
    }

    if (lossAt(w) < 0.002 && autoRunning) {
      stopAuto();
    }
  }

  function toggleAuto() {
    if (autoRunning) {
      stopAuto();
      return;
    }
    autoRunning = true;
    timer = setInterval(() => {
      if (steps >= 80 || lossAt(w) < 0.002) {
        stopAuto();
        return;
      }
      stepOnce();
    }, 240);
  }

  $effect(() => {
    return () => stopAuto();
  });

  // Plot geometry: w in [-0.5, 6.5], loss in [0, 50]
  const W = 540;
  const H = 252;
  const pad = { top: 20, right: 24, bottom: 46, left: 44 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;

  const sx = (val: number) => pad.left + ((val - -0.5) / 7.0) * plotW;
  const sy = (val: number) => pad.top + ((50 - Math.min(52, val)) / 50) * plotH;

  const curvePath = (() => {
    const pts: string[] = [];
    for (let i = 0; i <= 100; i++) {
      const wi = -0.5 + (i / 100) * 7.0;
      const li = lossAt(wi);
      pts.push(`${i === 0 ? 'M' : 'L'} ${sx(wi).toFixed(1)} ${sy(li).toFixed(1)}`);
    }
    return pts.join(' ');
  })();

  // Tangent line segment centered on current (w, loss(w))
  const tangentCoords = $derived.by(() => {
    const span = 0.85;
    const w1 = w - span;
    const w2 = w + span;
    const y1 = currentLoss + currentDw * (w1 - w);
    const y2 = currentLoss + currentDw * (w2 - w);
    return { x1: sx(w1), y1: sy(y1), x2: sx(w2), y2: sy(y2) };
  });

  const nextBackpropW = $derived(Math.max(-0.5, Math.min(6.5, w - lr * currentDw)));
</script>

<figure class="viz-card" id="viz-random-vs-backprop">
  <div class="viz-head">
    <div>
      <div class="viz-title">Interactive · Blind Random Nudging vs. Derivative (Backprop)</div>
      <div class="viz-sub">Same loss bowl: <code class="v-loss">loss(w) = (2w − 6)²</code>. Compare blind guessing against following the slope.</div>
    </div>

    <div class="seg-tabs" role="tablist">
      <button
        type="button"
        id="mode-random-btn"
        role="tab"
        aria-selected={mode === 'random'}
        class:active={mode === 'random'}
        onclick={() => switchMode('random')}
      >
        Random Nudge
      </button>
      <button
        type="button"
        id="mode-backprop-btn"
        role="tab"
        aria-selected={mode === 'backprop'}
        class:active={mode === 'backprop'}
        onclick={() => switchMode('backprop')}
      >
        Backprop (Slope)
      </button>
    </div>
  </div>

  <svg viewBox={`0 0 ${W} ${H}`} class="bowl-svg" role="img" aria-label="Loss parabola showing random nudge versus gradient descent">
    <clipPath id="clip-bowl">
      <rect x={pad.left} y={pad.top} width={plotW} height={plotH} />
    </clipPath>

    <!-- Axes -->
    <line x1={pad.left} y1={H - pad.bottom} x2={W - pad.right} y2={H - pad.bottom} stroke="var(--border-strong)" />
    <line x1={pad.left} y1={pad.top} x2={pad.left} y2={H - pad.bottom} stroke="var(--border-strong)" />

    {#each [0, 1, 2, 3, 4, 5, 6] as tw}
      <text x={sx(tw)} y={H - pad.bottom + 15} text-anchor="middle" class="axis-lbl">{tw}</text>
    {/each}
    {#each [0, 10, 25, 40] as tl}
      <text x={pad.left - 8} y={sy(tl) + 4} text-anchor="end" class="axis-lbl">{tl}</text>
    {/each}

    <!-- Minimum guide at w = 3 -->
    <line x1={sx(3)} y1={pad.top} x2={sx(3)} y2={H - pad.bottom} stroke="var(--var-y)" stroke-dasharray="4 4" opacity="0.55" />
    <text x={sx(3)} y={pad.top + 11} text-anchor="middle" class="axis-lbl" fill="var(--var-y)">goal w = 3</text>

    <g clip-path="url(#clip-bowl)">
      <!-- Parabola -->
      <path d={curvePath} fill="none" stroke="var(--text)" stroke-width="2.4" opacity="0.82" />

      <!-- Trail dots -->
      {#each trail.slice(0, -1) as tw, i}
        <circle cx={sx(tw)} cy={sy(lossAt(tw))} r="3.2" fill="var(--var-w)" opacity={0.2 + (i / Math.max(1, trail.length)) * 0.5} />
      {/each}

      <!-- Backprop tangent line + next step preview -->
      {#if mode === 'backprop'}
        <line
          x1={tangentCoords.x1} y1={tangentCoords.y1}
          x2={tangentCoords.x2} y2={tangentCoords.y2}
          stroke="var(--var-loss)" stroke-width="2.2"
        />
        <line
          x1={sx(w)} y1={sy(currentLoss)}
          x2={sx(nextBackpropW)} y2={sy(lossAt(nextBackpropW))}
          stroke="var(--var-y)" stroke-width="2" stroke-dasharray="4 3"
        />
      {/if}

      <!-- Random candidate attempt -->
      {#if mode === 'random' && lastTryW !== null}
        <line
          x1={sx(w)} y1={sy(currentLoss)}
          x2={sx(lastTryW)} y2={sy(lossAt(lastTryW))}
          stroke={lastOutcome === 'kept' ? 'var(--var-y)' : 'var(--var-loss)'}
          stroke-width="2" stroke-dasharray="4 3"
        />
        <circle
          cx={sx(lastTryW)} cy={sy(lossAt(lastTryW))} r="5.5"
          fill="none"
          stroke={lastOutcome === 'kept' ? 'var(--var-y)' : 'var(--var-loss)'}
          stroke-width="2.2"
        />
      {/if}

      <!-- Current weight ball -->
      <circle cx={sx(w)} cy={sy(currentLoss)} r="7" fill="var(--var-w)" stroke="var(--surface)" stroke-width="2" />
    </g>

    <text x={pad.left + plotW / 2} y={H - 6} text-anchor="middle" class="axis-lbl">weight w →</text>
    <text x={pad.left + 6} y={pad.top + 11} class="axis-lbl">loss ↑</text>
  </svg>

  <div class="action-bar">
    <div class="action-buttons">
      <button type="button" id="viz-step-btn" class="btn-primary" onclick={stepOnce}>
        {mode === 'random' ? 'Try Random Nudge' : 'Step Downhill (-lr · dw)'}
      </button>
      <button type="button" id="viz-auto-btn" class="btn-secondary" onclick={toggleAuto}>
        {autoRunning ? 'Pause' : 'Auto-Run'}
      </button>
      <button type="button" id="viz-reset-btn" class="btn-secondary" onclick={reset}>
        Reset
      </button>
    </div>

    <div class="stats-strip">
      <span><code class="v-w">w</code> = {w.toFixed(3)}</span>
      <span><code class="v-loss">loss</code> = {currentLoss.toFixed(3)}</span>
      {#if mode === 'backprop'}
        <span>slope <code class="v-loss">dw</code> = {currentDw >= 0 ? '+' : ''}{currentDw.toFixed(2)}</span>
      {:else}
        <span class="kept">kept: {accepted}</span>
        <span class="rejected">wasted: {rejected}</span>
      {/if}
    </div>
  </div>

  {#if mode === 'backprop'}
    <div class="lr-control">
      <label class="slider-row">
        <span>Learning rate <code>lr</code> (try 0.30+ to watch it overshoot!)</span>
        <input id="slider-bowl-lr" type="range" min="0.01" max="0.35" step="0.01" bind:value={lr} />
        <span class="slider-val">{lr.toFixed(2)}</span>
      </label>
    </div>
  {:else}
    <div class="dim-check">
      <label class="slider-row">
        <span><strong>Why random guessing breaks:</strong> weights in network = <code>{dims}</code></span>
        <input id="slider-dims" type="range" min="1" max="20" step="1" bind:value={dims} />
        <span class="slider-val">
          {hitChancePct >= 1 ? `${hitChancePct.toFixed(1)}%` : `${hitChancePct.toFixed(4)}%`} chance all go right way
        </span>
      </label>
    </div>
  {/if}
</figure>

<style>
  .bowl-svg {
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

  .action-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    padding-top: 0.65rem;
    border-top: 1px solid var(--border);
  }

  .action-buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 0.45rem;
  }

  .stats-strip {
    display: flex;
    flex-wrap: wrap;
    gap: 0.9rem;
    font-family: var(--font-mono);
    font-size: 0.8rem;
    color: var(--text);
  }

  .kept {
    color: var(--var-y);
    font-weight: 600;
  }

  .rejected {
    color: var(--var-loss);
    font-weight: 600;
  }

  .lr-control,
  .dim-check {
    margin-top: 0.75rem;
    padding: 0.7rem 0.9rem;
    border-radius: 8px;
    background: var(--surface-subtle);
    border: 1px solid var(--border);
  }
</style>
