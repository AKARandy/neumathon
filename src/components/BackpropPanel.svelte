<script lang="ts">
  import type {
    Backprop2StepState,
    BackpropStepState,
    ParsedNetwork,
    RandomStepState,
  } from '../lib/codeParser';

  interface Props {
    parsed: ParsedNetwork;
    activeStepIdx: number;
    activeRandomIdx: number;
    onStepChange: (idx: number) => void;
    onRandomChange: (idx: number) => void;
  }

  let { parsed, activeStepIdx, activeRandomIdx, onStepChange, onRandomChange }: Props = $props();

  let playing = $state(false);
  let playTimer: ReturnType<typeof setInterval> | null = null;

  const stopPlay = () => {
    playing = false;
    if (playTimer) {
      clearInterval(playTimer);
      playTimer = null;
    }
  };

  const togglePlay = (maxLen: number, isRandom = false) => {
    if (playing) {
      stopPlay();
      return;
    }
    playing = true;
    playTimer = setInterval(() => {
      const cur = isRandom ? activeRandomIdx : activeStepIdx;
      if (cur >= maxLen - 1) {
        stopPlay();
        return;
      }
      if (isRandom) onRandomChange(cur + 1);
      else onStepChange(cur + 1);
    }, isRandom ? 120 : 380);
  };

  $effect(() => {
    // Cleanup timer when switching lessons/modes
    const _m = parsed.mode;
    return () => stopPlay();
  });

  const fmt = (v: number, d = 3) => (Number.isFinite(v) ? v.toFixed(d) : '?');

  // Coordinate mapper for 1-neuron Loss Bowl (Lessons 3 & 4)
  const wMin = -0.5;
  const wMax = 6.5;
  const maxLossY = 36;
  const mapX = (wVal: number) => 28 + ((Math.max(wMin, Math.min(wMax, wVal)) - wMin) / (wMax - wMin)) * 224;
  const mapY = (lVal: number) => 126 - (Math.min(maxLossY, Math.max(0, lVal)) / maxLossY) * 102;
</script>

