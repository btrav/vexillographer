import { create } from 'zustand';
import type { CardId } from './cards';

const KEY = 'vexillographer:notes';
/** A quick run through the layouts should not deal out a card per click. */
const PAUSE_MS = 6000;

interface Saved {
  off: boolean;
  seen: CardId[];
}

function read(): Saved {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Saved> | null;
    return { off: saved?.off === true, seen: Array.isArray(saved?.seen) ? saved.seen : [] };
  } catch {
    return { off: false, seen: [] };
  }
}
function save({ off, seen }: Saved): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ off, seen }));
  } catch {
    // Storage can be blocked. Cards may then come up again on the next visit.
  }
}

interface LearnState extends Saved {
  card: CardId | null;
  dismiss(): void;
  /** Turning the cards back on starts them over. */
  setOff(off: boolean): void;
  offer(subjects: readonly CardId[]): void;
}

let last = -Infinity;

export const useLearn = create<LearnState>()((set, get) => ({
  ...read(),
  card: null,
  dismiss: () => set({ card: null }),
  setOff(off) {
    last = -Infinity;
    const next = { off, seen: [] };
    save(next);
    set({ ...next, card: null });
  },
  offer(subjects) {
    const { off, seen } = get();
    const card = subjects.find((id) => !seen.includes(id));
    if (off || !card || Date.now() - last < PAUSE_MS) return;
    last = Date.now();
    const next = { off, seen: [...seen, card] };
    save(next);
    set({ ...next, card });
  },
}));
