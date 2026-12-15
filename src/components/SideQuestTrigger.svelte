<script lang="ts">
  import { SIDE_QUESTS } from '../data/sideQuests';
  import { openSideQuest, type SideQuestId } from '../lib/stores';

  interface Props {
    questId: SideQuestId;
    label?: string;
    suffix?: string;
  }

  let { questId, label, suffix }: Props = $props();
  const quest = $derived(SIDE_QUESTS[questId]);
  const btnId = $derived(suffix ? `open-sidequest-${questId}-${suffix}` : `open-sidequest-${questId}`);
</script>

{#if quest}
<aside class="sq-trigger">
  <div class="sq-trigger-text">
    <span class="sq-tag">{quest.badge} · Optional ({quest.readTime})</span>
    <span class="sq-title">{label || quest.title}</span>
  </div>
  <button
    type="button"
    id={btnId}
    class="sq-btn"
    onclick={() => openSideQuest(quest.id)}
  >
    Open Side Quest →
  </button>
</aside>
{/if}

<style>
  .sq-trigger {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    margin: 1.25rem 0 1.75rem;
    padding: 0.85rem 1.05rem;
    border: 1px dashed var(--border-strong);
    border-radius: 10px;
    background: var(--surface-subtle);
  }

  .sq-trigger-text {
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
  }

  .sq-tag {
    font-family: var(--font-mono);
    font-size: 0.72rem;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--var-b);
    font-weight: 600;
  }

  .sq-title {
    font-size: 0.93rem;
    font-weight: 600;
    color: var(--text);
  }

  .sq-btn {
    border: 1px solid var(--border-strong);
    background: var(--surface);
    color: var(--text);
    font-size: 0.82rem;
    font-weight: 600;
    padding: 0.45rem 0.85rem;
    border-radius: 8px;
    cursor: pointer;
    transition: background 140ms ease, transform 120ms ease;
    white-space: nowrap;
  }

  .sq-btn:hover {
    background: var(--callout-bg);
    transform: translateX(1px);
  }
</style>
