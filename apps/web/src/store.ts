import { checkCharges, checkDesign, createFromLayout, listParts, type FlagDoc, type LayoutId } from '@vexillographer/flag-core';
import { create } from 'zustand';
import { loadTwinCheck, readyTwinCheck } from './features/similarity/load';
import { layoutColors, ownerId, surprise, switchLayout } from './lib/editing';

export type View = 'flat' | 'waving' | 'no-wind' | 'measurements';
export type Tab = 'similar' | 'tips' | 'about';

export type Dialog = 'share' | 'mashup';

/** A message for the strip under the header: a plain fact, and a joke that only the dry voice adds. */
export interface Status {
  fact: string;
  dryLine?: string;
}
/** How the visitor got here, until they change something. */
export type Arrival = { kind: 'shared' } | { kind: 'broken'; reason: string } | { kind: 'unread' };

export interface SetDocOptions {
  /**
   * Edits in a row with the same key become one undo step, as long as they follow each other within
   * BURST_MS. A key that starts with "drag:" has no time limit; use a fresh one for each drag.
   */
  coalesceKey?: string;
  /** Select this part afterwards. Without it, the selection stays if the part still exists. */
  select?: string;
}

export interface EditorState {
  doc: FlagDoc;
  /** Always a layer id that exists in `doc`. */
  selectedLayerId: string;
  /** Dry voice (true) or Plain (false). Remembered in localStorage. */
  dry: boolean;
  view: View;
  tab: Tab;
  /** Message in the strip. Null shows the start prompt. Cleared by the next change to the flag. */
  status: Status | null;
  dialog: Dialog | null;
  arrival: Arrival | null;
  /** The design matches the blocklist: no share picture and no jokes. Kept up to date by `watchDesign`. */
  blocked: boolean;
  /** Owner ids (see `ownerId`) of parts protected from clicks on the flag and from edits. */
  locked: readonly string[];
  /** A random flag has been asked for, and the real flags it must not match are still on their way. */
  surprising: boolean;
  past: readonly FlagDoc[];
  future: readonly FlagDoc[];

  /** Replace the document. The only way to change the flag; adds an undo step. Refuses too many symbols. */
  setDoc(doc: FlagDoc, options?: SetDocOptions): void;
  /** Start over from another flag, without history. */
  load(doc: FlagDoc, arrival?: Arrival | null, status?: Status | null): void;
  select(layerId: string): void;
  undo(): void;
  redo(): void;
  setStatus(fact: string, dryLine?: string): void;
  setDialog(dialog: Dialog | null): void;
  setDry(dry: boolean): void;
  setView(view: View): void;
  setTab(tab: Tab): void;
  toggleLock(layerId: string): void;
  /** Switch layout and keep colors, name, ratio and added symbols. */
  pickLayout(id: LayoutId): void;
  /** A random flag that is no twin of a real one. Settled when it is on show: at once, if the real flags are here. */
  surprise(): Promise<void>;
}

export const BURST_MS = 1500;
const HISTORY = 200;
const VOICE_KEY = 'vexillographer:voice';

const readDry = (): boolean => {
  try {
    return localStorage.getItem(VOICE_KEY) !== 'plain';
  } catch {
    return true;
  }
};
const saveDry = (dry: boolean) => {
  try {
    localStorage.setItem(VOICE_KEY, dry ? 'dry' : 'plain');
  } catch {
    // Storage can be blocked. The choice then lasts for this visit only.
  }
};

/** Blue, yellow, red. Taken, twice. */
export const openingFlag = (): FlagDoc => createFromLayout('vertical-triband');

/** Last edit that a following one may merge with, and colors of parts the current layout has no room for. */
let burst: { key: string; at: number } | null = null;
let colorMemory: string[] = [];

