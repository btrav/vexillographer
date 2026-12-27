# @vexillographer/flag-core

The flag model: document schema, renderer, layouts, palette, charges and fixtures. Framework-free
TypeScript with no DOM access. Everything public is exported from `src/index.ts`; the app imports it
straight from source, with no build step:

```ts
import { createFromLayout, listParts, render, setLayerColor, shapes } from '@vexillographer/flag-core';

const doc = createFromLayout('saltire');                 // a FlagDoc
listParts(doc);                                          // [{ layerId: 'field.0', term: 'Field', ... }, { layerId: 'saltire', ... }]
const next = setLayerColor(doc, 'saltire', '#FCD116');   // a new FlagDoc; doc is untouched
render(next, { width: 480, title: 'My flag' });          // an SVG string
shapes(next);                                            // [{ layerId, d, fill, role }, ...] to draw yourself
```

All functions are pure. Documents are plain JSON and are never modified in place, so they can go
straight into undo history.

## Flag document (`FlagDoc`, schema v1)

```ts
{
  v: 1,
  name: string,                 // up to 60 characters
  ratio: { h, w },              // integers 1-1000, kept as typed (4:6 stays 4:6); w/h from 0.5 to 4
  palette: string[],            // "#RRGGBB"; 1-24 entries
  field: Field,
  overlays: Overlay[],          // painted in order over the field; up to 12
  charges: Charge[],            // painted in order over the overlays; up to 16 groups, 100 symbols in all
}
```

Every color is an **index into `palette`**. Limits are in `LIMITS`; the least and greatest value of each
measurement are in `RANGES` and, by overlay type, `OVERLAY_RANGES`. Unknown keys are rejected.

### Units

- **Positions and extents** (`x`, `y`, `w`, `h`, `depth`, `length`, `base`, and `width` of `hoist-band`,
  `pale` and `fess`) are fractions of the flag's width or height, whichever they run along.
- **Thicknesses** (`width` of `cross`, `nordic-cross`, `saltire`, `pall`, `chevron`, `bend`, `border`; every
  `fimbriation.width`) and charge `size`, `spacing` and `radius` are in **flag heights**. Thickness is
  measured at right angles to the band.
- For an overlay with a `region`, "flag" means that canton.
- Angles are degrees clockwise.

### `field`

| `type` | Other properties | `colors`, in order |
| --- | --- | --- |
| `plain` | | the field |
| `stripes` | `orientation` (`horizontal` = level, `vertical` = upright), `count` 2-24, `weights?` (one per stripe), `wave?: { count, depth }` (waves along each inner edge; `depth` is crest to trough, in flag heights) | from the top or hoist; **repeats if shorter than `count`** (`[0, 1]` with 13 stripes) |
| `quartered` | | upper hoist, upper fly, lower hoist, lower fly |
| `per-saltire` | | top, hoist, bottom, fly |
| `diagonal` | `direction`: `bend` (falls from the upper hoist) or `bend-sinister` (rises from the lower hoist) | upper part, lower part |
| `checky` | `columns`, `rows` | upper hoist corner first |
| `gyronny` | `rays` (even, 4-32) | clockwise, starting just right of the top center |
| `corner-rays` | `corner` (`lower-hoist`, `upper-hoist`, `lower-fly`, `upper-fly`), `weights?` (one per ray, measured along the two far edges, each of which counts as 1 whatever the ratio) | one per ray (2-12), from the upright edge beside the corner around to the level one |

### `overlays[]`

All have `id`, `type`, `color`, optional `fimbriation: { color, width }`, optional `hidden: true`, and (except `canton`) optional
`region`: the id of an **earlier canton** to draw inside, as in Greece or the United Kingdom's ensigns.

