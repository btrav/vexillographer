import { create } from 'zustand';
import { useEditor } from '../../store';
import { CARDS, subjectsOf, type CardId } from './cards';

const KEY = 'flag-maker:notes';
/** A quick run through the layouts should not deal out a card per click. */
const PAUSE_MS = 6000;

interface Saved {
  off: boolean;
  seen: CardId[];
}

function read(): Saved {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Saved> | null;
    const seen = Array.isArray(saved?.seen) ? saved.seen.filter((id) => Object.hasOwn(CARDS, id)) : [];
    return { off: saved?.off === true, seen };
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

/** Watch the editor for subjects. Undo, redo and opening a link are not the visitor using something new. */
export function watchSubjects(): () => void {
  return useEditor.subscribe((s, before) => {
    const edited = s.doc !== before.doc;
    if (edited ? s.past.length === 0 || s.past === before.past || s.future.length > 0 : s.selectedLayerId === before.selectedLayerId) return;
    useLearn.getState().offer(subjectsOf(before, s));
  });
}
