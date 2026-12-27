/**
 * How well a term or statement is supported.
 * - documented: backed by a source that is named in `source`
 * - traditional: long-standing usage, but no source has been attached yet
 * - modern: a recent coinage, mostly from the study of flags
 * - yours: this tool's own working convention, or something the flag's maker decides
 */
export type Evidence = 'documented' | 'traditional' | 'modern' | 'yours';

export const EVIDENCE_INFO: Readonly<Record<Evidence, { label: string; explanation: string }>> = {
  documented: { label: 'Documented', explanation: 'A named source supports this.' },
  traditional: { label: 'Traditional', explanation: 'Long-standing usage. Sources differ, or none has been attached yet.' },
  modern: { label: 'Modern', explanation: 'A recent term, mostly from the study of flags.' },
  yours: { label: 'Yours', explanation: 'A choice made here, by you or by this tool, not an established rule.' },
};

export interface GlossaryEntry {
  /** The term as it is shown. */
  term: string;
  /** One plain sentence. */
  definition: string;
  evidence: Evidence;
  source: string;
}

/** No entry has been checked against a published source yet, so none may be called "documented". */
export const NEEDS_CITATION = 'needs citation';

const entry = (evidence: Evidence, term: string, definition: string, source = NEEDS_CITATION): GlossaryEntry => ({
  term,
  definition,
  evidence,
  source,
});
const old = (term: string, definition: string) => entry('traditional', term, definition);
const recent = (term: string, definition: string) => entry('modern', term, definition);
const ours = (term: string, definition: string) => entry('yours', term, definition, 'This tool’s own wording.');

