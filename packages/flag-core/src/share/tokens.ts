/**
 * Short forms used inside share links. Part of link format 1: links in the wild depend on every pair.
 * Never change or remove one. Adding a pair is safe for old links: anything without a short form is
 * written in full with a "~" in front, and that spelling stays readable.
 */

/** Property names of a flag document, at any depth. */
export const KEYS: Readonly<Record<string, string>> = {
  v: 'v', name: 'n', ratio: 'r', palette: 'p', field: 'f', overlays: 'o', charges: 'c',
  h: 'h', w: 'w', x: 'x', y: 'y',
  type: 't', colors: 'k', color: 'l', id: 'i', region: 'g', fimbriation: 'e', width: 'd',
  orientation: 'a', count: 'm', weights: 'q', direction: 'b', columns: 'u', rows: 'j', rays: 'z',
  depth: 'D', base: 'B', from: 'F', length: 'L', serration: 'S', teeth: 'T',
  charge: 'C', size: 's', rotation: 'R', arrangement: 'A', spacing: 'P', angle: 'G',
  radius: 'Q', start: 'U', orient: 'O', to: 'E',
  // Added after the first links.
  hidden: 'H',
  wave: 'W', corner: 'K', end: 'N', offset: 'M',
};

/** Fixed words that appear as values of `CODED_KEYS`. */
export const WORDS: Readonly<Record<string, string>> = {
  plain: 'p', stripes: 's', quartered: 'q', 'per-saltire': 'x', diagonal: 'd', checky: 'c', gyronny: 'g',
  horizontal: 'h', vertical: 'v', bend: 'b', 'bend-sinister': 'B',
  hoist: 'H', fly: 'F', top: 'T', bottom: 'O',
  canton: 'C', cross: 'X', 'nordic-cross': 'N', saltire: 'S', pall: 'Y', 'hoist-triangle': 'A', chevron: 'V',
  pile: 'P', border: 'R', 'hoist-band': 'D', lozenge: 'L', fess: 'E', pale: 'I',
  single: '1', row: 'r', ring: 'o', arc: 'a', upright: 'u', outward: 'w',
  'star-5': '5', 'star-6': '6', 'star-7': '7', disc: 'i', crescent: 'm', sun: 'n', triangle: 't',
  diamond: 'k', square: 'e',
  // Added after the first links.
  'corner-rays': 'G', 'hoist-trapezoid': 'Z',
  'lower-hoist': 'j', 'upper-hoist': 'J', 'lower-fly': 'l', 'upper-fly': 'U',
};

/** Properties whose string values come from `WORDS`. Names and layer ids are always written as they are. */
export const CODED_KEYS: ReadonlySet<string> = new Set([
  'type', 'orientation', 'direction', 'from', 'orient', 'charge',
  // Added after the first links.
  'corner',
]);

/**
 * Text that deflate may refer back to, so that short documents pack well (it halves a typical link).
 * Frozen: changing a single character breaks every existing link. An improved one needs a new link format.
 */
export const DICTIONARY = [
  '0.3333333333333333,0.6666666666666666,0.16666666666666666,0.06666666666666667,',
  '"t":"o","m":12,"Q":0.3,"U":0,"O":"w"},"t":"a","m":5,"Q":0.3,"F":-60,"E":60,"O":"u"},',
  '"t":"r","m":5,"P":0.15,"G":0}},"S":{"T":7,"D":0.1},"u":6,"j":4,"z":8,"b":"B","b":"b",',
  '{"i":"hoist-triangle","t":"A","D":0.45,"B":1,"l":2},{"i":"pall","t":"Y","x":0.5,"d":0.24,"l":3},',
  '{"i":"chevron","t":"V","F":"H","D":0.55,"d":0.2,"l":1},{"i":"pile","t":"P","F":"H","L":1,"B":1,"l":1},',
  '{"i":"bend","t":"b","b":"b","d":0.25,"l":1},{"i":"border","t":"R","d":0.1,"l":1},{"i":"lozenge","t":"L","w":0.8,"h":0.8,"l":1},',
  '{"i":"hoist-band","t":"D","d":0.4,"l":1},{"i":"saltire","t":"S","d":0.2,"l":1},{"i":"cross","t":"X","g":"canton","d":0.2,"l":1},',
  '{"i":"nordic-cross","t":"N","x":0.36,"d":0.18,"l":1,"e":{"l":2,"d":0.04}},{"i":"canton","t":"C","w":0.4,"h":0.5,"l":1}],',
  '"C":"m","C":"n","C":"X","C":"i","c":[{"i":"disc","C":"i","x":0.5,"y":0.5,"s":0.6,"R":0,"A":{"t":"1"},"k":[1]},',
  '{"i":"star","C":"5","x":0.25,"y":0.25,"s":0.3,"R":0,"A":{"t":"1"},"k":[2]}]}',
  '7B1E2B6B2C911111110B1F4B6CACE414532DF77F00007A3D0039A6CE1126FCD116FFFFFF000000',
  '"f":{"t":"q","k":[0,1,2,3]}}"f":{"t":"d","b":"b","k":[0,1]}}"f":{"t":"s","a":"h","m":3,"q":[1,2,1],"k":[0,1,0]}}',
  '"f":{"t":"s","a":"v","m":3,"k":[0,1,2]}}"f":{"t":"s","a":"h","m":2,"k":[0,1]},"o":[{"i":"',
  '"f":{"t":"p","k":[0]},"o":[{"i":"","f":{"t":"p","k":[0]},"c":[{"i":"',
  '{"v":1,"n":"","r":{"h":1,"w":2},"p":"{"v":1,"n":"","r":{"h":3,"w":5},"p":"{"v":1,"n":"","r":{"h":2,"w":3},"p":"FFFFFF',
].join('');
