<script lang="ts">
  import type { BackpropStepState, RandomStepState } from '../lib/codeParser';

  interface Props {
    mode: 'backprop' | 'random_nudge';
    x: number;
    yTrue: number;
    lr: number;
    uphillSign: boolean;
    backpropTrace: BackpropStepState[];
    randomTrace: RandomStepState[];
    stepIndex: number;
    onStepChange: (next: number) => void;
  }

  let {
    mode,
    x,
    yTrue,
    lr,
    uphillSign,
    backpropTrace,
    randomTrace,
    stepIndex,
    onStepChange,
  }: Props = $props();

  let playing = $state(false);
  let timer: ReturnType<typeof setInterval> | null = null;

  const maxIdx = $derived(
    mode === 'backprop' ? Math.max(0, backpropTrace.length - 1) : Math.max(0, randomTrace.length - 1)
  );
  const safeIdx = $derived(Math.min(stepIndex, maxIdx));
  const curBp = $derived(backpropTrace[safeIdx] ?? null);
  const curRnd = $derived(randomTrace[safeIdx] ?? null);

  function stopPlay() {
    playing = false;
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
  }

  function togglePlay() {
    if (playing) {
      stopPlay();
      return;
    }
    playing = true;
    timer = setInterval(() => {
      if (safeIdx >= maxIdx) {
        stopPlay();
        return;
      }
      onStepChange(safeIdx + 1);
    }, 320);
  }

  $effect(() => {
    return () => stopPlay();
  });

  // Parabola plot geometry centered around target w* = yTrue / x
  const targetW = $derived(Math.abs(x) > 0.05 ? yTrue / x : 3.0);
  const minW = $derived(Math.min(targetW - 3.2, -0.5));
  const maxW = $derived(Math.max(targetW + 3.2, 6.0));
  const lossFn = (wVal: number) => (wVal * x - yTrue) ** 2;
  const maxLoss = $derived(Math.max(20, lossFn(minW), lossFn(maxW)) * 0.85);

  const W = 280;
  const H = 152;
  const pad = { top: 14, right: 14, bottom: 26, left: 32 };
  const pW = W - pad.left - pad.right;
  const pH = H - pad.top - pad.bottom;

  const sx = (v: number) => pad.left + ((v - minW) / Math.max(0.1, maxW - minW)) * pW;
  const sy = (v: number) => pad.top + ((maxLoss - Math.min(maxLoss * 1.08, v)) / maxLoss) * pH;

  const curvePath = $derived.by(() => {
    const pts: string[] = [];
    for (let i = 0; i <= 70; i++) {
      const wi = minW + (i / 70) * (maxW - minW);
      pts.push(`${i === 0 ? 'M' : 'L'} ${sx(wi).toFixed(1)} ${sy(lossFn(wi)).toFixed(1)}`);
    }
    return pts.join(' ');
  });
</script>

