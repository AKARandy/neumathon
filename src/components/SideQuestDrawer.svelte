<script lang="ts">
  import { SIDE_QUESTS } from '../data/sideQuests';
  import { activeSideQuest, closeSideQuest, openSideQuest, type SideQuestId } from '../lib/stores';

  let currentId = $state<SideQuestId | null>(null);

  $effect(() => {
    const unsub = activeSideQuest.subscribe((val) => {
      currentId = val;
    });
    return unsub;
  });

  const quest = $derived(currentId ? SIDE_QUESTS[currentId] : null);
  const questIds: SideQuestId[] = ['calculus', 'activations', 'losses', 'matrices'];

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape' && currentId) {
      closeSideQuest();
    }
  }
</script>

<svelte:window onkeydown={handleKeydown} />

{#if quest}
  <div class="drawer-backdrop" role="presentation" onclick={closeSideQuest}></div>
  <aside
    class="drawer"
    id="sidequest-drawer"
    role="dialog"
    aria-modal="true"
    aria-label={quest.title}
  >
    <div class="drawer-top">
      <div class="drawer-nav">
        {#each questIds as qid}
          <button
            type="button"
            class="drawer-tab"
            class:active={qid === currentId}
            onclick={() => openSideQuest(qid)}
          >
            {SIDE_QUESTS[qid].badge.replace('Side Quest ', 'SQ ')}
          </button>
        {/each}
      </div>
      <button
        type="button"
        id="close-sidequest-drawer"
        class="close-btn"
        onclick={closeSideQuest}
        aria-label="Close Side Quest"
      >
        ✕
      </button>
    </div>

    <div class="drawer-body">
      <p class="drawer-kicker">{quest.badge} · {quest.readTime} optional detour</p>
      <h2 class="drawer-title">{quest.title}</h2>
      <p class="drawer-subtitle">{quest.subtitle}</p>

      <div class="tldr-box">
        <strong>TL;DR:</strong> {quest.tldr}
      </div>

      {#each quest.sections as section}
        <section class="drawer-section">
          <h3>{section.heading}</h3>
          <p>{section.body}</p>
          {#if section.formula}
            <div class="drawer-formula">{section.formula}</div>
          {/if}
          {#if section.code}
            <pre class="drawer-code"><code>{section.code}</code></pre>
          {/if}
        </section>
      {/each}

      <button type="button" class="back-core-btn" onclick={closeSideQuest}>
        ← Back to the Core Path (same spot)
      </button>
    </div>
  </aside>
{/if}

<style>
  .drawer-backdrop {
    position: fixed;
    inset: 0;
    background: rgba(15, 20, 30, 0.45);
    backdrop-filter: blur(2px);
    z-index: 90;
  }

  .drawer {
    position: fixed;
    top: 0;
    right: 0;
    bottom: 0;
    width: min(520px, 94vw);
    background: var(--surface);
    border-left: 1px solid var(--border);
    box-shadow: -12px 0 36px rgba(0, 0, 0, 0.16);
    z-index: 100;
    display: flex;
    flex-direction: column;
    animation: slideIn 180ms cubic-bezier(0.2, 0.9, 0.25, 1);
  }

  @keyframes slideIn {
    from {
      transform: translateX(28px);
      opacity: 0;
    }
    to {
      transform: translateX(0);
      opacity: 1;
    }
  }

  .drawer-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.85rem 1.15rem;
    border-bottom: 1px solid var(--border);
    background: var(--surface-subtle);
  }

  .drawer-nav {
    display: flex;
    gap: 0.35rem;
  }

  .drawer-tab {
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text-muted);
    font-family: var(--font-mono);
    font-size: 0.74rem;
    font-weight: 600;
    padding: 0.25rem 0.55rem;
    border-radius: 6px;
    cursor: pointer;
  }

  .drawer-tab.active {
    background: var(--var-b);
    border-color: var(--var-b);
    color: #fff;
  }

  .close-btn {
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text);
    width: 32px;
    height: 32px;
    border-radius: 8px;
    cursor: pointer;
    font-size: 0.9rem;
  }

  .drawer-body {
    padding: 1.4rem 1.5rem 2.5rem;
    overflow-y: auto;
    flex: 1;
  }

  .drawer-kicker {
    font-family: var(--font-mono);
    font-size: 0.74rem;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--var-b);
    font-weight: 600;
    margin: 0 0 0.35rem;
  }

  .drawer-title {
    font-family: var(--font-display);
    font-size: 1.55rem;
    letter-spacing: -0.02em;
    margin: 0 0 0.5rem;
    color: var(--text);
  }

  .drawer-subtitle {
    margin: 0 0 1.2rem;
    color: var(--text-muted);
    font-size: 0.96rem;
    line-height: 1.55;
  }

  .tldr-box {
    padding: 0.85rem 1rem;
    border-radius: 9px;
    background: var(--callout-bg);
    border: 1px solid var(--border);
    font-size: 0.9rem;
    line-height: 1.6;
    margin-bottom: 1.4rem;
  }

  .drawer-section {
    margin-bottom: 1.35rem;
  }

  .drawer-section h3 {
    font-size: 1rem;
    margin: 0 0 0.4rem;
    color: var(--text);
  }

  .drawer-section p {
    margin: 0 0 0.6rem;
    font-size: 0.92rem;
    line-height: 1.65;
    color: var(--text-muted);
  }

  .drawer-formula {
    font-family: var(--font-mono);
    font-size: 0.82rem;
    padding: 0.65rem 0.85rem;
    background: var(--surface-subtle);
    border: 1px solid var(--border);
    border-radius: 8px;
    color: var(--text);
    overflow-x: auto;
    margin-bottom: 0.55rem;
  }

  .drawer-code {
    margin: 0;
    padding: 0.75rem 0.9rem;
    border-radius: 8px;
    background: var(--code-bg);
    color: var(--code-text);
    font-family: var(--font-mono);
    font-size: 0.8rem;
    line-height: 1.55;
    overflow-x: auto;
  }

  .back-core-btn {
    width: 100%;
    margin-top: 1rem;
    padding: 0.7rem 1rem;
    border: 1px solid var(--border-strong);
    border-radius: 9px;
    background: var(--surface-subtle);
    color: var(--text);
    font-size: 0.88rem;
    font-weight: 600;
    cursor: pointer;
  }

  .back-core-btn:hover {
    background: var(--callout-bg);
  }
</style>
