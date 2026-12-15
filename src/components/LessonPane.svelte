<script lang="ts">
  import type { LessonConfig, SideQuestId } from '../data/lessons';
  import { highlightRolePython } from '../lib/highlighter';
  import { renderDisplayMath, renderMathText } from '../lib/mathRender';

  interface Props {
    lesson: LessonConfig;
    totalLessons: number;
    code: string;
    hasRunPass: boolean;
    onPrev: () => void;
    onNext: () => void;
    onCheat: () => void;
    onOpenSideQuest: (id: SideQuestId) => void;
  }

  let {
    lesson,
    totalLessons,
    code,
    hasRunPass,
    onPrev,
    onNext,
    onCheat,
    onOpenSideQuest,
  }: Props = $props();

  const taskResults = $derived(
    lesson.tasks.map((t) => ({
      ...t,
      done: t.check(code),
    }))
  );

  const completedCount = $derived(taskResults.filter((t) => t.done).length);
  const allTasksDone = $derived(completedCount === taskResults.length);
</script>

<aside class="lesson-pane" aria-label="Course Lesson">
  <div class="lesson-top">
    <div class="lesson-meta">
      <span class="lesson-badge">Lesson {lesson.num} / {totalLessons}</span>
      <span class="lesson-time">~{lesson.estMins} min</span>
    </div>
    <h1 class="lesson-title">{@html renderMathText(lesson.title.replace(/^Lesson \d+:\s*/, ''))}</h1>
  </div>

  <div class="lesson-scroll">
    <section class="objective-card" aria-label="Objective">
      <div class="card-kicker obj-kicker">Objective</div>
      <p class="obj-text">{@html renderMathText(lesson.objective)}</p>
    </section>

    <section class="math-card" aria-label="Math equation">
      <div class="card-kicker math-kicker">Math</div>
      <div class="math-display">{@html renderDisplayMath(lesson.math)}</div>
    </section>

    <div class="sections-stack">
      {#each lesson.sections as sec}
        <section class="exp-section">
          {#if sec.heading}
            <h2 class="exp-heading">{@html renderMathText(sec.heading)}</h2>
          {/if}
          <p class="exp-body">{@html renderMathText(sec.body)}</p>
          {#if sec.math}
            <div class="math-display">{@html renderDisplayMath(sec.math)}</div>
          {/if}
          {#if sec.code}
            <pre class="exp-code"><code>{@html highlightRolePython(sec.code)}</code></pre>
          {/if}
        </section>
      {/each}
    </div>

    <section class="tasks-card" aria-label="Your Tasks">
      <div class="tasks-hdr">
        <span class="card-kicker">Your Tasks</span>
        <span class="tasks-progress" class:all-done={allTasksDone}>
          {completedCount}/{taskResults.length} typed{hasRunPass ? ' · ran ✓' : ''}
        </span>
      </div>

      <ul class="task-list">
        {#each taskResults as task}
          <li class="task-item" class:task-done={task.done}>
            <span class="task-check" aria-hidden="true">{task.done ? '✓' : ''}</span>
            <span class="task-label">{@html renderMathText(task.label)}</span>
          </li>
        {/each}
      </ul>

      {#if !allTasksDone}
        <div class="task-hint-row">
          <span class="hint-text">Finish TODOs or</span>
          <button type="button" class="inline-cheat-btn" onclick={onCheat}>Load Cheat Code</button>
        </div>
      {/if}
    </section>

    {#if lesson.sideQuest}
      {@const sq = lesson.sideQuest}
      <button type="button" class="sq-link-card" onclick={() => onOpenSideQuest(sq.id)}>
        <span class="sq-tag">Optional</span>
        <span class="sq-label">{sq.label}</span>
        <span class="sq-arrow">→</span>
      </button>
    {/if}
  </div>

  <div class="lesson-footer">
    <button type="button" class="nav-btn" disabled={lesson.num <= 1} onclick={onPrev}>
      ← Prev
    </button>
    <span class="foot-progress">{lesson.num} / {totalLessons}</span>
    <button
      type="button"
      class="nav-btn nav-next"
      class:ready={allTasksDone}
      disabled={lesson.num >= totalLessons}
      onclick={onNext}
    >
      Next Lesson →
    </button>
  </div>
</aside>

<style>
  .lesson-pane {
    display: flex;
    flex-direction: column;
    background: var(--pc-chrome);
    min-width: 0;
    min-height: 0;
    height: 100%;
    overflow: hidden;
  }

  .lesson-top {
    padding: 11px 14px 9px;
    border-bottom: 1px solid var(--pc-border);
    background: #26282c;
    flex-shrink: 0;
  }

  .lesson-meta {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 4px;
  }

  .lesson-badge {
    font-family: var(--font-mono);
    font-size: 11px;
    font-weight: 700;
    color: #56a8f5;
    background: rgba(86, 168, 245, 0.12);
    border: 1px solid rgba(86, 168, 245, 0.28);
    padding: 2px 7px;
    border-radius: 4px;
  }

  .lesson-time {
    font-family: var(--font-mono);
    font-size: 11px;
    color: var(--pc-muted);
  }

  .lesson-title {
    margin: 0;
    font-size: 15px;
    font-weight: 700;
    line-height: 1.3;
    color: #dfe1e5;
  }

  .lesson-scroll {
    flex: 1;
    overflow-y: auto;
    padding: 12px 14px 16px;
    display: flex;
    flex-direction: column;
    gap: 11px;
  }

  .objective-card {
    padding: 9px 11px;
    border-radius: 6px;
    background: rgba(106, 171, 115, 0.09);
    border: 1px solid rgba(106, 171, 115, 0.34);
  }

  .math-card {
    padding: 9px 11px;
    border-radius: 6px;
    background: rgba(86, 168, 245, 0.08);
    border: 1px solid rgba(86, 168, 245, 0.3);
  }

  .math-kicker {
    color: #56a8f5;
  }

  .math-display {
    margin-top: 4px;
    padding: 4px 6px;
    overflow-x: auto;
    color: #dfe1e5;
    font-size: 13.5px;
  }

  .math-display :global(.katex-display) {
    margin: 0.25em 0;
  }

  .card-kicker {
    font-family: var(--font-mono);
    font-size: 10.5px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--pc-muted);
  }

  .obj-kicker {
    color: #6aab73;
  }

  .obj-text {
    margin: 4px 0 0;
    font-size: 13px;
    font-weight: 500;
    line-height: 1.45;
    color: #dfe1e5;
  }

  .sections-stack {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .exp-section {
    display: flex;
    flex-direction: column;
    gap: 5px;
  }

  .exp-heading {
    margin: 0;
    font-size: 13px;
    font-weight: 700;
    color: #dfe1e5;
  }

  .exp-body {
    margin: 0;
    font-size: 12.8px;
    line-height: 1.5;
    color: #c2c5cc;
  }

  :global(.inline-code) {
    font-family: var(--font-mono);
    font-size: 11.5px;
    background: var(--pc-editor);
    border: 1px solid var(--pc-border);
    padding: 1px 4px;
    border-radius: 3px;
    color: #dfe1e5;
  }

  .exp-code {
    margin: 2px 0 0;
    padding: 8px 10px;
    border-radius: 6px;
    background: var(--pc-editor);
    border: 1px solid var(--pc-border);
    font-family: var(--font-mono);
    font-size: 12px;
    line-height: 1.45;
    overflow-x: auto;
    color: var(--pc-text);
  }

  .tasks-card {
    padding: 10px 11px;
    border-radius: 6px;
    background: #212327;
    border: 1px solid var(--pc-border);
  }

  .tasks-hdr {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 8px;
  }

  .tasks-progress {
    font-family: var(--font-mono);
    font-size: 11px;
    color: var(--pc-muted);
  }

  .tasks-progress.all-done {
    color: #6aab73;
    font-weight: 700;
  }

  .task-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .task-item {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    font-size: 12.5px;
    line-height: 1.4;
    color: #c2c5cc;
  }

  .task-item.task-done {
    color: #dfe1e5;
  }

  .task-check {
    flex-shrink: 0;
    margin-top: 1px;
    width: 16px;
    height: 16px;
    border-radius: 4px;
    border: 1.5px solid var(--pc-border);
    background: var(--pc-editor);
    display: grid;
    place-items: center;
    font-size: 11px;
    font-weight: 700;
    color: #1e1f22;
  }

  .task-item.task-done .task-check {
    background: #6aab73;
    border-color: #6aab73;
    color: #111315;
  }

  .task-hint-row {
    margin-top: 8px;
    padding-top: 7px;
    border-top: 1px dashed var(--pc-border);
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
    font-size: 12px;
  }

  .hint-text {
    color: var(--pc-muted);
  }

  .inline-cheat-btn {
    border: 1px solid rgba(207, 142, 109, 0.45);
    background: rgba(207, 142, 109, 0.12);
    color: #cf8e6d;
    border-radius: 4px;
    padding: 2px 8px;
    font-size: 11.5px;
    font-weight: 600;
    cursor: pointer;
  }

  .inline-cheat-btn:hover {
    background: rgba(207, 142, 109, 0.22);
  }

  .sq-link-card {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    padding: 8px 10px;
    border-radius: 6px;
    background: rgba(42, 172, 184, 0.08);
    border: 1px solid rgba(42, 172, 184, 0.3);
    color: #dfe1e5;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    text-align: left;
  }

  .sq-link-card:hover {
    background: rgba(42, 172, 184, 0.16);
  }

  .sq-tag {
    font-family: var(--font-mono);
    font-size: 10px;
    font-weight: 700;
    text-transform: uppercase;
    color: #2aacb8;
    background: rgba(42, 172, 184, 0.15);
    padding: 2px 5px;
    border-radius: 3px;
    flex-shrink: 0;
  }

  .sq-label {
    flex: 1;
  }

  .sq-arrow {
    color: #2aacb8;
    font-family: var(--font-mono);
  }

  .lesson-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 9px 14px;
    border-top: 1px solid var(--pc-border);
    background: #26282c;
    flex-shrink: 0;
  }

  .nav-btn {
    padding: 6px 12px;
    border-radius: 5px;
    border: 1px solid var(--pc-border);
    background: var(--pc-hover);
    color: var(--pc-text);
    font-size: 12.5px;
    font-weight: 600;
    cursor: pointer;
  }

  .nav-btn:hover:not(:disabled) {
    background: #43464c;
  }

  .nav-btn:disabled {
    opacity: 0.35;
    cursor: default;
  }

  .nav-next.ready:not(:disabled) {
    background: var(--pc-green);
    border-color: var(--pc-green);
    color: #ffffff;
  }

  .nav-next.ready:hover:not(:disabled) {
    background: var(--pc-green-hover);
  }

  .foot-progress {
    font-family: var(--font-mono);
    font-size: 11.5px;
    color: var(--pc-muted);
  }
</style>
