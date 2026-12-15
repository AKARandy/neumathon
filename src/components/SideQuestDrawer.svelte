<script lang="ts">
  import { SIDE_QUESTS, type SideQuestId } from '../data/sideQuests';
  import { renderDisplayMath, renderMathText } from '../lib/mathRender';

  interface Props {
    open: boolean;
    activeId: SideQuestId;
    onSelect: (id: SideQuestId) => void;
    onClose: () => void;
  }

  let { open, activeId, onSelect, onClose }: Props = $props();

  const questIds: SideQuestId[] = ['calculus', 'activations', 'losses', 'matrices'];
  const quest = $derived(SIDE_QUESTS[activeId]);

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape' && open) onClose();
  }
</script>

<svelte:window onkeydown={handleKeydown} />

{#if open}
  <div class="sq-backdrop" role="presentation" onclick={onClose}></div>
  <div id="sidequest-drawer" class="sq-drawer" role="dialog" aria-modal="true" aria-label={quest.title}>
    <div class="sq-top">
      <div class="sq-tabs">
        {#each questIds as qid}
          <button
            type="button"
            class="sq-tab"
            class:active={qid === activeId}
            onclick={() => onSelect(qid)}
          >
            {SIDE_QUESTS[qid].badge}
          </button>
        {/each}
      </div>
      <button id="close-sidequest-drawer" type="button" class="sq-close" onclick={onClose} aria-label="Close Side Quests">
        ✕
      </button>
    </div>

    <div class="sq-body">
      <h2 class="sq-title">{quest.title}</h2>
      <div class="sq-tldr">
        <strong>TL;DR:</strong> {@html renderMathText(quest.tldr)}
      </div>

      {#each quest.sections as sec}
        <div class="sq-sec">
          <h3>{sec.heading}</h3>
          <p>{@html renderMathText(sec.body)}</p>
          {#if sec.formula}
            <div class="sq-formula">{@html renderDisplayMath(sec.formula)}</div>
          {/if}
          {#if sec.code}
            <pre class="sq-code"><code>{sec.code}</code></pre>
          {/if}
        </div>
      {/each}
    </div>
  </div>
{/if}

<style>
  .sq-backdrop {
    position: fixed;
    inset: 0;
    background: rgba(12, 13, 16, 0.6);
    z-index: 90;
  }

  .sq-drawer {
    position: fixed;
    top: 0;
    right: 0;
    bottom: 0;
    width: min(490px, 94vw);
    background: var(--pc-chrome);
    border-left: 1px solid var(--pc-border);
    z-index: 100;
    display: flex;
    flex-direction: column;
  }

  .sq-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 10px 12px;
    border-bottom: 1px solid var(--pc-border);
    background: var(--pc-editor);
  }

  .sq-tabs {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
  }

  .sq-tab {
    border: 1px solid var(--pc-border);
    background: var(--pc-chrome);
    color: var(--pc-muted);
    font-family: var(--font-mono);
    font-size: 12px;
    padding: 4px 8px;
    border-radius: 5px;
    cursor: pointer;
  }

  .sq-tab.active {
    background: var(--pc-hover);
    color: var(--pc-text);
    border-color: var(--tok-bias-c);
  }

  .sq-close {
    border: 1px solid var(--pc-border);
    background: var(--pc-chrome);
    color: var(--pc-text);
    width: 28px;
    height: 28px;
    border-radius: 5px;
    cursor: pointer;
    flex-shrink: 0;
  }

  .sq-body {
    padding: 16px;
    overflow-y: auto;
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  .sq-title {
    margin: 0;
    font-size: 17px;
    font-weight: 700;
    color: var(--pc-text);
  }

  .sq-tldr {
    padding: 10px 12px;
    border-radius: 6px;
    background: var(--pc-editor);
    border: 1px solid var(--pc-border);
    font-size: 13px;
    line-height: 1.55;
    color: var(--pc-text);
  }

  .sq-sec h3 {
    margin: 0 0 4px;
    font-size: 13.5px;
    font-weight: 600;
    color: var(--pc-text);
  }

  .sq-sec p {
    margin: 0 0 8px;
    font-size: 13px;
    line-height: 1.55;
    color: var(--pc-muted);
  }

  .sq-formula {
    padding: 8px 10px;
    border-radius: 5px;
    background: var(--pc-canvas);
    border: 1px solid var(--pc-border);
    color: var(--pc-text);
    margin-bottom: 6px;
    overflow-x: auto;
  }

  .sq-code {
    margin: 0;
    padding: 9px 10px;
    border-radius: 5px;
    background: var(--pc-editor);
    border: 1px solid var(--pc-border);
    font-family: var(--font-mono);
    font-size: 12px;
    line-height: 1.5;
    color: var(--pc-text);
    overflow-x: auto;
  }
</style>
