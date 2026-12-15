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

  const CODE_PREFIX = 'neumathon_v4_code_';
  const TOUCHED_PREFIX = 'neumathon_v4_touched_';
  const LAYOUT_KEY = 'neumathon_v4_layout';

  const DEFAULT_LESSON_PCT = 26;
  const DEFAULT_CODE_PCT = 37;
  const DEFAULT_CODE_SOLO_PCT = 49;
  const DEFAULT_CONSOLE_H = 165;
  const MIN_PANE_PX = 220;

  let currentLessonIdx = $state(0);
  let codeByLesson = $state<Record<string, string>>(
    Object.fromEntries(LESSONS.map((l) => [l.id, l.starterCode]))
  );
  let touchedByLesson = $state<Record<string, boolean>>({});
  let reusedFromPrev = $state<Record<string, boolean>>({});
  let passedByLesson = $state<Record<string, boolean>>({});

  let showLessonPane = $state(true);
  let mobileTab = $state<'lesson' | 'code' | 'viz'>('lesson');

  // Resizable panel proportions (desktop >= 1080px)
  let lessonPct = $state(DEFAULT_LESSON_PCT);
  let codePct = $state(DEFAULT_CODE_PCT);
  let codeSoloPct = $state(DEFAULT_CODE_SOLO_PCT);
  let consoleHeightPx = $state(DEFAULT_CONSOLE_H);
  let draggingKind = $state<'left' | 'right' | 'console' | null>(null);
  let dragStartPos = 0;
  let dragStartLesson = 0;
  let dragStartCode = 0;
  let dragStartCodeSolo = 0;
  let dragStartConsoleH = 0;
  let workspaceEl: HTMLElement | undefined;
  let codePaneEl: HTMLElement | undefined;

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
  const code = $derived(codeByLesson[lesson.id] ?? lesson.starterCode);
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

  const saveLayout = () => {
    try {
      localStorage.setItem(
        LAYOUT_KEY,
        JSON.stringify({ lessonPct, codePct, codeSoloPct, consoleHeightPx })
      );
    } catch {
      // ignore storage errors
    }
  };

  onMount(() => {
    const savedCode: Record<string, string> = {};
    const savedTouched: Record<string, boolean> = {};
    for (const l of LESSONS) {
      try {
        const raw = localStorage.getItem(CODE_PREFIX + l.id);
        savedCode[l.id] = raw !== null ? raw : l.starterCode;
        savedTouched[l.id] = localStorage.getItem(TOUCHED_PREFIX + l.id) === '1';
      } catch {
        savedCode[l.id] = l.starterCode;
        savedTouched[l.id] = false;
      }
    }
    codeByLesson = savedCode;
    touchedByLesson = savedTouched;

    try {
      const layoutRaw = localStorage.getItem(LAYOUT_KEY);
      if (layoutRaw) {
        const parsedLayout = JSON.parse(layoutRaw);
        if (typeof parsedLayout.lessonPct === 'number') lessonPct = parsedLayout.lessonPct;
        if (typeof parsedLayout.codePct === 'number') codePct = parsedLayout.codePct;
        if (typeof parsedLayout.codeSoloPct === 'number') codeSoloPct = parsedLayout.codeSoloPct;
        if (typeof parsedLayout.consoleHeightPx === 'number') consoleHeightPx = parsedLayout.consoleHeightPx;
      }
    } catch {
      // ignore malformed layout
    }

    const unsub = onPyodideStatus((st) => {
      pyState = st;
    });
    return () => unsub();
  });

  const persistCode = (id: string, nextCode: string, touched: boolean) => {
    codeByLesson = { ...codeByLesson, [id]: nextCode };
    touchedByLesson = { ...touchedByLesson, [id]: touched };
    try {
      localStorage.setItem(CODE_PREFIX + id, nextCode);
      if (touched) localStorage.setItem(TOUCHED_PREFIX + id, '1');
      else localStorage.removeItem(TOUCHED_PREFIX + id);
    } catch {
      // ignore
    }
  };

  const selectLesson = (idx: number) => {
    const nextIdx = Math.max(0, Math.min(LESSONS.length - 1, idx));
    const prevIdx = currentLessonIdx;
    const prevLesson = LESSONS[prevIdx];
    const nextLesson = LESSONS[nextIdx];

    if (
      nextIdx === prevIdx + 1 &&
      nextLesson.extendsPrev &&
      !touchedByLesson[nextLesson.id] &&
      touchedByLesson[prevLesson.id]
    ) {
      const prevCode = (codeByLesson[prevLesson.id] ?? '').trimEnd();
      if (prevCode) {
        const carried = `${prevCode}\n\n# --- Lesson ${nextLesson.num}: ${nextLesson.carryComment ?? nextLesson.shortLabel} ---\n`;
        persistCode(nextLesson.id, carried, false);
        reusedFromPrev = { ...reusedFromPrev, [nextLesson.id]: true };
      }
    }

    currentLessonIdx = nextIdx;
    selectedRow = 0;
    selectedNeuron = 0;
    activeBackpropIdx = 0;
    activeRandomIdx = 0;
    runResult = null;
  };

  const handleCodeChange = (nextCode: string) => {
    runResult = null;
    persistCode(lesson.id, nextCode, true);
  };

  const handleReusePrev = () => {
    if (currentLessonIdx <= 0) return;
    const prev = LESSONS[currentLessonIdx - 1];
    const prevCode = (codeByLesson[prev.id] ?? '').trimEnd() || prev.cheatCode.trimEnd();
    const note = `# --- Lesson ${lesson.num}: ${lesson.carryComment ?? lesson.shortLabel} ---`;
    const combined = prevCode.includes(`Lesson ${lesson.num}`)
      ? prevCode
      : `${prevCode}\n\n${note}\n`;
    runResult = null;
    reusedFromPrev = { ...reusedFromPrev, [lesson.id]: true };
    persistCode(lesson.id, combined, true);
  };

  const handleStarter = () => {
    runResult = null;
    reusedFromPrev = { ...reusedFromPrev, [lesson.id]: false };
    persistCode(lesson.id, lesson.starterCode, false);
  };

  const handleCheat = () => {
    runResult = null;
    reusedFromPrev = { ...reusedFromPrev, [lesson.id]: false };
    persistCode(lesson.id, lesson.cheatCode, true);
    if (typeof window !== 'undefined' && window.innerWidth < 1080) {
      mobileTab = 'code';
    }
  };

  const handleClear = () => {
    runResult = null;
    reusedFromPrev = { ...reusedFromPrev, [lesson.id]: false };
    persistCode(lesson.id, '', true);
  };

  const handleResetCourse = () => {
    const starterMap = Object.fromEntries(LESSONS.map((l) => [l.id, l.starterCode]));
    codeByLesson = starterMap;
    touchedByLesson = {};
    reusedFromPrev = {};
    passedByLesson = {};
    runResult = null;
    for (const l of LESSONS) {
      try {
        localStorage.removeItem(CODE_PREFIX + l.id);
        localStorage.removeItem(TOUCHED_PREFIX + l.id);
      } catch {
        // ignore
      }
    }
    currentLessonIdx = 0;
    selectedRow = 0;
    selectedNeuron = 0;
    activeBackpropIdx = 0;
    activeRandomIdx = 0;
  };

  const handleRun = async () => {
    if (running) return;
    if (!code.trim()) {
      runResult = {
        ok: false,
        stdout: '',
        stderr: 'Editor is empty — write code, click Starter, or click Cheat!',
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

  // Drag resizing logic
  const startDrag = (kind: 'left' | 'right' | 'console', e: PointerEvent) => {
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    draggingKind = kind;
    dragStartPos = kind === 'console' ? e.clientY : e.clientX;
    dragStartLesson = lessonPct;
    dragStartCode = codePct;
    dragStartCodeSolo = codeSoloPct;
    dragStartConsoleH = consoleHeightPx;
  };

  const onDragMove = (e: PointerEvent) => {
    if (!draggingKind) return;
    if (draggingKind === 'console') {
      if (!codePaneEl) return;
      const paneH = codePaneEl.clientHeight;
      const deltaY = e.clientY - dragStartPos;
      const nextH = dragStartConsoleH - deltaY;
      consoleHeightPx = Math.round(Math.max(80, Math.min(paneH - 140, nextH)));
      return;
    }

    if (!workspaceEl) return;
    const totalW = Math.max(720, workspaceEl.clientWidth);
    const minPct = Math.min(28, (MIN_PANE_PX / totalW) * 100);
    const deltaPct = ((e.clientX - dragStartPos) / totalW) * 100;

    if (draggingKind === 'left' && showLessonPane) {
      const combined = dragStartLesson + dragStartCode;
      const clampedLesson = Math.max(minPct, Math.min(combined - minPct, dragStartLesson + deltaPct));
      lessonPct = Number(clampedLesson.toFixed(2));
      codePct = Number((combined - clampedLesson).toFixed(2));
    } else if (draggingKind === 'right') {
      if (showLessonPane) {
        const maxCode = 100 - lessonPct - minPct;
        codePct = Number(Math.max(minPct, Math.min(maxCode, dragStartCode + deltaPct)).toFixed(2));
      } else {
        const maxCode = 100 - minPct;
        codeSoloPct = Number(Math.max(minPct, Math.min(maxCode, dragStartCodeSolo + deltaPct)).toFixed(2));
      }
    }
  };

  const endDrag = () => {
    if (!draggingKind) return;
    draggingKind = null;
    saveLayout();
  };

  const resetSplitters = (kind: 'left' | 'right' | 'console') => {
    if (kind === 'console') {
      consoleHeightPx = DEFAULT_CONSOLE_H;
    } else if (showLessonPane) {
      lessonPct = DEFAULT_LESSON_PCT;
      codePct = DEFAULT_CODE_PCT;
    } else {
      codeSoloPct = DEFAULT_CODE_SOLO_PCT;
    }
    saveLayout();
  };

  const handleSplitterKey = (kind: 'left' | 'right' | 'console', e: KeyboardEvent) => {
    if (kind === 'console') {
      const paneH = codePaneEl?.clientHeight ?? 600;
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        consoleHeightPx = Math.min(paneH - 140, consoleHeightPx + 16);
        saveLayout();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        consoleHeightPx = Math.max(80, consoleHeightPx - 16);
        saveLayout();
      }
      return;
    }

    const totalW = Math.max(720, workspaceEl?.clientWidth ?? 1200);
    const minPct = Math.min(28, (MIN_PANE_PX / totalW) * 100);
    const step = e.key === 'ArrowRight' ? 2 : e.key === 'ArrowLeft' ? -2 : 0;
    if (!step) return;
    e.preventDefault();

    if (kind === 'left' && showLessonPane) {
      const combined = lessonPct + codePct;
      const nextL = Math.max(minPct, Math.min(combined - minPct, lessonPct + step));
      lessonPct = Number(nextL.toFixed(2));
      codePct = Number((combined - nextL).toFixed(2));
    } else if (kind === 'right') {
      if (showLessonPane) {
        codePct = Number(Math.max(minPct, Math.min(100 - lessonPct - minPct, codePct + step)).toFixed(2));
      } else {
        codeSoloPct = Number(Math.max(minPct, Math.min(100 - minPct, codeSoloPct + step)).toFixed(2));
      }
    }
    saveLayout();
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
      <button type="button" class="hdr-btn" onclick={handleResetCourse} title="Reset course to starters">
        Reset
      </button>
    </div>
  </header>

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

  <main
    bind:this={workspaceEl}
    class="wb-workspace"
    class:is-dragging={draggingKind !== null}
    style="--lesson-pct: {lessonPct}%; --code-pct: {showLessonPane ? codePct : codeSoloPct}%;"
  >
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

      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize lesson and code panels"
        tabindex="0"
        class="splitter-x"
        onpointerdown={(e) => startDrag('left', e)}
        onpointermove={onDragMove}
        onpointerup={endDrag}
        onpointercancel={endDrag}
        ondblclick={() => resetSplitters('left')}
        onkeydown={(e) => handleSplitterKey('left', e)}
      ></div>
    {/if}

    <section
      bind:this={codePaneEl}
      class="pane-code"
      class:pane-hidden-mobile={mobileTab !== 'code'}
      style="--console-h: {consoleHeightPx}px;"
      aria-label="Python editor and console"
    >
      <div class="editor-bar">
        <div class="file-group">
          <div class="file-tab">
            <span class="py-dot" aria-hidden="true"></span>
            <span>{lesson.filename}</span>
          </div>
          {#if reusedFromPrev[lesson.id]}
            <span class="reused-badge">Reused L{lesson.num - 1}</span>
          {/if}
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
          {#if lesson.num > 1}
            <button type="button" class="tb-btn tb-reuse" onclick={handleReusePrev} title="Bring over your code from previous lesson">
              ↑ Reuse L{lesson.num - 1}
            </button>
          {/if}
          <button type="button" class="tb-btn" onclick={handleStarter} title="Reset to lesson starter code">Starter</button>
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

      <div
        role="separator"
        aria-orientation="horizontal"
        aria-label="Resize code editor and console"
        tabindex="0"
        class="splitter-y"
        onpointerdown={(e) => startDrag('console', e)}
        onpointermove={onDragMove}
        onpointerup={endDrag}
        onpointercancel={endDrag}
        ondblclick={() => resetSplitters('console')}
        onkeydown={(e) => handleSplitterKey('console', e)}
      ></div>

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

    <div
      role="separator"
      aria-orientation="vertical"
      aria-label="Resize code and visualizer panels"
      tabindex="0"
      class="splitter-x"
      onpointerdown={(e) => startDrag('right', e)}
      onpointermove={onDragMove}
      onpointerup={endDrag}
      onpointercancel={endDrag}
      ondblclick={() => resetSplitters('right')}
      onkeydown={(e) => handleSplitterKey('right', e)}
    ></div>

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
