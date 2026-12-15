<script lang="ts">
  import { CODE_CELLS } from '../data/codeCells';
  import { runPython, restartPythonWorker, type PyRunResult } from '../lib/pyodideClient';
  import { pyodideStatus } from '../lib/stores';

  interface Props {
    cellId: keyof typeof CODE_CELLS;
  }

  let { cellId }: Props = $props();

  const config = $derived(CODE_CELLS[cellId]);
  const hasChallenge = $derived(Boolean(config?.challengeCode));

  let mode = $state<'explore' | 'challenge'>('explore');
  let code = $state('');
  let running = $state(false);
  let result = $state<PyRunResult | null>(null);
  let activePresetHint = $state('');
  let copied = $state(false);
  let runtimeState = $state(pyodideStatus.get());

  $effect(() => {
    const unsub = pyodideStatus.subscribe((val) => {
      runtimeState = val;
    });
    return unsub;
  });

  $effect(() => {
    if (!config) return;
    code = mode === 'challenge' && config.challengeCode ? config.challengeCode : config.defaultCode;
    result = null;
    activePresetHint = '';
  });

  const lineCount = $derived(Math.max(6, code.split('\n').length + 1));

  async function execute() {
    if (running || !config) return;
    running = true;
    result = null;
    try {
      const checkCode = mode === 'challenge' ? config.checkCode : undefined;
      result = await runPython(code, checkCode);
    } catch (err) {
      result = {
        ok: false,
        stdout: '',
        stderr: String(err instanceof Error ? err.message : err),
        elapsedMs: 0,
        checkPassed: null,
        checkMessage: '',
      };
    } finally {
      running = false;
    }
  }

  function switchMode(next: 'explore' | 'challenge') {
    mode = next;
  }

  function applyPreset(presetCode: string, hint: string) {
    mode = 'explore';
    code = presetCode;
    activePresetHint = hint;
    result = null;
  }

  function resetCode() {
    if (!config) return;
    code = mode === 'challenge' && config.challengeCode ? config.challengeCode : config.defaultCode;
    activePresetHint = '';
    result = null;
  }

  function peekSolution() {
    if (!config) return;
    code = config.defaultCode;
    activePresetHint = 'Loaded reference solution — run it or tweak values to see how it behaves.';
  }

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code);
      copied = true;
      setTimeout(() => (copied = false), 1500);
    } catch {
      // clipboard unavailable
    }
  }

  function handleKeydown(e: KeyboardEvent) {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      execute();
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.currentTarget as HTMLTextAreaElement;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      code = code.slice(0, start) + '    ' + code.slice(end);
      queueMicrotask(() => {
        target.selectionStart = target.selectionEnd = start + 4;
      });
    }
  }
</script>

