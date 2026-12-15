<script lang="ts">
  import { highlightRolePython } from '../lib/highlighter';

  interface Props {
    value: string;
    placeholder?: string;
    onChange?: (next: string) => void;
    onRun?: () => void;
  }

  let { value = '', placeholder = '', onChange, onRun }: Props = $props();

  let textareaEl: HTMLTextAreaElement | undefined = $state();
  let highlightEl: HTMLPreElement | undefined = $state();
  let gutterEl: HTMLDivElement | undefined = $state();
  let activeLine = $state(1);

  const lines = $derived(Math.max(1, value.split('\n').length));
  const lineNumbers = $derived(Array.from({ length: lines }, (_, i) => i + 1));
  const highlightedHtml = $derived(highlightRolePython(value));

  function syncScroll() {
    if (!textareaEl) return;
    if (highlightEl) {
      highlightEl.scrollTop = textareaEl.scrollTop;
      highlightEl.scrollLeft = textareaEl.scrollLeft;
    }
    if (gutterEl) {
      gutterEl.scrollTop = textareaEl.scrollTop;
    }
  }

  function updateCursorLine() {
    if (!textareaEl) return;
    const pos = textareaEl.selectionStart ?? 0;
    const slice = value.slice(0, pos);
    activeLine = slice.split('\n').length;
  }

  function handleInput(e: Event) {
    const target = e.currentTarget as HTMLTextAreaElement;
    onChange?.(target.value);
    updateCursorLine();
  }

  function handleKeydown(e: KeyboardEvent) {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      onRun?.();
      return;
    }
    if (e.key === 'Tab' && textareaEl) {
      e.preventDefault();
      const start = textareaEl.selectionStart;
      const end = textareaEl.selectionEnd;
      const next = value.slice(0, start) + '    ' + value.slice(end);
      onChange?.(next);
      queueMicrotask(() => {
        if (textareaEl) {
          textareaEl.selectionStart = textareaEl.selectionEnd = start + 4;
          updateCursorLine();
        }
      });
    }
  }
</script>

<div class="pc-editor-wrap">
  <div bind:this={gutterEl} class="pc-gutter" aria-hidden="true">
    {#each lineNumbers as num}
      <div class="pc-gutter-num" class:active={num === activeLine}>{num}</div>
    {/each}
  </div>

  <div class="pc-code-area">
    <div
      class="pc-active-line"
      style={`transform: translateY(${(activeLine - 1) * 22.4}px);`}
      aria-hidden="true"
    ></div>

    <pre bind:this={highlightEl} class="pc-highlight" aria-hidden="true"><code>{@html highlightedHtml}</code></pre>

    {#if !value}
      <div class="pc-placeholder" aria-hidden="true">{placeholder}</div>
    {/if}

    <textarea
      bind:this={textareaEl}
      value={value}
      id="code-editor-input"
      class="pc-textarea"
      spellcheck="false"
      autocapitalize="off"
      autocomplete="off"
      wrap="off"
      aria-label="Python code editor"
      oninput={handleInput}
      onscroll={syncScroll}
      onkeydown={handleKeydown}
      onclick={updateCursorLine}
      onkeyup={updateCursorLine}
    ></textarea>
  </div>
</div>

<style>
  .pc-editor-wrap {
    position: relative;
    display: grid;
    grid-template-columns: 44px 1fr;
    flex: 1;
    min-height: 210px;
    background: var(--pc-editor);
    overflow: hidden;
    font-family: var(--font-mono);
    font-size: 13.5px;
    line-height: 22.4px;
  }

  .pc-gutter {
    background: var(--pc-editor);
    border-right: 1px solid var(--pc-border-subtle);
    padding: 12px 0;
    overflow: hidden;
    user-select: none;
    text-align: right;
  }

  .pc-gutter-num {
    padding-right: 10px;
    height: 22.4px;
    line-height: 22.4px;
    font-size: 12px;
    color: var(--pc-gutter);
  }

  .pc-gutter-num.active {
    color: var(--pc-text);
  }

  .pc-code-area {
    position: relative;
    overflow: hidden;
    min-width: 0;
  }

  .pc-active-line {
    position: absolute;
    left: 0;
    right: 0;
    top: 12px;
    height: 22.4px;
    background: var(--pc-active-line);
    pointer-events: none;
    z-index: 0;
  }

  .pc-highlight,
  .pc-textarea,
  .pc-placeholder {
    position: absolute;
    inset: 0;
    margin: 0;
    padding: 12px 14px;
    font-family: var(--font-mono);
    font-size: 13.5px;
    line-height: 22.4px;
    letter-spacing: 0;
    tab-size: 4;
    white-space: pre;
    box-sizing: border-box;
    border: 0;
  }

  .pc-highlight {
    z-index: 1;
    overflow: hidden;
    pointer-events: none;
    color: var(--pc-text);
    background: transparent;
  }

  .pc-highlight code {
    font-family: inherit;
    font-size: inherit;
    line-height: inherit;
  }

  .pc-placeholder {
    z-index: 1;
    color: var(--pc-comment);
    font-style: italic;
    pointer-events: none;
    overflow: hidden;
  }

  .pc-textarea {
    z-index: 2;
    width: 100%;
    height: 100%;
    resize: none;
    outline: none;
    overflow: auto;
    background: transparent;
    color: transparent;
    caret-color: var(--pc-text);
  }

  .pc-textarea::selection {
    background: rgba(86, 168, 245, 0.25);
  }
</style>
