# Vexillographer: build spec (condensed from the PRD)

Free, no-login, client-side web tool. Build a flag from fundamental layouts; the tool names the real
flags it resembles, describes it in plain words and heraldic blazon, and shows it waving.
American English everywhere (color, center, gray, recognize). Suitable for all ages.

## Stack
- npm workspaces monorepo. `packages/flag-core` (framework-free TypeScript, no DOM) and `apps/web` (Vite + React + TS).
- Zod for the schema, Zustand for app state + undo, Vitest for tests, CSS variables + CSS Modules.
- Static site, no backend. three.js only for the waving view, lazy-loaded.

## Flag document (versioned JSON, schema v1)
- `v`, `name`, `ratio` {h, w} (integers, typed value kept), `palette` (hex list), layers refer to palette indices.
- `field`: plain | stripes (horizontal/vertical, count, optional weights, optional waves) | quartered | per-saltire | diagonal | checky | gyronny | corner rays ...
- `overlays[]` (ordered): canton, cross, nordic cross, saltire (optionally offset), pall, hoist triangle, hoist trapezoid, chevron, pile, bend, border,
  hoist band (optionally serrated), lozenge, fess/pale band. Each may have `fimbriation` {color, width}.
- `charges[]`: id from a curated library, position (fractions of the flag), size, rotation, count, arrangement (single,row,ring,arc), 1-2 colors.
- Geometry in flag-height units / fractions so a ratio change keeps the design.
- Migration harness from day one: `migrate(doc)` upgrades old versions; invalid docs rejected with a reason.
- Pure `render(doc, opts) -> SVG string`, plus a structured form (list of shapes each tagged with its layer id) so the UI can make parts clickable and outline a selected part as ONE shape (a cross is one path).

## 39 layouts (presets of the layer model). Proper term first, plain explanation beneath.
Original 15: horizontal triband, vertical triband, bicolor (horizontal or vertical), plain field with charge, canton,
Nordic cross, centered cross, saltire, hoist triangle, multi-stripe, quartered, diagonal division (per bend), bend, pall, border.
Added 12: Spanish fess (level triband 1:2:1), Canadian pale (upright triband 1:2:1), hoist band (upright bar at the pole),
per saltire (four triangles), diagonal triband (bend between two colors), chevron, pile (long triangle from the hoist to the fly),
lozenge (diamond), serrated hoist band (zigzag edge), checky (checkerboard), gyronny (rays from the center), stripes with canton.
Added 12 more: hoist triangle with stripes, hoist band with stripes, canton on a bicolor, cross with quarters, cross and saltire,
fimbriated triband, hoist trapezoid, rays from a corner, wavy stripes, pile on a bicolor, disc, saltire on a per-saltire field.
The picker shows 12 basic layouts at all times: horizontal triband, vertical triband, bicolor, multi-stripe, Nordic cross, centered cross,
saltire, pall, canton, hoist triangle, disc, plain field with charge. The other 27 are behind "More layouts (27)", grouped by family. That
section is closed at first, is remembered, and opens by itself when the flag uses one of its layouts.
Each preset: id, term, plain explanation, part names (term + explanation, e.g. "Hoist: the pole side"), default colors, two real example flags (one where no second fits).

## Palette and heraldry
12 swatches: White/Argent(metal), Yellow/Or(metal), Orange/"Orange"(no classic name), Red/Gules, Green/Vert, Dark green/Vert,
Light blue/Bleu celeste(modern), Blue/Azure, Navy/Azure, Black/Sable, Purple/Purpure, Maroon/Murrey(approximate). Free hex too; nearest tincture is inferred.
Rule of tincture: light (white, yellow, light blue) next to dark (all others, orange included) wherever two parts visibly touch, stripes side by side too.
Light blue is a color to heralds, but light to the eye, and we go by the eye. The tip for light blue on or beside white or yellow says so, and cites Argentina, Rwanda, Micronesia or Palau.
Free colors: pale enough to be nearly white, or a sky or celeste blue = light; dull gold, mid gray and mid blue = dark. An edging in the color of the part beyond it merges with it and does not clash.
We always follow it in what we make: every layout's default, Surprise me, a new symbol's color, the outline on offer. Mashup and
switching layouts follow it when the same colors allow, by reordering them, never by replacing them. Seven layouts in which three parts all touch (triangle, band, trapezoid or canton at the pole over stripes) have an edging for it.
Surprise me: 2-4 colors. Its light color is white 60%, yellow 20%, light blue 20%. Light is mostly the accent: the dark colors get the larger part 85% of the time where the layout allows either.
It is never a twin of any of the 847 real flags, regions, cities and our simplified drawings included; it tries again until it is not. The first press may wait for the regional and city flags. Offline it goes by what has loaded.
The person's own choices are never blocked or changed. The color chart marks the swatches that keep light next to dark with a small dot, explained in a line beneath it and in the button's description.
Contrast check = the rule for a shape ON another, then a milder tip for parts side by side, + luminance ratio. Shape same color as its field = "cannot be seen".
Tips: observation (names both parts), reason ("light next to dark" before the heraldic term), famous exception, one-tap fix (add fimbriation). Never block, no score.
Blazon generated from structure. Plain description first ("A white saltire (a diagonal cross) on a blue background."), blazon beneath.
Matching outer bands blazon as "Gules, a pale Argent"/"a fess". Unsupported => label "Approximate blazon" and name the gap. Never invent terms.
Every heraldic word has a one-sentence definition (see DEF in docs/mockup.dc.html).

