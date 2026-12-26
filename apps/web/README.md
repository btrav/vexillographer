# @flag-maker/web

The editor. `npm run dev` from the repository root starts it. It draws flags with `@flag-maker/flag-core`.

| Path | Contents |
| --- | --- |
| `src/store.ts` | The Zustand store: the flag, selection, history, voice, view |
| `src/slots.tsx` | Where features built in `src/features/` are plugged in |
| `src/lib/` | Pure functions: switching layouts, sizes of a part, colors, number expressions |
| `src/ui/` | The editor's components |
| `src/tokens.css` | Colors, fonts and sizes as CSS variables, light and dark |

## Store

```ts
import { useEditor } from './store';

const doc = useEditor((s) => s.doc);          // in a component
useEditor.getState().setStatus('Link copied.'); // anywhere else
```

| Member | Meaning |
| --- | --- |
| `doc` | The current `FlagDoc`. Never modify it; pass a new one to `setDoc`. |
| `selectedLayerId` | Always a layer id that exists in `doc`. |
| `dry` | `true` for the Dry voice, `false` for Plain. Remembered in `localStorage`. |
| `view`, `tab` | `flat`, `waving`, `no-wind`, `measurements`; `similar`, `tips`, `about`. Set with `setView`, `setTab`. |
| `status` | Text in the strip under the header. Empty shows the start prompt. |
| `locked` | Parts protected from clicks and edits in the editor. `setDoc` does not enforce it. Not saved in the flag. |
| `past`, `future` | History, up to 200 steps. |
| `setDoc(doc, { coalesceKey?, select? })` | Replace the flag and add an undo step. Clears `status`, so call `setStatus` afterwards. Passing the same object does nothing. It does not validate; run `migrate` on anything from outside. |
| `select(id)`, `undo()`, `redo()`, `setStatus(text)`, `setDry(dry)`, `toggleLock(id)` | As named. |
| `pickLayout(id)` | Switch layout. Keeps colors, name, ratio and added symbols; resets sizes and outlines. |
| `surprise()` | A random layout in random colors. |

Edits in a row with the same `coalesceKey` become one undo step if each follows the last within
`BURST_MS` (1.5 seconds). A key that starts with `drag:` has no time limit; use a new one for each drag.

An input that holds unfinished text sets `data-native-undo`, so that Ctrl+Z edits the text and not the flag.

## Slots

`src/slots.tsx` exports placeholders that are already rendered in their final places. Replace a body (or
re-export the real component under the same name) to wire a feature in. The verdict's "See why" button can
call `setTab('similar')`. `mashup(doc)` returns the same object when it has nothing to offer.
