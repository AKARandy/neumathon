<script lang="ts">
  import { applyTheme, themeMode, toggleTheme, type ThemeMode } from '../lib/stores';

  let mode = $state<ThemeMode>('light');

  $effect(() => {
    const initial = (document.documentElement.dataset.theme as ThemeMode) || 'light';
    applyTheme(initial);
    const unsub = themeMode.subscribe((val) => {
      mode = val;
    });
    return unsub;
  });
</script>

<button
  type="button"
  id="theme-toggle"
  class="theme-btn"
  onclick={toggleTheme}
  aria-label={mode === 'dark' ? 'Switch to light paper theme' : 'Switch to dark ink theme'}
  title={mode === 'dark' ? 'Light paper mode' : 'Dark ink mode'}
>
  <span class="icon" aria-hidden="true">{mode === 'dark' ? '☀' : '☾'}</span>
  <span class="label">{mode === 'dark' ? 'Light' : 'Dark'}</span>
</button>

<style>
  .theme-btn {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    border: 1px solid var(--border);
    background: var(--surface);
    color: var(--text);
    font-size: 0.8rem;
    font-weight: 600;
    padding: 0.38rem 0.75rem;
    border-radius: 999px;
    cursor: pointer;
    transition: border-color 140ms ease, background 140ms ease;
  }

  .theme-btn:hover {
    border-color: var(--border-strong);
    background: var(--surface-subtle);
  }

  .icon {
    font-size: 0.9rem;
    line-height: 1;
  }
</style>