## Similar flags
Reference set ~850 flags of countries, territories, regions and cities, encoded as flag documents (kind, country, source, license, ratio, review date, `simplified` flag if drawn without emblem/edging).
A flag that is a bare field only because its emblem is left out is never offered as a match; the panel says how many. A plain shape standing in for an emblem is capped at Distant relative.
Flags of one design share one result ("Indonesia, Monaco and 11 others"): an exact match first, then nations, territories, regions, cities. Regions and cities are named with their country.
Filter "Compare with": All flags / Countries and territories / Regions / Cities. Remembered; also drives the verdict. The national verdict comes first and changes only for a closer match.
Two comparisons, in the browser: color-grid signature (OKLab, ~24x16 from the structured render) + structural (layout, color order, fimbriation, charges, ratio). Mirrored/inverted/swapped variants too.
Word bands: Twin, Close cousin, Distant relative, Same layout, each with reasons. "Twin" only for complete designs (simplified refs capped at Close cousin). Never say "unique".
Launch-blocking tests: Chad/Romania, Indonesia/Monaco, Ireland/Cote d'Ivoire surface as top matches.
Verdict strip under the flag: fact line large ("Very close to Romania and Chad."), dry line beneath ("They have already discussed this." only for that pair).

## Voice
Dry by default (deadpan museum curator), Plain toggle remembered. Every dry line follows a plain fact; Plain = same copy minus the joke.
Jokes about the design only, never a person, nation or culture.

## UI ("Wall Label")
The page is a museum wall: the flag hangs on it, and a label beside it says what it is. Type, hairlines and white space do the work; no boxes,
tints, shadows or rounded corners. docs/mockup.dc.html is the older "Construction Sheet" mock-up: still the reference for copy and behavior, no longer for looks.
Tokens light: bg #FFFFFF, text #111111, muted #595959, divider #C9C9C9, control border #767676, accent #A3006B, wall (mat) #CBCBCB.
Dark: bg #121212, card #1C1C1C, text #F0F0F0, muted #B4B4B4, divider #444444, control border #8C8C8C, accent #F07CC4, wall #4E4E4E.
Pure neutral gray everywhere; the flag is never tinted and is the only saturated thing, but for the backgrounds of Waving and No wind. Magenta only for selection, dimension lines and "Surprise me". The focus ring is ink, so it cannot be mistaken for a selection.
Fonts: Libre Caslon Condensed (400, 500, 400 italic) for names, headings, the verdict, blazon and dry lines; Instrument Sans for everything else, values included. No third typeface. Self-host via @fontsource.
Header: masthead (site name large, a heavy rule, then the pitch as h1 and the status line). Actions are plain words; only Export is filled.
Three columns from 1200px: left 1. Pick a layout; center the views, undo, redo and ratio, the wall with the flag and its label, the verdict as a headline,
then Similar flags / Tips / About; right 2. Pick a part, 3. Choose its color, In words. From 861px to 1199px the right column moves beneath the verdict.
Wall: hoist and fly labels, background, color vision. The label holds the flag's name (the title is the input), layout, ratio and colors. It hangs beside the flag, and beneath it when the flag is long (5:9 or longer) or the wall narrow.
Colors: one chart, six by two, with a hairline between swatches. The selected one has a ring of white, magenta and page color.
Tab order with three columns: header, layout, views and flag, label, part, color, words, verdict, similar flags. With fewer columns it follows the page downward.
Mobile: flag (stays in sight while editing), label with name and ratio, verdict, then layouts, parts, color, words, similar flags. Undo and redo sit beside the views.
Share card, 1200x630: the flag and a white label with name, details, verdict and dry line, on the same gray wall. It must also read well without web fonts.
Waving: the wind is a black marker on a line, its name in serif, its force beside it.
No wind: one scene in true perspective from eye level, the limp flag and the same flag at 50, 100 and 200 m on 6 m poles, named on solid cards. The far flags have no outline on the five places, because the far view is meant to reveal weak edges; on Gray those at 50 and 100 m keep theirs. "Faded by the sun" and "Without color" stand beside the scene, on the page.
Backgrounds of both: Gray (default), Overcast, Blue sky, Trees, Dusk, Building. Drawn by our own code, still, no image files. Only Gray follows the theme. The flag's colors and the light on it never change, except by the evening light below; the pole takes a color that stands out. Overcast stays darker than white cloth. Building is a stone front, softly out of focus: quiet rows of windows, a cornice, a strip of sky.
The picker is a strip of six thumbnails (two rows of three on phones narrower than 376px) under the scene, each with the visitor's own flag, and a caption in italic serif: which flags the background is hard on, then a dry line. Shared by both views, remembered on the device, not part of the flag, link, undo, share card or exports. Flat keeps its White, Gray and Black.
Evening light: a checkbox, "Evening light on the flag", only while Dusk is chosen and always off at first. The cloth, the far flags and the Dusk thumbnail turn dim and cool, reds darken more than blues, and dark colors run together. An illustration. While it is on, "Colors shifted by evening light. Not for color matching." and "Back to neutral light" stand beside it. Another background or a reload turns it off; it is never stored. Swatches, Flat, "Faded by the sun", "Without color", links, the share card and exports never change.
Similar flags: one entry for look-alikes, its members under a "+" row; regional and city flags carry a small gray kind label.
Targets >= 44px. Everything by keyboard, visible focus, nothing needs dragging. Colors always named in text.

## Safety
No image upload, no freehand drawing, no text on the flag, curated charges, charge cap. Flag name is the only free text (filtered).
Blocklist check on the rendered flag against a private set of hate-symbol flags (tolerating recolor/mirror): a match withholds share card + dry lines, plain message.
No accounts, no personal data, cookieless analytics.

## Out of scope (later phases)
Accounts, sign-in, submissions, gallery, voting, comments, tutorials, modes.