export const useEditor = create<EditorState>()((set, get) => {
  /** State that depends on which parts exist. */
  const settle = (doc: FlagDoc, wanted: string) => {
    const ids = listParts(doc).map((p) => p.layerId);
    const owners = new Set(ids.map(ownerId));
    const selectedLayerId = [wanted, ownerId(wanted)].find((id) => ids.includes(id)) ?? ids[0]!;
    return { doc, selectedLayerId, locked: get().locked.filter((id) => owners.has(id)), status: null, arrival: null };
  };

  return {
    doc: openingFlag(),
    selectedLayerId: 'field.0',
    dry: readDry(),
    view: 'flat',
    tab: 'similar',
    status: null,
    dialog: null,
    arrival: null,
    blocked: false,
    locked: [],
    surprising: false,
    past: [],
    future: [],

    setDoc(doc, { coalesceKey, select } = {}) {
      const s = get();
      if (doc === s.doc) return;
      if (!checkCharges(doc).ok) {
        set({ status: { fact: 'A flag holds up to 100 symbols in 16 groups. Remove some to add more.' } });
        return;
      }
      const now = Date.now();
      const merge =
        coalesceKey !== undefined && burst?.key === coalesceKey && (coalesceKey.startsWith('drag:') || now - burst.at < BURST_MS);
      burst = coalesceKey === undefined ? null : { key: coalesceKey, at: now };
      set({
        ...settle(doc, select ?? s.selectedLayerId),
        past: merge ? s.past : [...s.past.slice(1 - HISTORY), s.doc],
        future: [],
      });
    },
    load(doc, arrival = null, status = null) {
      burst = null;
      colorMemory = [];
      set({ ...settle(doc, 'field.0'), locked: [], past: [], future: [], blocked: checkDesign(doc).blocked, arrival, status });
    },
    select(layerId) {
      burst = null;
      if (listParts(get().doc).some((p) => p.layerId === layerId)) set({ selectedLayerId: layerId });
    },
    undo() {
      const { past, future, doc, selectedLayerId } = get();
      const previous = past.at(-1);
      if (!previous) return;
      burst = null;
      set({ ...settle(previous, selectedLayerId), past: past.slice(0, -1), future: [doc, ...future] });
    },
    redo() {
      const { past, future, doc, selectedLayerId } = get();
      const [next, ...rest] = future;
      if (!next) return;
      burst = null;
      set({ ...settle(next, selectedLayerId), past: [...past, doc], future: rest });
    },
    setStatus: (fact, dryLine) => set({ status: dryLine ? { fact, dryLine } : { fact } }),
    setDialog: (dialog) => set({ dialog }),
    setDry(dry) {
      saveDry(dry);
      set({ dry });
    },
    setView: (view) => set({ view }),
    setTab: (tab) => set({ tab }),
    toggleLock(layerId) {
      const id = ownerId(layerId);
      const { locked } = get();
      set({ locked: locked.includes(id) ? locked.filter((x) => x !== id) : [...locked, id] });
    },
    pickLayout(id) {
      const { doc, setDoc } = get();
      const colors = layoutColors(doc);
      colorMemory = [...colors, ...colorMemory.slice(colors.length)];
      set({ locked: [] });
      setDoc(switchLayout(doc, id, colorMemory), { select: 'field.0' });
    },
    async surprise() {
      if (get().surprising) return;
      let isTwin = readyTwinCheck();
      if (!isTwin) {
        set({ surprising: true });
        isTwin = await loadTwinCheck();
      }
      const { doc, setDoc, setStatus } = get();
      colorMemory = [];
      set({ locked: [], surprising: false });
      setDoc(surprise(doc, isTwin), { select: 'field.0' });
      setStatus('Here is a random flag. Change anything you like.', 'Nobody asked for it.');
    },
  };
});

/** Whether to show jokes right now: the visitor's choice, unless the design is blocked. */
export const useDry = (): boolean => useEditor((s) => s.dry && !s.blocked);

/** Shorter than the wait before a new verdict, so that a joke never appears under a blocked design. */
const CHECK_MS = 120;

/** Keep `blocked` in step with the flag. Returns a function that stops. */
export function watchDesign(): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const stop = useEditor.subscribe((s, before) => {
    if (s.doc === before.doc) return;
    clearTimeout(timer);
    timer = setTimeout(() => {
      const { blocked } = checkDesign(useEditor.getState().doc);
      if (blocked !== useEditor.getState().blocked) useEditor.setState({ blocked });
    }, CHECK_MS);
  });
  return () => {
    clearTimeout(timer);
    stop();
  };
}
