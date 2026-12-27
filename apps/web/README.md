# @vexillographer/web

The editor. `npm run dev` from the repository root starts it. It draws flags with `@vexillographer/flag-core`.

| Path | Contents |
| --- | --- |
| `src/store.ts` | The Zustand store: the flag, selection, history, voice, view |
| `src/session.ts` | Opening a share link, keeping the address in step with the flag |
| `src/config.ts` | Site name, pitch and feedback address. The name and the address are placeholders. |
| `src/features/` | Verdict and similar flags, blazon and tips, views, share and export, learning cards |
| `src/lib/` | Pure functions: switching layouts, sizes of a part, colors, number expressions |
| `src/ui/` | The editor's components |
| `src/tokens.css` | Colors, fonts and sizes as CSS variables, light and dark; the focus ring |
| `src/fonts.css` | The font files the site serves, shared with the privacy page |
| `src/ui/ui.module.css` | Buttons, fields, headings and other shared pieces |
| `privacy.html` | The privacy page |
| `public/_headers` | Security headers, in the format of Cloudflare Pages and Netlify. GitHub Pages, the current host, ignores it; the end-to-end check uses it |
| `e2e/` | The browser check, run with `npm run e2e` after a build |

## Style

The look is called Wall Label and is described in `docs/SPEC.md`. Use the variables in `tokens.css` and the
classes in `ui.module.css` rather than new values.

- `--font-serif` is for names, headings and the verdict, `--font-ui` for the rest. `--font-mono` is the same
  sans; there is no monospaced face. Add `font-variant-numeric: tabular-nums` where figures line up.
- `--accent` marks a selection, a dimension line or "Surprise me", and nothing else.
- `--mat` is the wall around the flag. Keep it a pure gray, and let nothing tint the flag.
- `src/App.tsx` sets the order of the parts of the page for each width, so that Tab follows what is on screen.
  `e2e/run.mjs` checks it.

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
| `status` | `{ fact, dryLine? }` for the line beside the pitch, or `null` for the start prompt. A joke goes in `dryLine`, never in `fact`. |
| `dialog` | `share`, `mashup` or `null`. Set with `setDialog`. |
| `arrival` | How the visitor came: by a shared link, by a broken one, by one that could not be read because the page did not load in full, or `null`. |
| `blocked` | The design is too close to one on the blocklist. Kept up to date by `watchDesign`. |
| `locked` | Parts protected from clicks and edits in the editor. `setDoc` does not enforce it. Not saved in the flag. |
| `past`, `future` | History, up to 200 steps. |
| `setDoc(doc, { coalesceKey?, select? })` | Replace the flag and add an undo step. Clears `status`, so call `setStatus` afterwards. Passing the same object does nothing. It refuses a flag with too many symbols and says so; otherwise it does not validate. Run `migrate` on anything from outside. |
| `load(doc, arrival?, status?)` | Start over with a flag from outside. Clears the history. |
| `select(id)`, `undo()`, `redo()`, `setStatus(fact, dryLine?)`, `setDry(dry)`, `toggleLock(id)` | As named. |
| `pickLayout(id)` | Switch layout. Keeps colors, name, ratio and added symbols; resets sizes and outlines. Edging keeps its own color. If the kept colors would put dark beside dark or light beside light, they change places when an order exists that avoids it; the colors themselves never change. |
| `surprise()` | A random layout in random colors, light next to dark throughout and never a twin of a real flag (`randomFlag` in the core). Returns a promise: the first one waits for the regional and city flags if they are not here yet, at most 3 seconds, and `surprising` is true meanwhile. |

Edits in a row with the same `coalesceKey` become one undo step if each follows the last within
`BURST_MS` (1.5 seconds). A key that starts with `drag:` has no time limit; use a new one for each drag.

An input that holds unfinished text sets `data-native-undo`, so that Ctrl+Z edits the text and not the flag.

Show a dry line only when `useDry()` is true: it is false in the Plain voice and for a blocked design.

## Light next to dark

In the color chart a small dot marks the swatches that would leave the selected part light next to dark on every side it
touches; the line under the chart says so, and each marked button points to it with `aria-describedby`. It is a hint: every
color can be chosen, and nothing is recolored after an edit. A new symbol, the outline on offer and Mashup start from colors that
contrast. White, yellow and light blue count as light. The rule itself lives in the core, under `src/tincture/`.

## What loads when

The first download holds the editor and the flat view. The rest comes on its own, through `import()`:

- At once, alongside the editor: the flags of countries and territories and the comparison, the flag in words, the learning cards.
- When the browser is idle, or when first opened: the other views, the dialogs, Tips, About, sizes of a part.
- When the browser is idle, after the first verdict: the flags of regions and cities. They load at once when the filter asks
  for them alone or somebody presses "Surprise me", and otherwise not at all when it is on countries and territories.
- Only when needed: three.js for the waving view, the code that writes files, and the validator, which reads links and checks typed sizes.

`src/ui/later.tsx` wraps a component that loads this way. A `features/*/index.ts` must not export one
directly, or it ends up in the first download again. The same goes for `migrate`, `decodeShare`,
`describe`, `NATIONAL_FLAGS` and `SUBNATIONAL_FLAGS` from the core: import them only in files that load later.

## Backgrounds of the flag simulations

`src/features/views/background.ts` holds the six backgrounds of the Waving and No wind views: their names and captions,
the code that paints them, and the choice, which both views share and which is kept in `localStorage`. It is not part of the
flag, the link or the history, and exports and the share card never show it. `BackgroundPicker.tsx` puts a background behind a
scene (`Backdrop`) and draws the strip of thumbnails.

- A background is painted once per size, on its own canvas behind the transparent flag, and is never animated. The same
  seeds give the same place every time. There are no image files, and no canvas `filter`, which Safari lacks.
- Gray paints nothing, so that the wall in `--mat` follows the theme. The other five are the same in both themes.
- Nothing here may touch the light on the cloth or the flag's colors. Only the pole adapts, through `--pole` in `views.module.css`.
- The one exception is "Evening light on the flag", which the visitor can switch on at Dusk. `evening.ts` holds it: one function,
  the same formula for the shader, and what applies it to the still drawing and the flat pictures. Change the constants, not one
  of the copies. It lives in memory only, and `saveBackground` turns it off.
- In Waving the canvas holds two views side by side, the second mirrored. "See the other side" slides from one to the other
  in the 0.7 seconds of the walk in `waveScene.ts`; change both together.
- In No wind the style sheet sets the perspective: `--ground`, `--size` and the 6-meter poles, seen from 1.7 meters up.

## Similar flags

`src/features/similarity/state.ts` holds the "Compare with" filter, which is kept in `localStorage`, and what has loaded;
`load.ts` does the loading and hands "Surprise me" its check for twins, which ignores the filter. The
panel, the verdict strip and the share card all follow it. With the filter on all flags, the verdict starts from countries and
territories. When the regions and cities arrive, the verdict of the flag on show changes only if one of them is a closer match.
The mashup dialog offers countries and territories only.

## Learning cards

`src/features/learn/cards.ts` holds the cards and decides which subjects a flag touches. Each card appears
once, the first time its subject is used, and at least 6 seconds after the last one was closed. What has
been seen is kept in `localStorage`.

## Content Security Policy

The policy allows no inline scripts and no inline styles in markup. Styles set from React work, because
they go through the DOM. `npm run e2e` applies the policy and fails on any violation.
