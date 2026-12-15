// Tiny zero-dependency reactive pub/sub store shared across all Astro Svelte 5 islands.

export type SideQuestId = 'activations' | 'losses' | 'calculus' | 'matrices';
export type PyodideStatus = 'idle' | 'loading' | 'ready' | 'error';
export type ThemeMode = 'light' | 'dark';

type Listener<T> = (value: T) => void;

function createStore<T>(initial: T) {
  let current = initial;
  const listeners = new Set<Listener<T>>();

  return {
    get(): T {
      return current;
    },
    set(next: T) {
      if (Object.is(current, next)) return;
      current = next;
      for (const fn of listeners) fn(current);
    },
    subscribe(fn: Listener<T>): () => void {
      listeners.add(fn);
      fn(current);
      return () => {
        listeners.delete(fn);
      };
    },
  };
}

export const activeSideQuest = createStore<SideQuestId | null>(null);
export const pyodideStatus = createStore<{ status: PyodideStatus; message: string }>({
  status: 'idle',
  message: 'Python loads on first Run',
});
export const activeMilestone = createStore<string>('atom');
export const themeMode = createStore<ThemeMode>('light');

export function openSideQuest(id: SideQuestId) {
  activeSideQuest.set(id);
}

export function closeSideQuest() {
  activeSideQuest.set(null);
}

export function applyTheme(mode: ThemeMode) {
  themeMode.set(mode);
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.theme = mode;
    try {
      localStorage.setItem('neumathon-theme', mode);
    } catch {
      // ignore storage errors in restricted contexts
    }
  }
}

export function toggleTheme() {
  applyTheme(themeMode.get() === 'dark' ? 'light' : 'dark');
}
