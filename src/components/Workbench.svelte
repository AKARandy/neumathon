<script lang="ts">
  import { onMount } from 'svelte';
  import { STEPS, type StepConfig } from '../data/steps';
  import type { SideQuestId } from '../data/sideQuests';
  import { parseNetworkFromCode } from '../lib/codeParser';
  import { onPyodideStatus, restartPythonWorker, runPython, type PyodideStatusState, type PyRunResult } from '../lib/pyodideClient';
  import RoleCodeEditor from './RoleCodeEditor.svelte';
  import NetworkCanvas from './NetworkCanvas.svelte';
  import MatrixLens from './MatrixLens.svelte';
  import BackpropPanel from './BackpropPanel.svelte';
  import CurvePanel from './CurvePanel.svelte';
  import SideQuestDrawer from './SideQuestDrawer.svelte';

  let currentStepNum = $state(1);
  // Every step starts empty by default so the user watches nodes spawn live
  let codeByStep = $state<Record<number, string>>({
    1: '',
    2: '',
    3: '',
    4: '',
    5: '',
    6: '',
    7: '',
  });
  let runResults = $state<Record<number, PyRunResult | null>>({});
  let running = $state(false);
  let mobileTab = $state<'code' | 'viz'>('code');

  let selectedRow = $state(1);
  let selectedNeuron = $state(1);
  let bpStepIndex = $state(0);

  let sqOpen = $state(false);
  let activeSqId = $state<SideQuestId>('calculus');
  let pyState = $state<PyodideStatusState>({ status: 'idle', message: 'Python 3.14 (loads on Run)' });

  onMount(() => {
    return onPyodideStatus((st) => {
      pyState = st;
    });
  });

  const step = $derived<StepConfig>(STEPS.find((s) => s.num === currentStepNum) ?? STEPS[0]);
  const currentCode = $derived(codeByStep[currentStepNum] ?? '');
  const currentRun = $derived(runResults[currentStepNum] ?? null);
  const parsed = $derived(parseNetworkFromCode(currentCode, currentStepNum, currentRun?.snapshot));

  const completedSteps = $derived.by(() => {
    const done: Record<number, boolean> = {};
    for (const s of STEPS) {
      const c = codeByStep[s.num] ?? '';
      done[s.num] = s.tasks.every((t) => t.check(c));
    }
    return done;
  });

  const activeBackprop = $derived(
    parsed.mode === 'backprop' && parsed.backpropTrace.length > 0
      ? parsed.backpropTrace[Math.min(bpStepIndex, parsed.backpropTrace.length - 1)]
      : null
  );
  const activeRandom = $derived(
    parsed.mode === 'random_nudge' && parsed.randomTrace.length > 0
      ? parsed.randomTrace[Math.min(bpStepIndex, parsed.randomTrace.length - 1)]
      : null
  );

  function setCode(next: string) {
    codeByStep[currentStepNum] = next;
    bpStepIndex = 0;
  }

  function selectStep(num: number) {
    currentStepNum = num;
    bpStepIndex = 0;
    selectedRow = 1;
    selectedNeuron = 1;
  }

  function cheatFill() {
    setCode(step.cheatCode);
  }

  function clearCode() {
    setCode('');
    runResults[currentStepNum] = null;
  }

  async function executeCode() {
    if (running || !currentCode.trim()) return;
    running = true;
    try {
      const res = await runPython(currentCode);
      runResults[currentStepNum] = res;
    } catch (err) {
      runResults[currentStepNum] = {
        ok: false,
        stdout: '',
        stderr: String(err instanceof Error ? err.message : err),
        elapsedMs: 0,
        checkPassed: null,
        checkMessage: '',
        snapshot: null,
      };
    } finally {
      running = false;
    }
  }

  function openSideQuest(id: SideQuestId) {
    activeSqId = id;
    sqOpen = true;
  }
</script>