const ENTRIES = {
  // Tinctures
  argent: old('Argent', 'The heraldic name for silver, usually shown as white.'),
  or: old('Or', 'The heraldic name for gold, usually shown as yellow.'),
  gules: old('Gules', 'The heraldic name for red.'),
  azure: old('Azure', 'The heraldic name for blue, in any shade.'),
  vert: old('Vert', 'The heraldic name for green, in any shade.'),
  sable: old('Sable', 'The heraldic name for black.'),
  purpure: old('Purpure', 'The heraldic name for purple.'),
  murrey: old('Murrey', 'A mulberry red, the nearest heraldic name for maroon and only approximate.'),
  tenne: old('Tenné', 'A tawny orange-brown, rarely used and only a rough match for brown.'),
  'bleu-celeste': recent('Bleu celeste', 'Sky blue, a modern addition to heraldry.'),
  orange: ours('Orange', 'Orange has no classic heraldic name, so the everyday word is used here; the old word tenné means a browner, tawny shade.'),
  tincture: old('Tincture', 'Any of the named colors of heraldry.'),
  metal: old('Metal', 'One of the two light tinctures: gold (yellow) or silver (white).'),
  color: old('Color', 'In heraldry, any of the dark tinctures, such as red, blue, green or black.'),
  'rule-of-tincture': old('Rule of tincture', 'The habit of never putting a light color on a light one, or a dark color on a dark one.'),

  // Language
  heraldry: old('Heraldry', 'The design and description of coats of arms.'),
  vexillology: recent('Vexillology', 'The study of flags.'),
  blazon: old('Blazon', 'The formal wording heralds use to describe a design so that it can be redrawn.'),
  throughout: old('Throughout', 'Reaching all the way to the edges.'),
  overall: old('Overall', 'Laid over the top of the parts already named.'),
  issuant: old('Issuant', 'Coming out of the edge or part named next.'),
  reversed: old('Reversed', 'Turned upside down from the usual position.'),
  inverted: old('Inverted', 'Turned upside down.'),
  indented: old('Indented', 'With a zigzag edge.'),
  serrated: recent('Serrated', 'Cut into a zigzag, like the edge of a saw.'),
  couped: old('Couped', 'Cut off cleanly, so that the ends do not reach the edge.'),
  fesswise: old('Fesswise', 'Lying level.'),
  'in-fess': old('In fess', 'Arranged side by side in a level row.'),
  'in-pale': old('In pale', 'Arranged one above another in an upright row.'),
  'in-bend': old('In bend', 'Arranged along a diagonal that falls from the upper corner by the pole.'),
  'in-bend-sinister': old('In bend sinister', 'Arranged along a diagonal that rises from the lower corner by the pole.'),
  'in-annulo': old('In annulo', 'Arranged in a ring.'),
  'in-chief': old('In chief', 'In the upper part.'),
  'in-base': old('In base', 'In the lower part.'),

  // Parts of a flag
  field: old('Field', 'The background everything else sits on.'),
  hoist: old('Hoist', 'The side of a flag nearest the pole.'),
  fly: old('Fly', 'The free end of a flag, farthest from the pole.'),
  canton: old('Canton', 'A rectangle in the upper corner nearest the pole.'),
  ratio: old('Ratio', 'A flag’s height compared with its width, so 2:3 means two units high and three wide.'),
  proportion: old('Proportion', 'Another word for a flag’s ratio of height to width.'),
  fimbriation: old('Fimbriation', 'A thin border that separates a shape from what is around it.'),
  fimbriated: old('Fimbriated', 'Edged with a thin border of another color.'),
  charge: old('Charge', 'A symbol placed on a flag or shield.'),
  ordinary: old('Ordinary', 'One of the simple bold shapes of heraldry, such as a cross, a band or a chevron.'),

  // Divisions
  'per-pale': old('Per pale', 'Divided in two by an upright line.'),
  'per-fess': old('Per fess', 'Divided in two by a level line.'),
  'per-bend': old('Per bend', 'Divided in two by a diagonal that falls from the upper corner by the pole.'),
  'per-bend-sinister': old('Per bend sinister', 'Divided in two by a diagonal that rises from the lower corner by the pole.'),
  'per-saltire': old('Per saltire', 'Divided into four triangles by two crossing diagonals.'),
  'tierced-per-pale': old('Tierced per pale', 'Divided into three upright bands.'),
  'tierced-per-fess': old('Tierced per fess', 'Divided into three level bands.'),
  'tierced-per-pall': old('Tierced per pall', 'Divided into three parts by a Y shape.'),
  quarterly: old('Quarterly', 'Divided into four rectangles.'),
  barry: old('Barry', 'Divided into an even number of level stripes.'),
  paly: old('Paly', 'Divided into an even number of upright stripes.'),
  checky: old('Checky', 'Covered with a checkerboard of two colors.'),
  gyronny: old('Gyronny', 'Divided into wedges that meet in the center, eight unless stated otherwise.'),
  gyron: old('Gyron', 'One of the wedges of a gyronny field.'),

  // Bands, crosses and other large shapes
  pale: old('Pale', 'An upright band down the middle.'),
  pallet: old('Pallet', 'A narrow upright band, a smaller pale.'),
  'canadian-pale': recent('Canadian pale', 'An upright band half the width of the flag, named for the flag of Canada.'),
  fess: old('Fess', 'A level band across the middle.'),
  bar: old('Bar', 'A narrow level band, a smaller fess.'),
  'spanish-fess': recent('Spanish fess', 'A level band half the height of the flag, a flag-studies term named for the flag of Spain.'),
  chief: old('Chief', 'A band across the top.'),
  base: old('Base', 'A band across the bottom, or the lower part in general.'),
  cross: old('Cross', 'An upright cross whose arms reach the edges unless stated otherwise.'),
  'nordic-cross': recent('Nordic cross', 'A cross whose upright is set toward the pole, for which classic heraldry has no single word.'),
  saltire: old('Saltire', 'A diagonal cross, shaped like an X.'),
  pall: old('Pall', 'A Y shape, turned on its side on flags so that it opens toward the pole.'),
  chevron: old('Chevron', 'A band bent into a V shape, pointing up unless stated otherwise.'),
  pile: old('Pile', 'A wedge that narrows to a point, coming down from the top unless stated otherwise.'),
  bend: old('Bend', 'A diagonal band that falls from the upper corner by the pole.'),
  'bend-sinister': old('Bend sinister', 'A diagonal band that rises from the lower corner by the pole.'),
  bordure: old('Bordure', 'A frame around the edge.'),
  lozenge: old('Lozenge', 'A diamond shape.'),
  'hoist-band': recent('Hoist band', 'An upright bar along the pole side.'),
  'hoist-triangle': recent('Hoist triangle', 'A triangle whose base lies along the pole side.'),
  'serrated-hoist-band': recent('Serrated hoist band', 'An upright bar along the pole side with a zigzag edge.'),

  // Charges
  mullet: old('Mullet', 'A star with straight-sided points, five unless stated otherwise.'),
  roundel: old('Roundel', 'A plain filled circle.'),
  annulet: old('Annulet', 'A plain ring.'),
  crescent: old('Crescent', 'A curved moon shape, with its horns pointing up unless stated otherwise.'),
  increscent: old('Increscent', 'A crescent whose horns point toward the pole side.'),
  decrescent: old('Decrescent', 'A crescent whose horns point away from the pole side.'),
  sun: old('Sun', 'A disc with rays around it.'),
  'cross-couped': old('Cross couped', 'A cross whose arms stop short of the edges, like a plus sign.'),
  triangle: old('Triangle', 'A three-sided shape, resting on one side unless stated otherwise.'),
  billet: old('Billet', 'A small upright rectangle.'),
  'maple-leaf': recent('Maple leaf', 'A pointed leaf, best known from the flag of Canada.'),
  trefoil: old('Trefoil', 'A leaf of three round parts, like clover.'),
  slipped: old('Slipped', 'Shown with its stem.'),
  'fleur-de-lis': old('Fleur-de-lis', 'A stylized lily with three petals held together by a band.'),
  tree: old('Tree', 'A whole tree, usually named by its kind, such as an oak or a fir.'),
  'ear-of-wheat': old('Ear of wheat', 'One stalk of wheat with its grains; a whole sheaf is called a garb.'),
  eagle: old('Eagle', 'The most common bird of heraldry, usually shown displayed.'),
  displayed: old('Displayed', 'Of a bird, seen from the front with its wings spread to the sides.'),
  volant: old('Volant', 'Flying, seen from the side.'),
  naiant: old('Naiant', 'Swimming, so lying level.'),
  hauriant: old('Hauriant', 'Of a fish, standing upright with its head at the top.'),
  escallop: old('Escallop', 'A scallop shell, long worn by pilgrims.'),
  mountain: old('Mountain', 'A hill or peak; heralds more often use a mount, a low green rise along the base.'),
  wavy: old('Wavy', 'With an edge that curves up and down, the usual sign for water.'),
  sailboat: recent('Sailboat', 'A boat with sails; the ship of classic heraldry is an old galley called a lymphad.'),
  anchor: old('Anchor', 'A ship’s anchor, shown upright with its ring at the top.'),
  tower: old('Tower', 'A single stone tower with battlements, which heralds tell apart from a castle.'),
  crown: old('Crown', 'A royal headpiece, of which heralds tell many kinds apart.'),
  key: old('Key', 'A key, usually described by the way it lies and the way its teeth point.'),
  palewise: old('Palewise', 'Standing upright.'),
  sword: old('Sword', 'A plain straight sword with a crosspiece.'),
  erect: old('Erect', 'Upright.'),
  cogwheel: recent('Cogwheel', 'A toothed wheel from a machine, common in the arms of industrial towns.'),
  wheel: old('Wheel', 'A cart wheel, described by its number of spokes.'),
  heart: old('Heart', 'A heart as on a playing card.'),
  demi: old('Demi', 'Only half of a figure, usually the upper half.'),

  // Layout names not covered above
  'horizontal-triband': recent('Horizontal triband', 'A flag of three level stripes.'),
  'vertical-triband': recent('Vertical triband', 'A flag of three upright stripes.'),
  bicolor: recent('Bicolor', 'A flag of two stripes, level or upright.'),
  'plain-charge': recent('Plain field with a charge', 'A flag of one color with a symbol on it.'),
  'centered-cross': recent('Centered cross', 'An upright cross whose arms meet in the middle of the flag.'),
  'multi-stripe': recent('Multi-stripe', 'A flag of four or more stripes.'),
  quartered: recent('Quartered', 'Divided into four rectangles, which heralds call quarterly.'),
  diagonal: recent('Diagonal division', 'A flag divided in two by a diagonal line.'),
  border: recent('Border', 'A frame around the edge, which heralds call a bordure.'),
  'diagonal-triband': recent('Diagonal triband', 'A flag with a diagonal band between two colors.'),
  'stripes-canton': recent('Stripes with a canton', 'A striped flag with a box in the upper corner by the pole.'),
  'hoist-triangle-stripes': recent('Hoist triangle with stripes', 'A flag of level stripes with a triangle at the pole.'),
  'hoist-band-stripes': recent('Hoist band with stripes', 'A flag of level stripes with an upright bar at the pole.'),
  'bicolor-canton': recent('Canton on a bicolor', 'A flag of two level stripes with a box in the upper corner by the pole.'),
  'cross-quarters': recent('Cross with quarters', 'An upright cross between four rectangles of more than one color.'),
  'cross-saltire': recent('Cross and saltire', 'An upright cross laid over a diagonal one.'),
  'fimbriated-triband': recent('Fimbriated triband', 'A flag of three stripes kept apart by thin edging.'),
  'hoist-trapezoid': ours('Hoist trapezoid', 'A shape with its long side along the pole that narrows to a flat end.'),
  'corner-rays': ours('Rays from a corner', 'Bands that start together in one corner of the flag and widen as they go.'),
  'wavy-stripes': recent('Wavy stripes', 'Stripes whose edges curve up and down, which heralds call wavy.'),
  'pile-bicolor': recent('Pile on a bicolor', 'A long triangle that runs from one side of the flag to the other between two colors.'),
  disc: recent('Disc', 'A plain filled circle, which heralds call a roundel.'),
  'saltire-per-saltire': recent('Saltire on a per-saltire field', 'A diagonal cross laid along the lines that divide the flag into four triangles.'),
} satisfies Record<string, GlossaryEntry>;

export type GlossaryKey = keyof typeof ENTRIES;

/** Every heraldic or flag-studies term used in the interface. Layout ids are all keys. */
export const GLOSSARY: Readonly<Record<GlossaryKey, GlossaryEntry>> = ENTRIES;

export const isGlossaryKey = (key: string): key is GlossaryKey => Object.hasOwn(ENTRIES, key);