<div class="bp-grid">
  <!-- Left Card: Math Focus (or Random Search stats) -->
  <div class="bp-card">
    <div class="bp-card-head">
      <span>{mode === 'backprop' ? 'Math Focus · Chain Rule' : 'Random Nudging'}</span>
      <span class="bp-step-pill">
        Step {safeIdx + 1}/{maxIdx + 1}
      </span>
    </div>

    {#if mode === 'backprop' && curBp}
      <div class="math-lines">
        <div class="m-line">
          <span class="tok-loss">dL/dw</span> =
          <span class="tok-loss">dL/dy</span> * <span class="tok-input">dy/dw</span>
          = <span class="tok-loss">{curBp.dloss_dy.toFixed(1)}</span> *
          <span class="tok-input">{x.toFixed(1)}</span> =
          <strong class="tok-loss">{curBp.dw.toFixed(1)}</strong>
        </div>

        <div class="m-line">
          <span class="tok-weight">w_new</span> =
          <span class="tok-weight">{curBp.w.toFixed(2)}</span>
          {uphillSign ? ' + ' : ' - '}
          <span class="tok-lr">{lr.toFixed(2)}</span>({curBp.dw.toFixed(1)}) =
          <strong class="tok-output">{curBp.w_next.toFixed(2)}</strong>
        </div>

        {#if uphillSign}
          <div class="warn-line">Using + lr * dw walks UPHILL (loss blows up)!</div>
        {/if}
      </div>
    {:else if curRnd}
      {@const keptTotal = randomTrace.slice(0, safeIdx + 1).filter((s) => s.kept).length}
      <div class="math-lines">
        <div class="m-line">
          Try <span class="tok-weight">w_try</span> = {curRnd.w_try.toFixed(3)} →
          <span class="tok-loss">loss = {curRnd.loss_try.toFixed(2)}</span>
        </div>
        <div class="m-line">
          Result: <strong class={curRnd.kept ? 'tok-output' : 'tok-loss'}>
            {curRnd.kept ? 'KEPT (lower loss)' : 'REJECTED (wasted)'}
          </strong>
          · kept {keptTotal}/{safeIdx + 1}
        </div>
      </div>
    {/if}

    <div class="scrubber-row">
      <button
        type="button"
        id="bp-prev-btn"
        class="pc-btn"
        disabled={safeIdx <= 0}
        onclick={() => { stopPlay(); onStepChange(Math.max(0, safeIdx - 1)); }}
      >
        &lt; Step
      </button>
      <button
        type="button"
        id="bp-play-btn"
        class="pc-btn"
        onclick={togglePlay}
      >
        {playing ? 'Pause' : 'Play'}
      </button>
      <button
        type="button"
        id="bp-next-btn"
        class="pc-btn"
        disabled={safeIdx >= maxIdx}
        onclick={() => { stopPlay(); onStepChange(Math.min(maxIdx, safeIdx + 1)); }}
      >
        Step &gt;
      </button>
    </div>
  </div>

  <!-- Right Card: Gradient Descent Parabola -->
  <div class="bp-card">
    <div class="bp-card-head">
      <span>{mode === 'backprop' ? 'Gradient Descent' : 'Loss Bowl (Random)'}</span>
      <span class="tok-muted">target w* = {targetW.toFixed(1)}</span>
    </div>

    <svg viewBox={`0 0 ${W} ${H}`} class="gd-svg" role="img" aria-label="Loss vs weight parabola">
      <clipPath id="clip-gd"><rect x={pad.left} y={pad.top} width={pW} height={pH} /></clipPath>

      <line x1={pad.left} y1={H - pad.bottom} x2={W - pad.right} y2={H - pad.bottom} stroke="#393B40" />
      <line x1={pad.left} y1={pad.top} x2={pad.left} y2={H - pad.bottom} stroke="#393B40" />

      <text x={pad.left + pW / 2} y={H - 6} text-anchor="middle" class="ax-txt">w</text>
      <text x="12" y={pad.top + pH / 2} text-anchor="middle" class="ax-txt">L</text>

      <g clip-path="url(#clip-gd)">
        <path d={curvePath} fill="none" stroke="#9AA7B0" stroke-width="2" />

        <!-- Target minimum marker -->
        <circle cx={sx(targetW)} cy={sy(0)} r="4" fill="#6AAB73" />

        {#if mode === 'backprop' && curBp}
          {@const span = 0.75}
          {@const y1 = curBp.loss + curBp.dw * -span}
          {@const y2 = curBp.loss + curBp.dw * span}
          <!-- Trail dots -->
          {#each backpropTrace.slice(0, safeIdx) as pt}
            <circle cx={sx(pt.w)} cy={sy(pt.loss)} r="2.6" fill="#CF8E6D" opacity="0.45" />
          {/each}

          <!-- Coral-red tangent slope line -->
          <line x1={sx(curBp.w - span)} y1={sy(y1)} x2={sx(curBp.w + span)} y2={sy(y2)} stroke="#F75464" stroke-width="2" />

          <!-- Green downhill step arrow -->
          <line x1={sx(curBp.w)} y1={sy(curBp.loss)} x2={sx(curBp.w_next)} y2={sy(lossFn(curBp.w_next))} stroke="#6AAB73" stroke-width="1.8" stroke-dasharray="3 2" />

          <!-- Current weight dot -->
          <circle cx={sx(curBp.w)} cy={sy(curBp.loss)} r="5.5" fill="#CF8E6D" stroke="#1E1F22" stroke-width="1.5" />
        {:else if curRnd}
          <line
            x1={sx(curRnd.w)}
            y1={sy(curRnd.loss)}
            x2={sx(curRnd.w_try)}
            y2={sy(curRnd.loss_try)}
            stroke={curRnd.kept ? '#6AAB73' : '#F75464'}
            stroke-width="1.8"
            stroke-dasharray="3 2"
          />
          <circle
            cx={sx(curRnd.w_try)}
            cy={sy(curRnd.loss_try)}
            r="4.5"
            fill="none"
            stroke={curRnd.kept ? '#6AAB73' : '#F75464'}
            stroke-width="1.8"
          />
          <circle cx={sx(curRnd.w)} cy={sy(curRnd.loss)} r="5.5" fill="#CF8E6D" stroke="#1E1F22" stroke-width="1.5" />
        {/if}
      </g>
    </svg>
  </div>
</div>

<style>
  .bp-grid {
    display: grid;
    grid-template-columns: 1fr;
    gap: 10px;
    padding: 10px 14px;
    background: var(--pc-editor);
    border-bottom: 1px solid var(--pc-border);
  }

  @media (min-width: 680px) {
    .bp-grid {
      grid-template-columns: 1.32fr 0.88fr;
    }
  }

  .bp-card {
    background: var(--pc-canvas);
    border: 1px solid var(--pc-border);
    border-radius: 6px;
    padding: 10px 12px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 8px;
    min-width: 0;
  }

  .bp-card-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    font-size: 12px;
    font-weight: 600;
    color: var(--pc-text);
  }

  .bp-step-pill {
    font-family: var(--font-mono);
    font-size: 12px;
    color: var(--pc-muted);
  }

  .tok-muted {
    font-family: var(--font-mono);
    font-size: 12px;
    color: var(--pc-muted);
    font-weight: 500;
  }

  .math-lines {
    font-family: var(--font-mono);
    font-size: 12px;
    line-height: 1.65;
    display: flex;
    flex-direction: column;
    gap: 4px;
    overflow-x: auto;
  }

  .m-line {
    white-space: nowrap;
  }

  .warn-line {
    color: var(--role-loss);
    font-size: 12px;
    font-weight: 600;
  }

  .scrubber-row {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
  }

  .pc-btn {
    border: 1px solid var(--pc-border);
    background: var(--pc-chrome);
    color: var(--pc-text);
    font-family: var(--font-mono);
    font-size: 12px;
    font-weight: 600;
    padding: 4px 10px;
    border-radius: 5px;
    cursor: pointer;
  }

  .pc-btn:hover:not(:disabled) {
    background: var(--pc-hover);
  }

  .pc-btn:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  .gd-svg {
    width: 100%;
    height: auto;
    display: block;
  }

  .ax-txt {
    font-family: var(--font-mono);
    font-size: 12px;
    fill: var(--pc-muted);
  }
</style>