<div class="ide-root">
  <!-- PyCharm Top Chrome Bar -->
  <header class="ide-header">
    <div class="brand-group">
      <span class="brand-logo" aria-hidden="true">N</span>
      <span class="brand-name">Neumathon</span>
    </div>

    <nav class="step-tabs" aria-label="Tutorial steps">
      {#each STEPS as s}
        <button
          type="button"
          id={`step-tab-${s.num}`}
          class="step-tab"
          class:active={s.num === currentStepNum}
          class:done={completedSteps[s.num]}
          onclick={() => selectStep(s.num)}
          title={s.title}
        >
          <span>{s.num}</span>
          {#if completedSteps[s.num]}
            <span class="step-tick" aria-hidden="true">✓</span>
          {/if}
        </button>
      {/each}
    </nav>

    <div class="header-right">
      <button
        type="button"
        id="open-sidequests-btn"
        class="sq-open-btn"
        onclick={() => openSideQuest(currentStepNum === 3 ? 'matrices' : currentStepNum === 4 ? 'activations' : 'calculus')}
      >
        Side Quests
      </button>
    </div>
  </header>

  <!-- Mobile Switcher (< 960px) -->
  <div class="mobile-bar">
    <button
      type="button"
      class="mob-tab"
      class:active={mobileTab === 'code'}
      onclick={() => (mobileTab = 'code')}
    >
      Code ({step.filename})
    </button>
    <button
      type="button"
      class="mob-tab"
      class:active={mobileTab === 'viz'}
      onclick={() => (mobileTab = 'viz')}
    >
      Visualizer
      {#if parsed.mode !== 'empty'}
        <span class="live-dot"></span>
      {/if}
    </button>
  </div>

  <!-- Split 2-Column PyCharm Workbench -->
  <main class="ide-split">
    <!-- LEFT PANE: Task Bar + Role-Colored Editor + Run Console -->
    <section class="left-pane" class:mob-hidden={mobileTab !== 'code'}>
      <div class="pane-toolbar">
        <span class="step-heading">{step.title}</span>
        <div class="toolbar-actions">
          <button id="clear-btn" type="button" class="pc-ghost-btn" onclick={clearCode} title="Reset to empty">
            Clear
          </button>
          <button id="cheat-btn" type="button" class="pc-cheat-btn" onclick={cheatFill} title="Fill working code">
            Cheat
          </button>
          {#if running}
            <button id="stop-btn" type="button" class="pc-stop-btn" onclick={restartPythonWorker}>
              ■ Stop
            </button>
          {:else}
            <button
              id="run-btn"
              type="button"
              class="pc-run-btn"
              disabled={!currentCode.trim()}
              onclick={executeCode}
            >
              ▶ Run
            </button>
          {/if}
        </div>
      </div>

      <!-- Live variable checklist -->
      <div class="task-strip" aria-label="Step checklist">
        {#each step.tasks as t}
          {@const checked = t.check(currentCode)}
          <span class="task-item" class:checked>
            <span class="task-box">{checked ? '✓' : '○'}</span>
            <span class={t.roleClass}>{t.label}</span>
          </span>
        {/each}
      </div>

      <!-- PyCharm Code Editor -->
      <RoleCodeEditor
        value={currentCode}
        placeholder={step.placeholder}
        onChange={(next) => setCode(next)}
        onRun={executeCode}
      />

      <!-- Docked PyCharm Run Console -->
      <div class="console-pane">
        <div class="console-header">
          <div class="console-tab-row">
            <span class="console-lbl">Run:</span>
            <span class="console-file-tab">{step.filename}</span>
          </div>
          <span class="py-status" data-status={pyState.status}>
            <span class="py-dot"></span>
            {pyState.message}
          </span>
        </div>

        <div id="run-console-output" class="console-body">
          {#if running}
            <div class="console-muted">&gt; Running {step.filename} ({pyState.status === 'loading' ? pyState.message : 'executing'})...</div>
          {:else if currentRun}
            <div class="console-cmd">&gt; python {step.filename}</div>
            {#if currentRun.stdout}
              <pre class="console-out">{currentRun.stdout}</pre>
            {/if}
            {#if currentRun.stderr}
              <pre class="console-err">{currentRun.stderr}</pre>
            {/if}
            <div class="console-exit" class:err={!currentRun.ok}>
              Process finished with exit code {currentRun.ok ? 0 : 1} ({currentRun.elapsedMs} ms)
            </div>
          {:else}
            <div class="console-muted">Type code above or click Cheat, then hit ▶ Run (Ctrl+Enter).</div>
          {/if}
        </div>
      </div>
    </section>

    <!-- RIGHT PANE: Manim Circles Canvas + Contextual Math/Matrix/Curve + Short Note -->
    <section class="right-pane" class:mob-hidden={mobileTab !== 'viz'}>
      <NetworkCanvas
        {parsed}
        stepNum={currentStepNum}
        {selectedRow}
        {selectedNeuron}
        {activeBackprop}
        {activeRandom}
        onSelectNeuron={(col) => (selectedNeuron = col)}
      />

      {#if parsed.mode === 'matrix' && parsed.matrix}
        <MatrixLens
          X={parsed.matrix.X}
          W1={parsed.matrix.W1}
          b1={parsed.matrix.b1}
          z1={parsed.matrix.z1}
          {selectedRow}
          {selectedNeuron}
          onSelect={(r, c) => {
            selectedRow = r;
            selectedNeuron = c;
          }}
        />
      {:else if (parsed.mode === 'backprop' && parsed.backpropTrace.length > 0) || (parsed.mode === 'random_nudge' && parsed.randomTrace.length > 0)}
        <BackpropPanel
          mode={parsed.mode}
          x={parsed.scalars.x ?? 2.0}
          yTrue={parsed.scalars.y_true ?? 6.0}
          lr={parsed.scalars.lr}
          uphillSign={parsed.uphillSign}
          backpropTrace={parsed.backpropTrace}
          randomTrace={parsed.randomTrace}
          stepIndex={bpStepIndex}
          onStepChange={(idx) => (bpStepIndex = idx)}
        />
      {:else if parsed.mode === 'relu_curve' || parsed.mode === 'mlp_sin'}
        <CurvePanel {parsed} snapshot={currentRun?.snapshot ?? null} />
      {/if}

      <div class="note-strip">
        <p class="note-text">{step.note}</p>
        <div class="note-nav">
          <button
            type="button"
            class="pc-ghost-btn"
            disabled={currentStepNum <= 1}
            onclick={() => selectStep(currentStepNum - 1)}
          >
            ← Prev
          </button>
          <button
            type="button"
            class="pc-ghost-btn"
            disabled={currentStepNum >= STEPS.length}
            onclick={() => selectStep(currentStepNum + 1)}
          >
            Next →
          </button>
        </div>
      </div>
    </section>
  </main>
</div>

<SideQuestDrawer
  open={sqOpen}
  activeId={activeSqId}
  onSelect={(id) => (activeSqId = id)}
  onClose={() => (sqOpen = false)}
/>

<style>
  .ide-root {
    display: flex;
    flex-direction: column;
    height: 100dvh;
    width: 100%;
    background: var(--pc-editor);
    color: var(--pc-text);
    overflow: hidden;
  }

  .ide-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 0 12px;
    height: 44px;
    flex-shrink: 0;
    background: var(--pc-chrome);
    border-bottom: 1px solid var(--pc-border);
  }

  .brand-group {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-shrink: 0;
  }

  .brand-logo {
    width: 24px;
    height: 24px;
    border-radius: 5px;
    background: var(--pc-editor);
    border: 1px solid var(--pc-border);
    color: var(--role-bias);
    font-family: var(--font-mono);
    font-weight: 700;
    font-size: 13px;
    display: grid;
    place-items: center;
  }

  .brand-name {
    font-size: 14px;
    font-weight: 700;
    letter-spacing: -0.01em;
    color: var(--pc-text);
  }

  .step-tabs {
    display: flex;
    align-items: center;
    gap: 4px;
    overflow-x: auto;
    padding: 2px 0;
  }

  .step-tab {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    height: 28px;
    padding: 0 10px;
    border-radius: 5px;
    border: 1px solid transparent;
    background: transparent;
    color: var(--pc-muted);
    font-family: var(--font-mono);
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    flex-shrink: 0;
  }

  .step-tab:hover {
    background: var(--pc-hover);
    color: var(--pc-text);
  }

  .step-tab.active {
    background: var(--pc-hover);
    border-color: var(--pc-border);
    color: var(--pc-text);
  }

  .step-tick {
    color: var(--role-output);
    font-size: 12px;
  }

  .header-right {
    flex-shrink: 0;
  }

  .sq-open-btn {
    border: 1px solid var(--pc-border);
    background: var(--pc-editor);
    color: var(--pc-text);
    font-size: 12px;
    font-weight: 600;
    padding: 5px 10px;
    border-radius: 5px;
    cursor: pointer;
  }

  .sq-open-btn:hover {
    background: var(--pc-hover);
  }

  .mobile-bar {
    display: grid;
    grid-template-columns: 1fr 1fr;
    background: var(--pc-chrome);
    border-bottom: 1px solid var(--pc-border);
    flex-shrink: 0;
  }

  @media (min-width: 960px) {
    .mobile-bar {
      display: none;
    }
  }

  .mob-tab {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 8px;
    border: none;
    border-bottom: 2px solid transparent;
    background: transparent;
    color: var(--pc-muted);
    font-size: 12.5px;
    font-weight: 600;
    cursor: pointer;
  }

  .mob-tab.active {
    color: var(--pc-text);
    border-bottom-color: var(--role-input);
    background: var(--pc-editor);
  }

  .live-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--role-output);
  }

  .ide-split {
    display: grid;
    grid-template-columns: 1fr;
    flex: 1;
    min-height: 0;
    overflow: hidden;
  }

  @media (min-width: 960px) {
    .ide-split {
      grid-template-columns: 1fr 1fr;
    }
  }

  .left-pane,
  .right-pane {
    display: flex;
    flex-direction: column;
    min-height: 0;
    overflow-y: auto;
  }

  .left-pane {
    border-right: 1px solid var(--pc-border);
  }

  @media (max-width: 959px) {
    .mob-hidden {
      display: none;
    }
    .left-pane {
      border-right: none;
    }
  }

  .pane-toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 7px 12px;
    background: var(--pc-chrome);
    border-bottom: 1px solid var(--pc-border);
    flex-shrink: 0;
  }

  .step-heading {
    font-size: 13px;
    font-weight: 600;
    color: var(--pc-text);
  }

  .toolbar-actions {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .pc-ghost-btn,
  .pc-cheat-btn {
    border: 1px solid var(--pc-border);
    background: var(--pc-editor);
    color: var(--pc-text);
    font-size: 12px;
    font-weight: 600;
    padding: 4px 10px;
    border-radius: 5px;
    cursor: pointer;
  }

  .pc-ghost-btn:hover:not(:disabled),
  .pc-cheat-btn:hover {
    background: var(--pc-hover);
  }

  .pc-ghost-btn:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  .pc-run-btn {
    border: none;
    background: var(--pc-green);
    color: #fff;
    font-size: 12px;
    font-weight: 600;
    padding: 5px 12px;
    border-radius: 5px;
    cursor: pointer;
  }

  .pc-run-btn:hover:not(:disabled) {
    background: var(--pc-green-hover);
  }

  .pc-run-btn:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }

  .pc-stop-btn {
    border: none;
    background: var(--role-loss);
    color: #fff;
    font-size: 12px;
    font-weight: 600;
    padding: 5px 12px;
    border-radius: 5px;
    cursor: pointer;
  }

  .task-strip {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
    padding: 5px 12px;
    background: var(--pc-editor);
    border-bottom: 1px solid var(--pc-border-subtle);
    font-family: var(--font-mono);
    font-size: 12px;
    flex-shrink: 0;
  }

  .task-item {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    opacity: 0.55;
  }

  .task-item.checked {
    opacity: 1;
  }

  .task-box {
    color: var(--pc-muted);
  }

  .task-item.checked .task-box {
    color: var(--role-output);
    font-weight: 700;
  }

  .console-pane {
    display: flex;
    flex-direction: column;
    height: 185px;
    flex-shrink: 0;
    background: var(--pc-console);
    border-top: 1px solid var(--pc-border);
  }

  .console-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 0 12px;
    height: 30px;
    background: var(--pc-chrome);
    border-bottom: 1px solid var(--pc-border);
    font-size: 12px;
    flex-shrink: 0;
  }

  .console-tab-row {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .console-lbl {
    color: var(--pc-muted);
    font-weight: 600;
  }

  .console-file-tab {
    font-family: var(--font-mono);
    font-size: 12px;
    color: var(--pc-text);
    padding: 3px 8px;
    border-bottom: 2px solid var(--role-input);
  }

  .py-status {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-family: var(--font-mono);
    font-size: 12px;
    color: var(--pc-muted);
  }

  .py-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--pc-muted);
  }

  .py-status[data-status='ready'] .py-dot {
    background: var(--role-output);
  }

  .py-status[data-status='loading'] .py-dot {
    background: var(--role-weight);
  }

  .py-status[data-status='error'] .py-dot {
    background: var(--role-loss);
  }

  .console-body {
    flex: 1;
    overflow: auto;
    padding: 8px 12px;
    font-family: var(--font-mono);
    font-size: 12.5px;
    line-height: 1.55;
  }

  .console-cmd {
    color: var(--pc-muted);
    margin-bottom: 3px;
  }

  .console-out {
    margin: 0;
    color: var(--role-output);
    white-space: pre-wrap;
    word-break: break-word;
  }

  .console-err {
    margin: 2px 0 0;
    color: var(--role-loss);
    white-space: pre-wrap;
    word-break: break-word;
  }

  .console-exit {
    margin-top: 6px;
    color: var(--pc-muted);
  }

  .console-exit.err {
    color: var(--role-loss);
  }

  .console-muted {
    color: var(--pc-comment);
  }

  .note-strip {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 10px 14px;
    background: var(--pc-chrome);
    flex-shrink: 0;
  }

  .note-text {
    margin: 0;
    font-size: 13px;
    line-height: 1.5;
    color: var(--pc-text);
  }

  .note-nav {
    display: flex;
    gap: 6px;
    flex-shrink: 0;
  }
</style>