| `type` | Properties |
| --- | --- |
| `canton` | `w`, `h` |
| `cross` | `width` |
| `nordic-cross` | `x` (center of the upright), `width` |
| `saltire` | `width`, `offset?: true` (each arm lies to one side of its diagonal, as in the Union Jack; the edging stays centered) |
| `pall` | `x` (where the arms meet), `width` |
| `hoist-triangle` | `depth`, `base` (1 = the full hoist) |
| `hoist-trapezoid` | `depth`, `base` (height at the pole), `end` (height at the far side) |
| `chevron` | `from` (`hoist`, `fly`, `top`, `bottom`: the side the arms start on), `depth` (to the outer point), `width` |
| `pile` | `from`, `length`, `base` |
| `bend` | `direction`, `width` |
| `border` | `width` |
| `hoist-band` | `width` (to the tips), `serration?: { teeth, depth }` (`depth` is a fraction of the flag's width) |
| `lozenge` | `w`, `h` (full diagonals) |
| `fess` | `y` (center line), `width` |
| `pale` | `x` (center line), `width` |

### `charges[]`

`{ id, charge, x, y, size, rotation, arrangement, colors, hidden? }`. `charge` is an id from `CHARGES`; `x`, `y` is
the center of the group; `size` 0.6 makes a disc 60% of the flag's height across. `colors` has one entry
(paints the whole charge) or, for a charge with two slots, two. `arrangement` is one of:

- `{ type: 'single' }`
- `{ type: 'row', count, spacing, angle }`: 0 runs level, 90 runs downward
- `{ type: 'ring', count, radius, start, orient }`: `start` is measured from the top
- `{ type: 'arc', count, radius, from, to, orient }`: both ends included

`orient` is `upright` or `outward`. A crescent at rotation 0 has its horns toward the fly (the flag habit);
rotation -90 turns them up (a heraldic "crescent").

## Layer ids

One layer id = one selectable part = one color = one `Shape`. `shapes(doc)` and `listParts(doc)` give the
same ids in the same (paint) order.

| Id | Part |
| --- | --- |
| `field.0`, `field.1`, ... | position in `field.colors` (with repeating stripes, one id covers all stripes of that color) |
| `<overlay id>` | the overlay |
| `<overlay id>.fimbriation` | its edging |
| `<charge id>` | the charge group, or its first color slot |
| `<charge id>.1` | its second color slot, only when it has two colors |

Overlay and charge ids are chosen by whoever adds them: lower-case letters, digits and hyphens, unique in
the document, not `field`. Use `uniqueLayerId(doc, 'star')`.

## Shapes and coordinates

`shapes(doc): Shape[]` with `Shape = { layerId, d, fill, role }`; `role` is `field`, `overlay`,
`fimbriation` or `charge`. Paint them in order.

- The flag is always `FLAG_HEIGHT` (200) units tall; `flagBox(doc)` gives `{ x: 0, y: 0, w, h }`. A 2:3 flag
  is 300 by 200. y points down and the hoist is at x = 0.
- `d` uses only absolute `M`, `L`, `C`, `Z`, and the default (nonzero) fill rule.
- A cross, a saltire and a pall are each one closed outline, so stroking `d` outlines the part. Parts made
  of separate pieces (repeating stripes, checks, gyrons, a ring of stars) are one `d` with several subpaths.
- A part can be partly covered by a later one: a hoist triangle reaches under a pall, and a fimbriation
  is the whole enlarged outline, painted beneath its overlay.
- Fields and overlays stay inside the flag. **Charges can stick out**, so clip to `flagBox` if your
  viewBox is larger than the flag.
- Neighboring field shapes can show a hairline seam. `render` closes it by stroking `field` shapes in their
  own fill with `SEAM_STROKE`; do the same if you draw shapes yourself.

`overlayBox(doc, overlay)` is the box an overlay's fractions refer to. `chargePlacements(charge, box)` gives
the center and rotation of each copy.

`render(doc, { width?, title? }): string` returns a standalone SVG. Each path has `data-layer`. The title
defaults to `doc.name`; with neither, the image is `aria-hidden`. Text is escaped.

## Loading documents

`migrate(input: unknown)` returns `{ ok: true, doc }` or `{ ok: false, reason }`, with a readable `reason`.
Use it for anything from outside (share links, saved files). It upgrades old versions, then validates.

To change the schema: bump `CURRENT_VERSION`, add `MIGRATIONS[oldVersion]` in `src/migrate.ts` (a pure
function to the next version), and test it. Version 0 is a toy that was never released.
`upgrade(input, migrations, target)` runs any chain without validating.

## Editing

| Function | Effect |
| --- | --- |
| `setLayerColor(doc, layerId, hex)` | Recolors one part only, even if others share its color. Returns the **same object** when nothing changes. |
| `setFimbriation(doc, overlayId, { hex, width? } \| null)` | Adds, changes or removes edging. Without `width`, keeps the current one or uses `DEFAULT_FIMBRIATION_WIDTH`. |
| `setHidden(doc, layerId, hide)` | Hides or shows an overlay or charge. It keeps its place and settings. |
| `withoutHidden(doc)` | The flag as it looks. Drawing, words, similarity and safety already use it. Hiding a canton hides what is drawn inside it. |
| `applyVariant(doc, variant)`, `currentVariant(doc, layout)` | Changes or names the variant of the flag's layout. |
| `mapLayerColors(doc, (layerId, hex) => hex)` | Recolors every part at once. |
| `normalizePalette(doc)` | Merges duplicate colors and drops unused ones. The functions that recolor already do this. |
| `uniqueLayerId(doc, base)` | A free id. |

These do not validate `hex` or `width`; run `migrate` on the result if they come from free input. For
anything else, copy the document and change the property.

## Parts

`listParts(doc): Part[]` with `Part = { layerId, kind, term, explanation, hex, hidden? }`. Hidden parts are listed. It works for any
document and is the only source of part names. A field of five stripes whose second and fourth
are thin is a fimbriated triband, and those two parts have kind `fimbriation`. Terms are distinct within a flag ("Saltire", "Saltire 2").
`OVERLAY_INFO` has the term and explanation for each overlay type.

## Layouts

`LAYOUTS` (39), `getLayout(id)`, `createFromLayout(id, colors?, options?)`.

`Layout = { id, term, explanation, parts, variants, examples, create(colors?, options?) }`

- `colors`: hex values for `parts`, in order. Missing or malformed ones keep the default.
- `options`: `{ variant?, ratio?, name?, edging? }`. `variant` is an id from `layout.variants`; the first is the
  default. Every variant has the same parts.
- `layout.edging` is set for the seven layouts that need an edging to set light next to dark (see below). It is not one of
  `parts`. Without `colors`, the default flag has it; with `colors`, only when you pass `options.edging`.
- `examples`: two real flags, names only, or one where no second is a good fit.

Ids: `horizontal-triband`, `vertical-triband`, `bicolor`, `plain-charge`, `canton`, `nordic-cross`,
`centered-cross`, `saltire`, `hoist-triangle`, `multi-stripe`, `quartered`, `diagonal`, `bend`, `pall`,
`border`, `spanish-fess`, `canadian-pale`, `hoist-band`, `per-saltire`, `diagonal-triband`, `chevron`,
`pile`, `lozenge`, `serrated-hoist-band`, `checky`, `gyronny`, `stripes-canton`,
`hoist-triangle-stripes`, `hoist-band-stripes`, `bicolor-canton`, `cross-quarters`, `cross-saltire`,
`fimbriated-triband`, `hoist-trapezoid`, `corner-rays`, `wavy-stripes`, `pile-bicolor`, `disc`, `saltire-per-saltire`.

`detectLayout(doc)` names the layout of any document from its structure, or returns `null` when it
combines overlays in a way no single layout covers. A document does not store its layout.

**To add a layout:** add its id to `LayoutId` and an entry to `PRESETS` in `src/layouts.ts`. Color
references in `build()` are positions in the part list. Teach `detectLayout` about it; the tests check
that the two agree. They also expect exactly 39 layouts, and default colors that set light next to dark. Each one also needs
an entry in `heraldry/glossary.ts`, and in the app a family in `LAYOUT_GROUPS` and a paragraph in `aboutText.ts`.

## Palette

`PALETTE` (12 `Swatch`es: `{ id, name, hex, tincture, metal, family, note? }`), `getSwatch(id)`,
`nearestSwatch(hex)` (infers a tincture for any color, by OKLab distance), `hexToOklab(hex)`.

## Light next to dark: the rule of tincture

White, yellow and light blue are light, every other swatch is dark, and touching parts should alternate. `src/tincture/`
holds the rule. Nothing in it stops a person from choosing otherwise, and real flags are never altered.

**Light or dark** is `tinctureOf(hex).light`, or `isLight(hex)`. The nearest swatch decides, with two corrections by OKLab
lightness: any color of 0.85 or more is light whatever its hue (pale pink, mint), and a gold, gray or light blue below 0.65 is
dark (old gold, mid gray, steel blue, the blue of the United Nations). Orange is dark. Heralds count light blue (bleu celeste) as
a color, not a metal; here it goes by the eye, beside dark colors and not beside white or yellow. `metal` keeps the heralds' view.

**Touching** (`tincturePairs`) means sharing an edge that can be seen. Quarters beneath a wide cross do not touch, nor do
corners. An overlay with edging touches only its edging. An edging in the very color of the part beyond it draws no line there
and does not clash with it.

| Function | Result |
| --- | --- |
| `tinctureClashes(doc)` | Every touching pair that is light beside light or dark beside dark, for any document |
| `tinctureCheck(doc, layerId)` | A test for colors: would this part, painted so, contrast with everything it touches? |
| `tincturePlans(doc)` | Every way to share out light and dark over the parts, with edging added only where nothing else works |
| `arrangeColors(doc, { slots, colors, spare, edging })` | The given colors in the nearest order that keeps the rule, or `null` |
| `edgingColor(doc, overlayIds)` | The edging to offer: light around dark, dark around light, and unlike what lies beyond |
| `standOut(doc, layerId, unlike, options?)` | The best everyday color for one part, such as a new symbol |
| `partAreas(doc)`, `lightShare(doc)` | The share of the finished flag that shows each part, and that is in light colors |
| `randomFlag(random?, { layout?, variant?, ratio?, name?, taken? })` | "Surprise me". Two to four colors, and no clash in any layout |
| `seededRandom(seed)` | Random numbers that can be repeated, for `randomFlag` |

Three parts that all touch each other cannot alternate. That is so in `hoist-triangle`, `hoist-band`, `stripes-canton`,
`bicolor-canton`, `hoist-triangle-stripes`, `hoist-band-stripes` and `hoist-trapezoid`. There the overlay gets an edging of the
other kind, in the color of the stripe that it would match. Where an edging cannot help, as with a symbol across two colors,
as few pairs as possible stay alike.

`randomFlag` makes these choices, all from the same numbers, so that a seed always gives the same flag:

- **Its light color**, once per flag and before anything else: white 60%, yellow 20%, light blue 20%. It goes on the largest light part.
  A flag with several separate light parts sometimes has a second one, on one smaller part; white is always one of the two.
- **Light as an accent**, also once per flag: 85% of the time light takes no more than about half of the cloth, and the less a way of
  sharing out takes, the likelier it is. Eleven layouts, such as `bicolor` and `checky`, come out about even either way.
- **Dark colors** that differ from the light ones in luminance by at least 1.6 to 1, so orange goes only with white.
- **Another try** while `taken(flag)` is true: 20 in one layout, then another layout, 60 in all. After that comes one fixed design,
  `lastResort`, which a test holds against every reference flag. The app passes `isTwin` and the blocklist check as `taken`.

`contrast` and `tips` speak up in two steps: a shape on a field of its own kind, then parts side by side. `mashup` borrows
colors in the nearest order that keeps the rule, and in their own order when none does.

## Charges, fixtures and the license ledger

`CHARGES` (36, in display order) and `getCharge(id)`:

- Plain shapes: `star-5`, `star-6`, `star-7`, `star-8`, `star-12`, `disc`, `ring`, `crescent`, `cross`, `triangle`, `diamond`, `square`,
  `heart`
- Sky: `crescent-star` (two slots: crescent, star), `sun` and `rising-sun` (two slots: rays, disc)
- Plants: `maple-leaf`, `trefoil`, `fleur-de-lis`, `conifer`, `tree`, `wheat-ear`
- Animals, facing the hoist: `eagle`, `bird`, `fish`, `scallop`
- Land, sea and made things: `mountain` (two slots: rock, snowcap), `waves`, `ship`, `anchor`, `tower`, `crown`, `key`, `sword`,
  `cog`, `wheel`

Each has a proper `term`, a plain `explanation` and everyday `keywords` for search.

**To add a charge:**

1. Draw it in `src/drawings.ts` in the house style described there, and look at it 24 pixels high.
2. Add a `ChargeDef` to `DEFS` in `src/charges.ts`, with one path per color slot (at most two), on a grid from -0.5 to 0.5
   centered on 0,0, y down, using only absolute `M`, `L`, `C`, `Z` and the nonzero fill rule (run holes the other way around).
3. Add it to `src/ledger.ts`.
4. Give it its heraldic wording in `naming()` in `src/heraldry/anatomy.ts`, any new term an entry in `glossary.ts`, and an everyday
   name in `SYMBOL_NAMES` in `src/similarity/relatives.ts`.
5. Think about what it makes possible next to the other charges, and extend `src/safety/blocklist.ts` if needed.

Left out on purpose: lightning bolts and runes, skulls, hammers and sickles, crosses pattée, arrows (four make an arrow cross),
weapons other than one plain sword, letters and religious script.

`FIXTURES` and `getFixture(id)`: real flags as documents, `{ id, name, doc, colors, simplified, note? }`.
All colors are marked `approximate`, and no fixture has been checked against an official source yet.

## Reference flags and similarity

`REFERENCE_FLAGS` holds every real flag a design is compared with, in order of id: `NATIONAL_FLAGS` (countries and
territories) and `SUBNATIONAL_FLAGS` (regions and cities). `REFERENCE_COUNTS` and `UNMATCHABLE_COUNTS` give the numbers by
kind without loading the flags. `REFERENCE_SKIPPED` says what was left out and why. All were encoded from memory, those of
Central Europe also from search summaries, and nobody has reviewed them. `REFERENCE_PROVENANCE` has one record per flag.

| Property | Meaning |
| --- | --- |
| `kind` | `national`, `territory`, `regional` or `city` |
| `country` | The country of a region or city |
| `simplified`, `simplificationNote` | An emblem or detail is left out or only roughly drawn, and which |
| `matchable` | `false` when only a plain field is left without the emblem. Such a flag is never offered as a match. |
| `standIn` | A plain shape stands in for the emblem (`standIns.ts`). Never more than a distant relative. |
| `excludeFromMashup` | The flag bears religious script and must not be cut up |

| Function | Result |
| --- | --- |
| `findRelatives(doc, { limit?, kinds? })` | Real flags that look like this one, the closest first |
| `groupRelatives(doc, { limit?, kinds? })` | The same, with flags of one design and one band as one result: an exact match first, then nations, territories, regions, cities |
| `verdict(doc, { kinds? })` | The one-line answer |
| `isTwin(doc)` | Whether the design is taken by any flag prepared so far. Counts twins of simplified drawings too, which the list holds down to close cousins, and any picture that looks the same. Much faster than the list |
| `nameInFull(flag)`, `nameSeveral(flags)` | "Hesse (Germany)"; "Indonesia, Monaco and 11 others" |
| `prepareReference(budgetMs?, flags?)` | Prepares a set of flags within a time budget and returns `true` when it has joined the comparison |

Only `NATIONAL_FLAGS` are compared until you add the others with `prepareReference(Infinity, SUBNATIONAL_FLAGS)`. That keeps
them out of a page that does not want them.

**To add a flag:** write it in the notation of `reference/encode.ts` in the file for its part of the world, add its id to
`provenance.ts`, correct `count.ts`, and look at it. The name must be clear inside a sentence, also next to a namesake
("Georgia (U.S. state)"). If its drawing is the same as another's, declare the pair in `duplicates.ts`. If a plain shape stands
in for its emblem, add it to `standIns.ts`.

`LEDGER` records author, source and license of every charge and fixture. A test fails if one is missing.