{#if config}
<div class="codelab" id={`codelab-${config.id}`}>
  <div class="codelab-header">
    <div class="codelab-title-group">
      <span class="codelab-title">{config.title}</span>
      <span class="codelab-ref">{config.scriptRef}</span>
    </div>

    <div class="codelab-controls">
      {#if hasChallenge}
        <div class="mode-switch" role="tablist" aria-label="Code mode">
          <button
            type="button"
            role="tab"
            id={`tab-explore-${config.id}`}
            aria-selected={mode === 'explore'}
            class:active={mode === 'explore'}
            onclick={() => switchMode('explore')}
          >
            Explore
          </button>
          <button
            type="button"
            role="tab"
            id={`tab-challenge-${config.id}`}
            aria-selected={mode === 'challenge'}
            class:active={mode === 'challenge'}
            onclick={() => switchMode('challenge')}
          >
            Your Turn
          </button>
        </div>
      {/if}

      <button
        type="button"
        class="btn-ghost"
        onclick={copyCode}
        title="Copy Python code"
      >
        {copied ? 'Copied' : 'Copy'}
      </button>

      <button
        type="button"
        class="btn-ghost"
        onclick={resetCode}
        title="Reset to original script"
      >
        Reset
      </button>

      {#if running}
        <button
          type="button"
          class="btn-stop"
          onclick={restartPythonWorker}
        >
          Stop
        </button>
      {:else}
        <button
          type="button"
          id={`run-${config.id}`}
          class="btn-run"
          onclick={execute}
        >
          {mode === 'challenge' ? 'Run & Check' : 'Run Python'}
        </button>
      {/if}
    </div>
  </div>

  {#if mode === 'challenge' && config.challengePrompt}
    <div class="challenge-banner">
      <span><strong>Your Turn:</strong> {config.challengePrompt}</span>
      <button type="button" class="btn-link" onclick={peekSolution}>
        Peek solution
      </button>
    </div>
  {/if}

  {#if activePresetHint}
    <div class="preset-banner">
      <span><strong>Experiment:</strong> {activePresetHint}</span>
      <button type="button" class="btn-link" onclick={resetCode}>Back to default</button>
    </div>
  {/if}

  <div class="editor-wrap">
    <textarea
      id={`editor-${config.id}`}
      class="code-editor"
      bind:value={code}
      rows={lineCount}
      spellcheck="false"
      autocapitalize="off"
      autocomplete="off"
      aria-label={`Python code editor for ${config.title}`}
      onkeydown={handleKeydown}
    ></textarea>
    <div class="editor-meta">
      <span class="runtime-pill" data-state={runtimeState.status}>
        <span class="status-dot"></span>
        {runtimeState.message}
      </span>
      <span class="shortcut-hint">Ctrl + Enter to run</span>
    </div>
  </div>

  {#if config.breakPresets && config.breakPresets.length > 0}
    <div class="break-row">
      <span class="break-label">Try breaking it:</span>
      <div class="break-chips">
        {#each config.breakPresets as preset, idx}
          <button
            type="button"
            id={`break-${config.id}-${idx}`}
            class="break-chip"
            onclick={() => applyPreset(preset.code, preset.hint)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    </div>
  {/if}

  {#if running}
    <div class="output-panel loading">
      <span class="spinner"></span>
      <span>{runtimeState.status === 'loading' ? runtimeState.message : 'Running Python...'}</span>
    </div>
  {:else if result}
    <div class="output-panel" class:error={!result.ok}>
      <div class="output-header">
        <span>{result.ok ? 'Output' : 'Python Error'}</span>
        {#if result.ok}
          <span class="elapsed">{result.elapsedMs} ms</span>
        {/if}
      </div>

      {#if result.checkPassed !== null}
        <div class="check-badge" class:passed={result.checkPassed} class:failed={!result.checkPassed}>
          {result.checkPassed ? '✓ Passed — ' : '✗ Not quite yet — '}{result.checkMessage}
        </div>
      {/if}

      {#if result.stdout}
        <pre class="stdout">{result.stdout}</pre>
      {/if}
      {#if result.stderr}
        <pre class="stderr">{result.stderr}</pre>
      {/if}
      {#if result.ok && !result.stdout && !result.stderr}
        <pre class="stdout muted">(Ran cleanly with no printed output)</pre>
      {/if}
    </div>
  {/if}
</div>
{/if}

<style>
  .codelab {
    margin: 1.5rem 0 2rem;
    border: 1px solid var(--border);
    border-radius: 12px;
    background: var(--surface);
    overflow: hidden;
    box-shadow: var(--shadow-sm);
  }

  .codelab-header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    padding: 0.7rem 1rem;
    background: var(--surface-subtle);
    border-bottom: 1px solid var(--border);
  }

  .codelab-title-group {
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
  }

  .codelab-title {
    font-size: 0.875rem;
    font-weight: 600;
    color: var(--text);
  }

  .codelab-ref {
    font-family: var(--font-mono);
    font-size: 0.75rem;
    color: var(--text-muted);
  }

  .codelab-controls {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.45rem;
  }

  .mode-switch {
    display: inline-flex;
    padding: 2px;
    border-radius: 8px;
    background: var(--bg);
    border: 1px solid var(--border);
  }

  .mode-switch button {
    border: none;
    background: transparent;
    color: var(--text-muted);
    font-size: 0.78rem;
    font-weight: 500;
    padding: 0.28rem 0.65rem;
    border-radius: 6px;
    cursor: pointer;
    transition: background 140ms ease, color 140ms ease;
  }

  .mode-switch button.active {
    background: var(--surface);
    color: var(--text);
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08);
  }

  .btn-ghost {
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text-muted);
    font-size: 0.78rem;
    font-weight: 500;
    padding: 0.34rem 0.65rem;
    border-radius: 7px;
    cursor: pointer;
    transition: color 140ms ease, border-color 140ms ease;
  }

  .btn-ghost:hover {
    color: var(--text);
    border-color: var(--border-strong);
  }

  .btn-run {
    border: none;
    background: var(--accent);
    color: #fff;
    font-size: 0.8rem;
    font-weight: 600;
    padding: 0.38rem 0.85rem;
    border-radius: 7px;
    cursor: pointer;
    transition: transform 100ms ease, filter 140ms ease;
  }

  .btn-run:hover {
    filter: brightness(1.06);
  }

  .btn-run:active {
    transform: translateY(1px);
  }

  .btn-stop {
    border: none;
    background: var(--var-loss);
    color: #fff;
    font-size: 0.8rem;
    font-weight: 600;
    padding: 0.38rem 0.85rem;
    border-radius: 7px;
    cursor: pointer;
  }

  .challenge-banner,
  .preset-banner {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    padding: 0.6rem 1rem;
    font-size: 0.85rem;
    border-bottom: 1px solid var(--border);
    background: var(--callout-bg);
    color: var(--text);
  }

  .btn-link {
    border: none;
    background: none;
    color: var(--accent);
    font-size: 0.82rem;
    font-weight: 600;
    cursor: pointer;
    text-decoration: underline;
    padding: 0;
  }

  .editor-wrap {
    position: relative;
    background: var(--code-bg);
  }

  .code-editor {
    display: block;
    width: 100%;
    padding: 1rem 1.1rem;
    margin: 0;
    border: none;
    outline: none;
    resize: vertical;
    background: transparent;
    color: var(--code-text);
    font-family: var(--font-mono);
    font-size: 0.84rem;
    line-height: 1.62;
    tab-size: 4;
    white-space: pre;
    overflow-x: auto;
  }

  .editor-meta {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.4rem 1rem;
    border-top: 1px solid var(--code-border);
    font-size: 0.74rem;
    color: var(--code-muted);
    font-family: var(--font-mono);
  }

  .runtime-pill {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
  }

  .status-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--code-muted);
  }

  .runtime-pill[data-state='ready'] .status-dot {
    background: var(--var-y);
  }

  .runtime-pill[data-state='loading'] .status-dot {
    background: var(--var-w);
  }

  .runtime-pill[data-state='error'] .status-dot {
    background: var(--var-loss);
  }

  .break-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
    padding: 0.65rem 1rem;
    background: var(--surface-subtle);
    border-top: 1px solid var(--border);
  }

  .break-label {
    font-size: 0.78rem;
    font-weight: 600;
    color: var(--text-muted);
  }

  .break-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
  }

  .break-chip {
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text);
    font-size: 0.78rem;
    padding: 0.28rem 0.65rem;
    border-radius: 999px;
    cursor: pointer;
    transition: border-color 140ms ease, background 140ms ease;
  }

  .break-chip:hover {
    border-color: var(--var-w);
    background: var(--callout-bg);
  }

  .output-panel {
    border-top: 1px solid var(--border);
    background: var(--surface);
    padding: 0.75rem 1rem;
  }

  .output-panel.loading {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    font-size: 0.85rem;
    color: var(--text-muted);
  }

  .spinner {
    width: 14px;
    height: 14px;
    border-radius: 50%;
    border: 2px solid var(--border);
    border-top-color: var(--accent);
    animation: spin 0.7s linear infinite;
  }

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }

  .output-header {
    display: flex;
    justify-content: space-between;
    font-size: 0.75rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--text-muted);
    margin-bottom: 0.45rem;
  }

  .elapsed {
    font-family: var(--font-mono);
    font-weight: 500;
    text-transform: none;
  }

  .check-badge {
    font-size: 0.83rem;
    font-weight: 600;
    padding: 0.45rem 0.7rem;
    border-radius: 7px;
    margin-bottom: 0.55rem;
  }

  .check-badge.passed {
    background: color-mix(in srgb, var(--var-y) 14%, transparent);
    color: var(--var-y);
  }

  .check-badge.failed {
    background: color-mix(in srgb, var(--var-loss) 12%, transparent);
    color: var(--var-loss);
  }

  .stdout,
  .stderr {
    margin: 0;
    font-family: var(--font-mono);
    font-size: 0.82rem;
    line-height: 1.55;
    white-space: pre-wrap;
    word-break: break-word;
  }

  .stdout {
    color: var(--text);
  }

  .stdout.muted {
    color: var(--text-muted);
    font-style: italic;
  }

  .stderr {
    color: var(--var-loss);
    margin-top: 0.4rem;
  }
</style>
