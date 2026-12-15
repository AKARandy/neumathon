<script lang="ts">
  import { onMount } from 'svelte';
  import { LESSONS, type SideQuestId } from '../data/lessons';
  import { parseNetworkFromCode } from '../lib/codeParser';
  import { onPyodideStatus, runPython, type PyRunResult } from '../lib/pyodideClient';
  import RoleCodeEditor from './RoleCodeEditor.svelte';
  import LessonPane from './LessonPane.svelte';
  import NetworkCanvas from './NetworkCanvas.svelte';
  import MatrixLens from './MatrixLens.svelte';
  import BackpropPanel from './BackpropPanel.svelte';
  import CurvePanel from './CurvePanel.svelte';
  import SideQuestDrawer from './SideQuestDrawer.svelte';

  const STORAGE_PREFIX = 'neumathon_v3_code_';

  let currentLessonIdx = $state(0);
  let codeByLesson = $state<Record<string, string>>(
    Object.fromEntries(LESSONS.map((l) => [l.id, '']))
  );
  let passedByLesson = $state<Record<string, boolean>>({});
  let showLessonPane = $state(true);
  let mobileTab = $state<'lesson' | 'code' | 'viz'>('lesson');

  // Visualizer & lab interaction states
  let selectedRow = $state(0);
  let selectedNeuron = $state(0);
  let activeBackpropIdx = $state(0);
  let activeRandomIdx = $state(0);

  // Side quests drawer
  let sqOpen = $state(false);
  let sqActiveId = $state<SideQuestId>('calculus');

  // Pyodide state & execution result
  let pyState = $state<'idle' | 'loading' | 'ready' | 'running' | 'error'>('idle');
  let runResult = $state<PyRunResult | null>(null);
  let running = $state(false);

  const lesson = $derived(LESSONS[currentLessonIdx]);
  const code = $derived(codeByLesson[lesson.id] ?? '');
  const parsed = $derived(parseNetworkFromCode(code, lesson.num, runResult?.snapshot ?? null));

  const activeBackprop = $derived.by(() => {
    if (parsed.mode !== 'backprop' || parsed.backpropTrace.length === 0) return null;
    const idx = Math.min(activeBackpropIdx, parsed.backpropTrace.length - 1);
    return parsed.backpropTrace[idx];
  });

  const activeBackprop2 = $derived.by(() => {
    if (parsed.mode !== 'backprop_2layer' || parsed.backprop2Trace.length === 0) return null;
    const idx = Math.min(activeBackpropIdx, parsed.backprop2Trace.length - 1);
    return parsed.backprop2Trace[idx];
  });

  const activeRandom = $derived.by(() => {
    if (parsed.mode !== 'random_nudge' || parsed.randomTrace.length === 0) return null;
    const idx = Math.min(activeRandomIdx, parsed.randomTrace.length - 1);
    return parsed.randomTrace[idx];
  });

  onMount(() => {
    const saved: Record<string, string> = {};
    for (const l of LESSONS) {
      try {
        const raw = localStorage.getItem(STORAGE_PREFIX + l.id);
        saved[l.id] = raw ?? '';
      } catch {
        saved[l.id] = '';
      }
    }
    codeByLesson = saved;

    const unsub = onPyodideStatus((st) => {
      pyState = st;
    });
    return () => unsub();
  });

  const selectLesson = (idx: number) => {
    currentLessonIdx = Math.max(0, Math.min(LESSONS.length - 1, idx));
    selectedRow = 0;
    selectedNeuron = 0;
    activeBackpropIdx = 0;
    activeRandomIdx = 0;
    runResult = null;
  };

  const handleCodeChange = (nextCode: string) => {
    const id = lesson.id;
    codeByLesson = { ...codeByLesson, [id]: nextCode };
    runResult = null;
    try {
      localStorage.setItem(STORAGE_PREFIX + id, nextCode);
    } catch {
      // ignore quota errors
    }
  };

  const handleCheat = () => {
    handleCodeChange(lesson.cheatCode);
    if (typeof window !== 'undefined' && window.innerWidth < 1080) {
      mobileTab = 'code';
    }
  };

  const handleClear = () => {
    handleCodeChange('');
  };

  const handleResetCourse = () => {
    const emptyMap = Object.fromEntries(LESSONS.map((l) => [l.id, '']));
    codeByLesson = emptyMap;
    passedByLesson = {};
    runResult = null;
    for (const l of LESSONS) {
      try {
        localStorage.removeItem(STORAGE_PREFIX + l.id);
      } catch {
        // ignore
      }
    }
    selectLesson(0);
  };

  const handleRun = async () => {
    if (running) return;
    if (!code.trim()) {
      runResult = {
        ok: false,
        stdout: '',
        stderr: 'Editor is empty — type your Python code or hit Cheat first!',
        elapsedMs: 0,
        checkPassed: null,
        checkMessage: '',
        snapshot: null,
      };
      return;
    }
    running = true;
    runResult = null;
    try {
      const res = await runPython(code);
      runResult = res;
      if (res.ok && lesson.tasks.every((t) => t.check(code))) {
        passedByLesson = { ...passedByLesson, [lesson.id]: true };
      }
    } finally {
      running = false;
    }
  };

  const openSideQuest = (id: SideQuestId) => {
    sqActiveId = id;
    sqOpen = true;
  };

  const isLessonComplete = (lIdx: number) => {
    const l = LESSONS[lIdx];
    const c = codeByLesson[l.id] ?? '';
    return passedByLesson[l.id] || l.tasks.every((t) => t.check(c));
  };
