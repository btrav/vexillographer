import { createFromLayout, listParts, type FlagDoc, type LayoutId } from '@flag-maker/flag-core';
import { create } from 'zustand';
import { layoutColors, ownerId, surprise, switchLayout } from './lib/editing';

export type View = 'flat' | 'waving' | 'no-wind' | 'measurements';
export type Tab = 'similar' | 'tips' | 'about';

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
  /** Message in the strip. Empty shows the start prompt. Cleared by the next change to the flag. */
  status: string;
  /** Owner ids (see `ownerId`) of parts protected from clicks on the flag and from edits. */
  locked: readonly string[];
  past: readonly FlagDoc[];
  future: readonly FlagDoc[];

  /** Replace the document. The only way to change the flag; adds an undo step. */
  setDoc(doc: FlagDoc, options?: SetDocOptions): void;
  select(layerId: string): void;
  undo(): void;
  redo(): void;
  setStatus(text: string): void;
  setDry(dry: boolean): void;
  setView(view: View): void;
  setTab(tab: Tab): void;
  toggleLock(layerId: string): void;
  /** Switch layout and keep colors, name, ratio and added symbols. */
  pickLayout(id: LayoutId): void;
  surprise(): void;
}

export const BURST_MS = 1500;
const HISTORY = 200;
const VOICE_KEY = 'flag-maker:voice';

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
    return { doc, selectedLayerId, locked: get().locked.filter((id) => owners.has(id)), status: '' };
  };

  return {
    doc: openingFlag(),
    selectedLayerId: 'field.0',
    dry: readDry(),
    view: 'flat',
    tab: 'similar',
    status: '',
    locked: [],
    past: [],
    future: [],

    setDoc(doc, { coalesceKey, select } = {}) {
      const s = get();
      if (doc === s.doc) return;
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
    setStatus: (status) => set({ status }),
    setDry(dry) {
      saveDry(dry);
      set({ dry, status: '' });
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
    surprise() {
      const { doc, dry, setDoc } = get();
      colorMemory = [];
      set({ locked: [] });
      setDoc(surprise(doc), { select: 'field.0' });
      set({ status: `${dry ? 'A flag nobody asked for.' : 'Here is a random flag.'} Change anything you like.` });
    },
  };
});