{#if parsed.mode === 'random_nudge' && parsed.randomTrace.length > 0}
  {@const trace = parsed.randomTrace}
  {@const safeIdx = Math.min(activeRandomIdx, trace.length - 1)}
  {@const cur: RandomStepState = trace[safeIdx]}
  {@const keptSoFar = trace.slice(0, safeIdx + 1).filter((r) => r.kept).length}
  {@const wastedSoFar = safeIdx + 1 - keptSoFar}
  {@const totalKept = trace.filter((r) => r.kept).length}
  {@const totalWasted = trace.length - totalKept}
  {@const rx = parsed.scalars.x ?? 2.0}
  {@const rt = parsed.scalars.y_true ?? 6.0}
  {@const curvePts = Array.from({ length: 40 }, (_, i) => {
    const wv = wMin + (i / 39) * (wMax - wMin);
    const lv = (wv * rx - rt) ** 2;
    return `${mapX(wv).toFixed(1)},${mapY(lv).toFixed(1)}`;
  }).join(' ')}

  <div class="bp-shell">
    <div class="bp-hdr">
      <span class="bp-title">Random Nudging · Efficiency Reality Check</span>
      <span class="waste-badge">Total in 100 tries: {totalKept} kept · {totalWasted} wasted ({totalWasted}%!)</span>
    </div>

    <div class="bp-grid">
      <div class="bp-card">
        <div class="scrub-row">
          <button type="button" class="pc-mini-btn" onclick={() => { stopPlay(); onRandomChange(Math.max(0, safeIdx - 1)); }}>◀ Try</button>
          <span class="step-pill">Try {cur.step} / {trace.length}</span>
          <button type="button" class="pc-mini-btn" onclick={() => { stopPlay(); onRandomChange(Math.min(trace.length - 1, safeIdx + 1)); }}>Try ▶</button>
          <button type="button" class="pc-mini-btn" onclick={() => togglePlay(trace.length, true)}>{playing ? '⏸' : '▶ Auto'}</button>
          <button type="button" class="pc-mini-btn" onclick={() => { stopPlay(); onRandomChange(0); }}>Reset</button>
        </div>

        <div class="stat-duo">
          <div class="stat-box good">
            <span class="stat-k">Kept (helpful)</span>
            <span class="stat-v">{keptSoFar}</span>
          </div>
          <div class="stat-box bad">
            <span class="stat-k">Wasted (blind guesses)</span>
            <span class="stat-v">{wastedSoFar}</span>
          </div>
        </div>

        <div class="try-log" class:kept={cur.kept}>
          <div>Try <code>w_try = {fmt(cur.w_try, 3)}</code> -> <code>loss_try = {fmt(cur.loss_try, 4)}</code></div>
          <div class="try-verdict">
            {cur.kept
              ? `✓ Smaller than ${fmt(cur.loss, 4)} — kept!`
              : `✕ Worse than ${fmt(cur.loss, 4)} — thrown in the trash!`}
          </div>
        </div>

        <p class="ineff-note">
          Why this fails in real networks: random guessing has zero clue which sign lowers error. With 1 weight you burn ~85–90% of tries; with 1,000 weights it basically never lands.
        </p>
      </div>

      <div class="bp-card chart-card">
        <div class="chart-caption">Loss Bowl: blind tries vs target</div>
        <svg viewBox="0 0 280 144" class="bowl-svg" role="img" aria-label="Random nudge guesses on loss curve">
          <line x1="24" y1="126" x2="260" y2="126" stroke="#393B40" stroke-width="1" />
          <polyline points={curvePts} fill="none" stroke="#56A8F5" stroke-width="1.8" opacity="0.55" />
          <circle cx={mapX(cur.w)} cy={mapY(cur.loss)} r="5.5" fill="#6AAB73" />
          <circle
            cx={mapX(cur.w_try)}
            cy={mapY(cur.loss_try)}
            r="4.5"
            fill={cur.kept ? '#6AAB73' : '#F75464'}
            stroke="#1E1F22"
            stroke-width="1.5"
          />
          <text x={mapX(cur.w)} y="138" text-anchor="middle" class="axis-txt" fill="#6AAB73">w={cur.w.toFixed(2)}</text>
        </svg>
      </div>
    </div>
  </div>

{:else if parsed.mode === 'backprop' && parsed.backpropTrace.length > 0}
  {@const trace = parsed.backpropTrace}
  {@const safeIdx = Math.min(activeStepIdx, trace.length - 1)}
  {@const cur: BackpropStepState = trace[safeIdx]}
  {@const bx = parsed.scalars.x ?? 2.0}
  {@const bt = parsed.scalars.y_true ?? 6.0}
  {@const curvePts = Array.from({ length: 42 }, (_, i) => {
    const wv = wMin + (i / 41) * (wMax - wMin);
    const lv = (wv * bx - bt) ** 2;
    return `${mapX(wv).toFixed(1)},${mapY(lv).toFixed(1)}`;
  }).join(' ')}
  {@const cx = mapX(cur.w)}
  {@const cy = mapY(cur.loss)}
  {@const nx = mapX(cur.w_next)}
  {@const ny = mapY((cur.w_next * bx - bt) ** 2)}

  <div class="bp-shell">
    <div class="bp-hdr">
      <span class="bp-title">Math Focus · Chain Rule + Gradient Descent (1 Neuron)</span>
      {#if parsed.uphillSign}
        <span class="warn-badge">⚠ + lr * dw walks UPHILL! Use w - lr * dw</span>
      {:else}
        <span class="lr-badge">lr = {parsed.scalars.lr} · Zero wasted guesses</span>
      {/if}
    </div>

    <div class="bp-grid">
      <div class="bp-card">
        <div class="scrub-row">
          <button type="button" class="pc-mini-btn" onclick={() => { stopPlay(); onStepChange(Math.max(0, safeIdx - 1)); }}>◀ Step</button>
          <span class="step-pill">Step {cur.step} / {trace.length}</span>
          <button type="button" class="pc-mini-btn" onclick={() => { stopPlay(); onStepChange(Math.min(trace.length - 1, safeIdx + 1)); }}>Step ▶</button>
          <button type="button" class="pc-mini-btn" onclick={() => togglePlay(trace.length, false)}>{playing ? '⏸' : '▶ Play'}</button>
          <button type="button" class="pc-mini-btn" onclick={() => { stopPlay(); onStepChange(0); }}>Reset</button>
        </div>

        <div class="math-lines">
          <div class="m-row"><span>1. Forward:</span> <code>y_pred = {cur.w.toFixed(3)} * {bx.toFixed(1)} = <strong class="tok-output">{cur.y_pred.toFixed(3)}</strong></code></div>
          <div class="m-row"><span>2. Loss:</span> <code>loss = ({cur.y_pred.toFixed(2)} - {bt.toFixed(1)})² = <strong class="tok-loss">{cur.loss.toFixed(4)}</strong></code></div>
          <div class="m-row"><span>3. End slope:</span> <code>dloss_dy = 2*(y_pred - y_true) = <strong class="tok-loss">{cur.dloss_dy.toFixed(2)}</strong></code></div>
          <div class="m-row"><span>4. Chain rule:</span> <code>dw = dloss_dy * x = <strong class="tok-loss">{cur.dw >= 0 ? '+' : ''}{cur.dw.toFixed(2)}</strong></code></div>
          <div class="m-row hl">
            <span>5. GD step:</span>
            <code>w_next = {cur.w.toFixed(3)} {parsed.uphillSign ? '+' : '-'} {parsed.scalars.lr}*({cur.dw.toFixed(2)}) = <strong class="tok-weight">{cur.w_next.toFixed(3)}</strong></code>
          </div>
        </div>
      </div>

      <div class="bp-card chart-card">
        <div class="chart-caption">Loss = (w·x - y_true)² · Tangent slope dw</div>
        <svg viewBox="0 0 280 144" class="bowl-svg" role="img" aria-label="Gradient descent parabola">
          <line x1="24" y1="126" x2="260" y2="126" stroke="#393B40" stroke-width="1" />
          <polyline points={curvePts} fill="none" stroke="#56A8F5" stroke-width="2" />

          <!-- Optimal target weight -->
          <line x1={mapX(bt / (bx || 1))} y1="18" x2={mapX(bt / (bx || 1))} y2="126" stroke="#6AAB73" stroke-dasharray="3 3" stroke-width="1" opacity="0.55" />

          <!-- Step arrow to w_next -->
          <line x1={cx} y1={cy} x2={nx} y2={ny} stroke="#6AAB73" stroke-width="2" stroke-dasharray="3 2" />
          <circle cx={cx} cy={cy} r="5.5" fill="#F75464" stroke="#1E1F22" stroke-width="1.5" />
          <circle cx={nx} cy={ny} r="4" fill="#6AAB73" />
          <text x="140" y="139" text-anchor="middle" class="axis-txt" fill="#868A91">
            w = {cur.w.toFixed(2)} → {cur.w_next.toFixed(2)}
          </text>
        </svg>
      </div>
    </div>
  </div>

{:else if parsed.mode === 'backprop_2layer' && parsed.backprop2Trace.length > 0}
  {@const trace = parsed.backprop2Trace}
  {@const safeIdx = Math.min(activeStepIdx, trace.length - 1)}
  {@const cur: Backprop2StepState = trace[safeIdx]}
  {@const maxLoss = Math.max(0.1, trace[0].loss)}
  {@const sparkPts = trace.map((st, i) => {
    const px = 22 + (i / Math.max(1, trace.length - 1)) * 236;
    const py = 92 - (Math.min(maxLoss, st.loss) / maxLoss) * 70;
    return `${px.toFixed(1)},${py.toFixed(1)}`;
  }).join(' ')}

  <div class="bp-shell">
    <div class="bp-hdr">
      <span class="bp-title">Math Focus · 2-Layer Chain Rule (Output → ReLU → Hidden)</span>
      <span class="lr-badge">Step {cur.step} · loss = {cur.loss.toFixed(4)}</span>
    </div>

    <div class="bp-grid">
      <div class="bp-card">
        <div class="scrub-row">
          <button type="button" class="pc-mini-btn" onclick={() => { stopPlay(); onStepChange(Math.max(0, safeIdx - 1)); }}>◀ Step</button>
          <span class="step-pill">Step {cur.step} / {trace.length}</span>
          <button type="button" class="pc-mini-btn" onclick={() => { stopPlay(); onStepChange(Math.min(trace.length - 1, safeIdx + 1)); }}>Step ▶</button>
          <button type="button" class="pc-mini-btn" onclick={() => togglePlay(trace.length, false)}>{playing ? '⏸' : '▶ Play'}</button>
        </div>

        <div class="math-lines">
          <div class="m-row">
            <span>Out grad:</span>
            <code>dloss_dy = <strong class="tok-loss">{cur.dloss_dy.toFixed(2)}</strong> -> dw2 = [{cur.dw2.map((v) => v.toFixed(2)).join(', ')}]</code>
          </div>
          <div class="m-row">
            <span>Hidden blame:</span>
            <code>da1 = [{cur.da1.map((v) => v.toFixed(2)).join(', ')}]</code>
          </div>
          <div class="m-row">
            <span>ReLU gate:</span>
            <code>dz1 = [{cur.dz1.map((v) => v.toFixed(2)).join(', ')}] {cur.z1.some((z) => z <= 0) ? '(muted ≤0 neuron!)' : '(both active)'}</code>
          </div>
          <div class="m-row hl">
            <span>Layer 1 grad:</span>
            <code>dw1 = [<strong class="tok-loss">{cur.dw1.map((v) => v.toFixed(2)).join(', ')}</strong>] | db1 = [{cur.db1.map((v) => v.toFixed(2)).join(', ')}]</code>
          </div>
        </div>
      </div>

      <div class="bp-card chart-card">
        <div class="chart-caption">Loss across 20 gradient steps</div>
        <svg viewBox="0 0 280 112" class="bowl-svg" role="img" aria-label="2-layer training loss curve">
          <line x1="22" y1="92" x2="258" y2="92" stroke="#393B40" stroke-width="1" />
          <polyline points={sparkPts} fill="none" stroke="#6AAB73" stroke-width="2" />
          <circle
            cx={22 + (safeIdx / Math.max(1, trace.length - 1)) * 236}
            cy={92 - (Math.min(maxLoss, cur.loss) / maxLoss) * 70}
            r="5"
            fill="#F75464"
            stroke="#1E1F22"
            stroke-width="1.5"
          />
          <text x="140" y="106" text-anchor="middle" class="axis-txt" fill="#868A91">
            y_pred={cur.y_pred.toFixed(2)} -> target={(parsed.scalars.y_true ?? 2.0).toFixed(1)}
          </text>
        </svg>
      </div>
    </div>
  </div>
{/if}

<style>
  .bp-shell {
    background: var(--pc-console);
    border-bottom: 1px solid var(--pc-border);
    padding: 10px 14px 12px;
  }

  .bp-hdr {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 10px;
    flex-wrap: wrap;
  }

  .bp-title {
    font-size: 12.5px;
    font-weight: 600;
    color: var(--pc-text);
  }

  .waste-badge,
  .warn-badge {
    font-family: var(--font-mono);
    font-size: 11.5px;
    font-weight: 700;
    color: #f75464;
    background: rgba(247, 84, 100, 0.12);
    border: 1px solid rgba(247, 84, 100, 0.35);
    padding: 2px 8px;
    border-radius: 4px;
  }

  .lr-badge {
    font-family: var(--font-mono);
    font-size: 11.5px;
    color: #6aab73;
    background: rgba(106, 171, 115, 0.12);
    border: 1px solid rgba(106, 171, 115, 0.3);
    padding: 2px 8px;
    border-radius: 4px;
  }

  .bp-grid {
    display: grid;
    grid-template-columns: 1.3fr 1fr;
    gap: 10px;
  }

  @media (max-width: 720px) {
    .bp-grid {
      grid-template-columns: 1fr;
    }
  }

  .bp-card {
    background: var(--pc-editor);
    border: 1px solid var(--pc-border);
    border-radius: 6px;
    padding: 9px 10px;
  }

  .scrub-row {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
    margin-bottom: 8px;
  }

  .pc-mini-btn {
    border: 1px solid var(--pc-border);
    background: var(--pc-chrome);
    color: var(--pc-text);
    border-radius: 4px;
    padding: 3px 8px;
    font-size: 11.5px;
    font-weight: 600;
    cursor: pointer;
  }

  .pc-mini-btn:hover {
    background: var(--pc-hover);
  }

  .step-pill {
    font-family: var(--font-mono);
    font-size: 11.5px;
    color: #56a8f5;
    padding: 2px 6px;
  }

  .stat-duo {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    margin-bottom: 8px;
  }

  .stat-box {
    border-radius: 5px;
    padding: 6px 8px;
    border: 1px solid var(--pc-border);
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .stat-box.good {
    background: rgba(106, 171, 115, 0.08);
    border-color: rgba(106, 171, 115, 0.35);
  }

  .stat-box.bad {
    background: rgba(247, 84, 100, 0.1);
    border-color: rgba(247, 84, 100, 0.38);
  }

  .stat-k {
    font-size: 11.5px;
    color: var(--pc-muted);
  }

  .stat-v {
    font-family: var(--font-mono);
    font-size: 13px;
    font-weight: 700;
    color: #dfe1e5;
  }

  .try-log {
    font-family: var(--font-mono);
    font-size: 11.5px;
    padding: 6px 8px;
    border-radius: 4px;
    background: rgba(247, 84, 100, 0.08);
    border-left: 3px solid #f75464;
    color: var(--pc-text);
    margin-bottom: 7px;
  }

  .try-log.kept {
    background: rgba(106, 171, 115, 0.08);
    border-left-color: #6aab73;
  }

  .try-verdict {
    margin-top: 2px;
    color: var(--pc-muted);
  }

  .ineff-note {
    margin: 0;
    font-size: 12px;
    line-height: 1.4;
    color: #f2a1a8;
  }

  .math-lines {
    display: flex;
    flex-direction: column;
    gap: 5px;
    font-size: 11.8px;
  }

  .m-row {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
    align-items: baseline;
    color: var(--pc-muted);
  }

  .m-row code {
    font-family: var(--font-mono);
    color: var(--pc-text);
    font-size: 11.5px;
  }

  .m-row.hl {
    margin-top: 2px;
    padding: 4px 6px;
    border-radius: 4px;
    background: rgba(229, 192, 123, 0.08);
  }

  .chart-card {
    display: flex;
    flex-direction: column;
    justify-content: center;
  }

  .chart-caption {
    font-family: var(--font-mono);
    font-size: 11px;
    color: var(--pc-muted);
    margin-bottom: 4px;
  }

  .bowl-svg {
    width: 100%;
    height: auto;
    display: block;
  }

  .axis-txt {
    font-family: var(--font-mono);
    font-size: 10.5px;
  }
</style>
