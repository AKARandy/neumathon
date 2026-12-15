<script lang="ts">
  export interface Milestone {
    id: string;
    num: string;
    label: string;
    mins: string;
  }

  const MILESTONES: Milestone[] = [
    { id: 'one-neuron', num: '01', label: '1 Neuron', mins: '3m' },
    { id: 'random-nudge', num: '02', label: 'Random Nudge', mins: '3m' },
    { id: 'why-backprop', num: '03', label: 'Why Backprop?', mins: '5m' },
    { id: 'relu-and-bias', num: '04', label: 'ReLU & Bias', mins: '5m' },
    { id: 'more-neurons', num: '05', label: 'Neurons & Layers', mins: '4m' },
    { id: 'why-matrices', num: '06', label: 'Why Matrices?', mins: '4m' },
    { id: 'working-mlp', num: '07', label: 'Working MLP', mins: '6m' },
  ];

  let currentId = $state('one-neuron');
  let progressPct = $state(0);

  $effect(() => {
    const sections = MILESTONES.map((m) => document.getElementById(m.id)).filter(
      (el): el is HTMLElement => Boolean(el)
    );

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            currentId = entry.target.id;
          }
        }
      },
      { rootMargin: '-20% 0px -65% 0px', threshold: 0 }
    );

    for (const s of sections) observer.observe(s);

    const onScroll = () => {
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      progressPct = Math.min(100, Math.max(0, (window.scrollY / maxScroll) * 100));
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
    };
  });
</script>

<div class="top-progress" aria-hidden="true">
  <div class="top-progress-fill" style={`width: ${progressPct}%`}></div>
</div>

<nav class="milestone-rail" aria-label="Core Path progress">
  <div class="rail-heading">Core Path · ~30m</div>
  <ul>
    {#each MILESTONES as item}
      <li>
        <a
          href={`#${item.id}`}
          class="rail-link"
          class:active={currentId === item.id}
        >
          <span class="rail-num">{item.num}</span>
          <span class="rail-label">{item.label}</span>
          <span class="rail-min">{item.mins}</span>
        </a>
      </li>
    {/each}
  </ul>
</nav>

<style>
  .top-progress {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    height: 3px;
    background: transparent;
    z-index: 80;
    pointer-events: none;
  }

  .top-progress-fill {
    height: 100%;
    background: var(--accent);
    transition: width 80ms linear;
  }

  .milestone-rail {
    position: fixed;
    top: 5.5rem;
    left: max(1rem, calc((100vw - 760px) / 2 - 220px));
    width: 186px;
    display: none;
    z-index: 30;
  }

  @media (min-width: 1220px) {
    .milestone-rail {
      display: block;
    }
  }

  .rail-heading {
    font-family: var(--font-mono);
    font-size: 0.7rem;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--text-muted);
    margin-bottom: 0.65rem;
    padding-left: 0.55rem;
  }

  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 0.18rem;
  }

  .rail-link {
    display: grid;
    grid-template-columns: 22px 1fr auto;
    align-items: center;
    gap: 0.35rem;
    padding: 0.38rem 0.55rem;
    border-radius: 7px;
    text-decoration: none;
    color: var(--text-muted);
    font-size: 0.8rem;
    transition: background 140ms ease, color 140ms ease;
  }

  .rail-link:hover {
    color: var(--text);
    background: var(--surface-subtle);
  }

  .rail-link.active {
    color: var(--text);
    font-weight: 600;
    background: var(--surface);
    box-shadow: var(--shadow-xs);
  }

  .rail-num {
    font-family: var(--font-mono);
    font-size: 0.72rem;
    color: var(--text-muted);
  }

  .rail-link.active .rail-num {
    color: var(--accent);
  }

  .rail-min {
    font-family: var(--font-mono);
    font-size: 0.68rem;
    color: var(--text-muted);
  }
</style>