</script>

<div class="wb-shell">
  <header class="wb-header">
    <button type="button" class="brand-btn" onclick={() => selectLesson(0)}>
      <span class="brand-dot" aria-hidden="true"></span>
      <span>NEUMATHON</span>
    </button>

    <nav class="lesson-strip" aria-label="Course lessons">
      {#each LESSONS as item, idx}
        <button
          type="button"
          class="lesson-pill"
          class:active={idx === currentLessonIdx}
          class:done={isLessonComplete(idx)}
          onclick={() => selectLesson(idx)}
          title={item.title}
        >
          <span class="pill-num">{item.num}</span>
          <span>{item.shortLabel}</span>
          {#if isLessonComplete(idx)}
            <span class="pill-check" aria-hidden="true"></span>
          {/if}
        </button>
      {/each}
    </nav>

    <div class="hdr-actions">
      <button
        type="button"
        class="hdr-btn desktop-only"
        class:active={showLessonPane}
        onclick={() => (showLessonPane = !showLessonPane)}
      >
        Lesson
      </button>
      <button type="button" class="hdr-btn" onclick={() => { sqOpen = true; }}>
        Side Quests
      </button>
      <button type="button" class="hdr-btn" onclick={handleResetCourse} title="Clear saved code">
        Reset
      </button>
    </div>
  </header>

  <!-- Mobile 3-tab selector (defaults to Lesson so new users see the course!) -->
  <div class="mobile-tabs" role="tablist" aria-label="Mobile workbench views">
    <button
      type="button"
      role="tab"
      aria-selected={mobileTab === 'lesson'}
      class="mob-tab"
      class:active={mobileTab === 'lesson'}
      onclick={() => (mobileTab = 'lesson')}
    >
      Lesson
    </button>
    <button
      type="button"
      role="tab"
      aria-selected={mobileTab === 'code'}
      class="mob-tab"
      class:active={mobileTab === 'code'}
      onclick={() => (mobileTab = 'code')}
    >
      Code
    </button>
    <button
      type="button"
      role="tab"
      aria-selected={mobileTab === 'viz'}
      class="mob-tab"
      class:active={mobileTab === 'viz'}
      onclick={() => (mobileTab = 'viz')}
    >
      Visualizer
    </button>
  </div>

  <main class="wb-workspace" class:no-lesson={!showLessonPane}>
    {#if showLessonPane}
      <div class="pane-lesson" class:pane-hidden-mobile={mobileTab !== 'lesson'}>
        <LessonPane
          {lesson}
          totalLessons={LESSONS.length}
          {code}
          hasRunPass={Boolean(passedByLesson[lesson.id])}
          onPrev={() => selectLesson(currentLessonIdx - 1)}
          onNext={() => selectLesson(currentLessonIdx + 1)}
          onCheat={handleCheat}
          onOpenSideQuest={openSideQuest}
        />
      </div>
    {/if}

    <section class="pane-code" class:pane-hidden-mobile={mobileTab !== 'code'} aria-label="Python editor and console">
      <div class="editor-bar">
        <div class="file-tab">
          <span class="py-dot" aria-hidden="true"></span>
          <span>{lesson.filename}</span>
        </div>

        <div class="editor-controls">
          <span class="py-status" class:ready={pyState === 'ready'}>
            {pyState === 'loading'
              ? 'Loading Python…'
              : pyState === 'running'
                ? 'Running…'
                : pyState === 'ready'
                  ? 'Python Ready'
                  : pyState === 'error'
                    ? 'Python Error'
                    : 'Python'}
          </span>
          <button type="button" class="tb-btn tb-cheat" onclick={handleCheat}>Cheat</button>
          <button type="button" class="tb-btn" onclick={handleClear}>Clear</button>
          <button type="button" class="tb-btn tb-run" disabled={running} onclick={handleRun}>
            {running ? 'Running…' : '▶ Run'}
          </button>
        </div>
      </div>

      <div class="editor-main">
        <RoleCodeEditor
          value={code}
          placeholder={lesson.placeholder}
          onChange={handleCodeChange}
          onRun={handleRun}
        />
      </div>

      <div class="console-panel" aria-label="Python console output">
        <div class="console-hdr">
          <span>Python Console</span>
          {#if runResult}
            <span class="console-meta" class:ok={runResult.ok} class:err={!runResult.ok}>
              {runResult.ok ? `Done (${runResult.elapsedMs} ms)` : 'Error'}
            </span>
          {:else}
            <span class="console-meta">Ctrl/Cmd + Enter to run</span>
          {/if}
        </div>
        <pre class="console-body">{#if running && !runResult}<span class="console-placeholder">{pyState === 'loading' ? 'Loading browser Python runtime (first run downloads ~10 MB, takes ~15s)…' : 'Running Python script…'}</span>{:else if runResult}{#if runResult.stdout}{runResult.stdout}{/if}{#if runResult.stderr}<span class="console-err">{runResult.stderr}</span>{/if}{#if !runResult.stdout && !runResult.stderr}(No output printed){/if}{:else}<span class="console-placeholder">Hit ▶ Run to execute your Python code in browser…</span>{/if}</pre>
      </div>
    </section>

    <section class="pane-viz" class:pane-hidden-mobile={mobileTab !== 'viz'} aria-label="Live network visualizer">
      <NetworkCanvas
        {parsed}
        lessonNum={lesson.num}
        {selectedRow}
        {selectedNeuron}
        {activeBackprop}
        {activeBackprop2}
        {activeRandom}
        onSelectNeuron={(col) => (selectedNeuron = col)}
      />

      {#if parsed.mode === 'matrix' || parsed.mode === 'mlp_sin'}
        <MatrixLens
          {parsed}
          {selectedRow}
          {selectedNeuron}
          onSelectRow={(row) => (selectedRow = row)}
          onSelectNeuron={(col) => (selectedNeuron = col)}
        />
      {/if}

      {#if parsed.mode === 'random_nudge' || parsed.mode === 'backprop' || parsed.mode === 'backprop_2layer'}
        <BackpropPanel
          {parsed}
          activeStepIdx={activeBackpropIdx}
          {activeRandomIdx}
          onStepChange={(idx) => (activeBackpropIdx = idx)}
          onRandomChange={(idx) => (activeRandomIdx = idx)}
        />
      {/if}

      {#if parsed.mode === 'relu_curve' || parsed.mode === 'two_layer_list' || parsed.mode === 'mlp_sin'}
        <CurvePanel {parsed} />
      {/if}

      <div class="role-legend" aria-label="Color legend">
        <span class="leg-item"><span class="leg-dot" style="background: #56A8F5"></span>x inputs</span>
        <span class="leg-item"><span class="leg-dot" style="background: #CF8E6D"></span>w weights</span>
        <span class="leg-item"><span class="leg-dot" style="background: #2AACB8"></span>b bias / hidden</span>
        <span class="leg-item"><span class="leg-dot" style="background: #6AAB73"></span>y_pred output</span>
        <span class="leg-item"><span class="leg-dot" style="background: #F75464"></span>loss / grad</span>
        <span class="leg-item"><span class="leg-dot" style="background: #E5C07B"></span>lr</span>
      </div>
    </section>
  </main>

  <SideQuestDrawer
    open={sqOpen}
    activeId={sqActiveId}
    onSelect={(id) => (sqActiveId = id)}
    onClose={() => (sqOpen = false)}
  />
</div>
