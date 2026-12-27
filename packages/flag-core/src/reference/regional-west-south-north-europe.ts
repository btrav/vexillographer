import {
  arc, bend, border, canton, charge, cross, diagonal, disc, flag, GROUND_PREFIX, halfDisc, hoistBand, level, nordicCross, plain,
  quartered, repeating, ring, row, saltire, star, upright, wavy, type ChargeInput, type FieldInput, type OverlayInput,
} from './encode';
import { city, regional, type SubnationalFlag } from './subnational';

const W = '#FFFFFF';
const K = '#000000';
const ARMS = 'The coat of arms is left out.';
const ES = 'Spain';
const IT = 'Italy';
const FR = 'France';
const PT = 'Portugal';
const UK = 'the United Kingdom';
const IE = 'Ireland';

type Point = readonly [x: number, y: number];

/** A straight bar of the given width from `a` to `b`, both in flag heights, laid as a row of squares. `aspect` is the flag's width in heights. */
const bar = (aspect: number, a: Point, b: Point, width: number, color: string): ChargeInput => {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const length = Math.hypot(dx, dy);
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
  const count = Math.ceil(length / width - 1e-6);
  return charge('square', (a[0] + b[0]) / 2 / aspect, (a[1] + b[1]) / 2, width / 0.8, color, {
    id: `${GROUND_PREFIX}bar`,
    rotation: angle,
    ...(count > 1 ? row(count, (length - width) / (count - 1), angle) : {}),
  });
};

/** The same symbol at several places, given as fractions of the flag. */
const scatter = (kind: string, size: number, color: string | string[], at: readonly Point[], rotation = 0): ChargeInput[] =>
  at.map(([x, y]) => charge(kind, x, y, size, color, { rotation }));

/** A plain block that stands for a shield. */
const shield = (x: number, y: number, size: number, color: string): ChargeInput => charge('square', x, y, size, color, { id: 'shield' });

/** Four red stripes on yellow, as in the arms of Aragon. */
const senyera = (): FieldInput => repeating(9, ['#FCDD09', '#DA121A']);

const chevron = (depth: number, width: number, color: string): OverlayInput => ({ type: 'chevron', from: 'bottom', depth, width, color });

/** A chevron on a 3:5 flag with its point at height `y`, as two bars. Unlike the overlay, several of these run parallel. */
const rafters = (y: number, width: number, color: string): ChargeInput[] => {
  const [middle, slope] = [5 / 6, 0.6];
  // Each bar runs a little past the middle, so that the two close to a sharp point.
  const past = ((width / 2) * slope) / Math.hypot(1, slope);
  return [-1, 1].map((side) => bar(5 / 3, [middle + side * 0.9, y + 0.9 * slope], [middle - side * past, y - past * slope], width, color));
};

/** Five round petals and a round heart. */
const rose = (x: number, y: number, size: number, petals: string, heart: string): ChargeInput[] => [
  disc(x, y, size * 0.44, petals, { id: 'petals', ...ring(5, size * 0.27) }),
  disc(x, y, size * 0.24, heart, { id: 'rose-heart' }),
];

/** Two above one, the usual way to set three symbols. */
const TWO_ONE: readonly Point[] = [[0.3, 0.29], [0.7, 0.29], [0.5, 0.71]];

const SPAIN: readonly SubnationalFlag[] = [
  regional(ES, flag('es-andalusia', 'Andalusia', [2, 3], level(['#006633', W, '#006633']), [], { note: ARMS })),
  regional(ES, flag('es-aragon', 'Aragon', [2, 3], senyera(), [], { note: 'The coat of arms near the hoist is left out.' })),
  regional(ES, flag('es-asturias', 'Asturias', [2, 3], plain('#0066CC'), [charge('cross', 0.42, 0.5, 0.7, '#F7D417')], {
    note: 'A plain cross stands in for the jeweled Victory Cross, which has a longer foot and the letters alpha and omega hanging from it.',
  })),
  regional(ES, flag('es-balearic-islands', 'the Balearic Islands', [2, 3], senyera(), [canton(1 / 3, 0.5, '#6A2C7A'), charge('tower', 1 / 6, 0.25, 0.36, W)], {
    note: 'A single tower stands in for the castle with five towers.',
  })),
  regional(ES, flag('es-canary-islands', 'the Canary Islands', [2, 3], upright([W, '#0768A9', '#FFCC00']), [], { note: ARMS })),
  regional(ES, flag('es-cantabria', 'Cantabria', [2, 3], level([W, '#DA121A']), [], { note: ARMS })),
  regional(ES, flag('es-castile-and-leon', 'Castile and León', [76, 99], quartered('#DA121A', W, W, '#DA121A'),
    scatter('tower', 0.38, '#FCDD09', [[0.25, 0.25], [0.75, 0.75]]), {
      note: 'The purple lions in the two white quarters are left out, and a plain tower stands in for each three-towered castle.',
    })),
  regional(ES, flag('es-castilla-la-mancha', 'Castilla-La Mancha', [1, 2], upright(['#A0132A', W]), [charge('tower', 0.25, 0.5, 0.6, '#F1BF31')], {
    note: 'A plain tower stands in for the castle with three towers.',
  })),
  regional(ES, flag('es-catalonia', 'Catalonia', [2, 3], senyera())),
  regional(ES, flag('es-extremadura', 'Extremadura', [2, 3], level(['#00A94F', W, K]), [], { note: ARMS })),
  regional(ES, flag('es-galicia', 'Galicia', [2, 3], plain(W), [bend('bend', 0.25, '#0099CC')], { note: ARMS })),
  regional(ES, flag('es-la-rioja', 'La Rioja', [2, 3], level(['#E10600', W, '#00A551', '#FFD500']), [], { note: ARMS })),
  regional(ES, flag('es-community-of-madrid', 'the Community of Madrid', [2, 3], plain('#C8102E'), [
    star(0.5, 0.36, 0.2, W, row(4, 0.29)), star(0.5, 0.64, 0.2, W, row(3, 0.29)),
  ])),
  regional(ES, flag('es-murcia', 'the Region of Murcia', [2, 3], plain('#9C1C2D'), [
    charge('tower', 0.17, 0.18, 0.2, '#FFCC00', row(2, 0.24)), charge('tower', 0.17, 0.43, 0.2, '#FFCC00', row(2, 0.24)),
    charge('crown', 0.77, 0.46, 0.14, '#FFCC00'), charge('crown', 0.77, 0.6, 0.14, '#FFCC00', row(3, 0.17)),
    charge('crown', 0.77, 0.74, 0.14, '#FFCC00', row(2, 0.17)), charge('crown', 0.77, 0.88, 0.14, '#FFCC00'),
  ], { note: 'Plain towers and crowns stand in for the four castles and seven royal crowns.' })),
  regional(ES, flag('es-navarre', 'Navarre', [2, 3], plain('#D4121E'), [
    charge('ring', 0.5, 0.55, 0.42, '#F7C600'), charge('cross', 0.5, 0.55, 0.34, '#F7C600'), charge('crown', 0.5, 0.24, 0.2, '#F7C600'),
  ], { note: 'A ring and a cross stand in for the golden chains of the coat of arms.' })),
  regional(ES, flag('es-basque-country', 'the Basque Country', [14, 25], plain('#D52B1E'), [saltire(0.154, '#009B48'), cross(0.154, W)])),
  regional(ES, flag('es-valencian-community', 'the Valencian Community', [2, 3], senyera(), [hoistBand(0.26, '#E3B21B'), hoistBand(0.18, '#0071BC')], {
    note: 'A plain gold strip stands in for the jeweled crown between the blue band and the stripes.',
  })),
  regional(ES, flag('es-ceuta', 'Ceuta', [2, 3], { type: 'gyronny', rays: 8, colors: [K, W] }, [], { note: ARMS })),
  regional(ES, flag('es-melilla', 'Melilla', [2, 3], plain('#6CB4EE'), [shield(0.5, 0.52, 0.44, '#1F4E9E')], {
    note: 'The coat of arms is reduced to a plain block in one color.',
  })),
  regional(ES, flag('es-tenerife', 'Tenerife', [2, 3], plain('#003DA5'), [saltire(0.2, W)])),
  regional(ES, flag('es-gran-canaria', 'Gran Canaria', [2, 3], diagonal('bend-sinister', '#FFDD00', '#0066B3'), [], { note: ARMS })),
  city(ES, flag('es-city-madrid', 'Madrid', [2, 3], plain('#9B1B3B'), [shield(0.5, 0.54, 0.4, W), charge('tree', 0.5, 0.54, 0.28, '#2E7D32')], {
    note: 'The coat of arms is reduced to a white block with a green tree; the bear, the starry border and the crown are left out.',
  })),
  city(ES, flag('es-city-barcelona', 'Barcelona', [2, 3], quartered(W, '#FCDD09', '#FCDD09', W), [
    bar(1.5, [0, 0.25], [0.75, 0.25], 0.12, '#DA121A'), bar(1.5, [0.375, 0], [0.375, 0.5], 0.12, '#DA121A'),
    bar(1.5, [0.75, 0.75], [1.5, 0.75], 0.12, '#DA121A'), bar(1.5, [1.125, 0.5], [1.125, 1], 0.12, '#DA121A'),
    ...[0, 1, 2, 3].flatMap((i) => {
      const x = (0.75 / 9) * (2 * i + 1.5);
      return [
        bar(1.5, [0.75 + x, 0], [0.75 + x, 0.5], 0.75 / 9, '#DA121A'),
        bar(1.5, [x, 0.5], [x, 1], 0.75 / 9, '#DA121A'),
      ];
    }),
  ])),
  city(ES, flag('es-city-bilbao', 'Bilbao', [2, 3], plain(W), [canton(1 / 3, 0.5, '#DA121A')])),
  city(ES, flag('es-city-san-sebastian', 'San Sebastián', [2, 3], plain(W), [canton(1 / 3, 0.5, '#0055A4')])),
  city(ES, flag('es-city-malaga', 'Málaga', [2, 3], upright(['#6C2C85', '#00843D']), [], { note: ARMS })),
  city(ES, flag('es-city-granada', 'Granada', [2, 3], level(['#C8102E', '#00843D']), [], { note: ARMS })),
  city(ES, flag('es-city-almeria', 'Almería', [2, 3], plain(W), [cross(0.2, '#DA121A')])),
];

const ITALY: readonly SubnationalFlag[] = [
  regional(IT, flag('it-abruzzo', 'Abruzzo', [2, 3], plain('#0F5FAE'), [shield(0.5, 0.5, 0.6, W), bar(1.5, [0.6, 0.65], [0.9, 0.35], 0.13, '#009246')], {
    note: 'The shield is drawn as a white block with a green diagonal; its light blue corner and the lettering are left out.',
  })),
  regional(IT, flag('it-aosta-valley', 'the Aosta Valley', [2, 3], upright([K, '#E4002B']))),
  regional(IT, flag('it-basilicata', 'Basilicata', [2, 3], plain('#1C57A5'), [shield(0.5, 0.5, 0.66, W), charge('waves', 0.5, 0.5, 0.46, '#1C57A5')], {
    note: 'The shield is a plain white block, and its four wavy blue bands are drawn as generic waves.',
  })),
  regional(IT, flag('it-campania', 'Campania', [2, 3], plain(W), [
    shield(0.5, 0.5, 0.64, '#8A8A8A'), charge('square', 0.5, 0.5, 0.61, W, { id: 'shield-white' }), bar(1.5, [0.59, 0.34], [0.91, 0.66], 0.14, '#D2232A'),
  ], { note: 'The shield with its red diagonal band is drawn as a square, and its crown is left out.' })),
  regional(IT, flag('it-emilia-romagna', 'Emilia-Romagna', [2, 3], plain(W), [charge('square', 0.5, 0.5, 0.7, '#00954C', { id: 'emblem' })], {
    note: 'The green emblem is drawn as a plain square, without the wavy edge that stands for the River Po.',
  })),
  regional(IT, flag('it-friuli-venezia-giulia', 'Friuli-Venezia Giulia', [2, 3], plain('#1560AC'), [charge('eagle', 0.5, 0.5, 0.74, '#FFD300')], {
    note: 'The golden eagle is drawn as a plain spread eagle, without the red and white wall crown in its claws.',
  })),
  regional(IT, flag('it-liguria', 'Liguria', [2, 3], upright(['#009A49', '#E1251B', '#0072BC']), [charge('ship', 0.5, 0.52, 0.42, W)], {
    note: 'A generic ship stands in for the silver sailing ship of the coat of arms.',
  })),
  regional(IT, flag('it-lombardy', 'Lombardy', [2, 3], plain('#009640'), [
    disc(0.5, 0.5, 0.3, W, { id: 'petals', ...ring(4, 0.19) }), disc(0.5, 0.5, 0.26, W, { id: 'petals-heart' }),
  ], { note: 'Four round petals stand in for the curving outline of the Camunian rose.' })),
  regional(IT, flag('it-marche', 'the Marche', [2, 3], plain(W), [
    shield(0.5, 0.5, 0.72, '#009A44'), charge('square', 0.5, 0.5, 0.62, W, { id: 'shield-white' }), charge('bird', 0.5, 0.5, 0.42, '#009A44'),
  ], { note: 'A plain bird stands in for the woodpecker, the shield is drawn as a square, and its black letter M is left out.' })),
  regional(IT, flag('it-molise', 'Molise', [2, 3], plain('#1A4F9C'), [
    shield(0.5, 0.5, 0.68, '#DA251D'), bar(1.5, [0.55, 0.3], [0.95, 0.7], 0.12, W), charge('star-8', 0.58, 0.35, 0.14, W),
  ], { note: 'The shield is drawn as a square, and the lettering is left out.' })),
  regional(IT, flag('it-piedmont', 'Piedmont', [2, 3], plain('#D7141A'), [
    cross(0.2, W), border(0.05, '#0052A5'),
    bar(1.5, [0.05, 0.17], [1.45, 0.17], 0.07, '#0052A5'),
    ...[0.3, 0.75, 1.2].map((x) => bar(1.5, [x, 0.17], [x, 0.36], 0.09, '#0052A5')),
  ], { note: 'The three-pointed blue label is drawn with straight points, and the fringe and orange ribbon are left out.' })),
  regional(IT, flag('it-sardinia', 'Sardinia', [2, 3], plain(W), [
    cross(0.2, '#DA121A'), ...scatter('disc', 0.24, K, [[0.217, 0.2], [0.783, 0.2], [0.217, 0.8], [0.783, 0.8]]),
    ...([[0.325, 0.17], [1.175, 0.17], [0.325, 0.77], [1.175, 0.77]] as const).map(([x, y]) => bar(1.5, [x - 0.11, y], [x + 0.11, y], 0.045, W)),
  ], { note: 'Black discs with a white band stand in for the four Moors’ heads.' })),
  regional(IT, flag('it-sicily', 'Sicily', [2, 3], diagonal('bend', '#FFDD00', '#D8222B'), [disc(0.5, 0.5, 0.24, '#E8B88A')], {
    note: 'A plain disc stands in for the three-legged figure with the head of Medusa.',
  })),
  regional(IT, flag('it-trentino-south-tyrol', 'Trentino-South Tyrol', [2, 3], level([W, '#0F5FAE']), [], { note: ARMS })),
  regional(IT, flag('it-south-tyrol', 'South Tyrol', [2, 3], level([W, '#D2232A']), [], { note: 'The coat of arms with the red eagle of Tyrol is left out.' })),
  regional(IT, flag('it-tuscany', 'Tuscany', [2, 3], level(['#E2231A', W, '#E2231A'], [1, 3, 1]), [], {
    note: 'The silver winged horse and the lettering are left out.',
  })),
  regional(IT, flag('it-umbria', 'Umbria', [2, 3], plain('#009246'), [
    ...[0.5, 0.75, 1].map((x) => bar(1.5, [x, 0.22], [x, 0.78], 0.22, W)),
    ...[0.5, 0.75, 1].map((x) => bar(1.5, [x, 0.25], [x, 0.75], 0.16, '#DA251D')),
  ], { note: 'Three plain red bars edged in white stand in for the stylized tall candles of Gubbio.' })),
  city(IT, flag('it-city-rome', 'Rome', [2, 3], upright(['#8E1B2E', '#F0B323']))),
  city(IT, flag('it-city-milan', 'Milan', [2, 3], plain(W), [cross(0.2, '#E4002B')])),
  city(IT, flag('it-city-genoa', 'Genoa', [2, 3], plain(W), [cross(0.2, '#D2001F')])),
  city(IT, flag('it-city-florence', 'Florence', [2, 3], plain(W), [charge('fleur-de-lis', 0.5, 0.5, 0.78, '#DA121A')], {
    note: 'A plain fleur-de-lis stands in for the Florentine lily, which also has two budding stems.',
  })),
  city(IT, flag('it-city-venice', 'Venice', [2, 3], plain('#A6192E'), [border(0.05, '#E9B72F'), disc(0.5, 0.5, 0.5, '#E9B72F')], {
    note: 'A plain gold disc stands in for the winged lion of Saint Mark, and the ornaments and the long tails at the fly are left out.',
  })),
  city(IT, flag('it-city-naples', 'Naples', [2, 3], level(['#FFCC00', '#D2001F']))),
  city(IT, flag('it-city-verona', 'Verona', [2, 3], plain('#1C4C9C'), [cross(0.2, '#FFD100')])),
  city(IT, flag('it-city-parma', 'Parma', [2, 3], plain('#FFD100'), [cross(0.2, '#1C4C9C')])),
  city(IT, flag('it-city-trieste', 'Trieste', [2, 3], plain('#D2001F'), [charge('fleur-de-lis', 0.5, 0.5, 0.78, W)], {
    note: 'A fleur-de-lis stands in for the white halberd of Saint Sergius.',
  })),
  city(IT, flag('it-city-siena', 'Siena', [2, 3], level([W, K]))),
  city(IT, flag('it-city-lucca', 'Lucca', [2, 3], level([W, '#D2001F']))),
  city(IT, flag('it-city-pisa', 'Pisa', [2, 3], plain('#D2001F'), [charge('cross', 0.5, 0.5, 0.74, W)], {
    note: 'A plain cross stands in for the Pisan cross, whose arms widen and end in small balls.',
  })),
];

const FLEUR_THREE = scatter('fleur-de-lis', 0.36, '#FFD100', TWO_ONE);
const FRENCH_BLUE = '#1C3F94';
const FLEUR_FIELD: readonly ChargeInput[] = [0.52, 0.88].flatMap((y, i) => charge('fleur-de-lis', 0.5, y, 0.22, '#FFD100', row(i ? 4 : 5, 0.29)));

const FRANCE: readonly SubnationalFlag[] = [
  regional(FR, flag('fr-brittany', 'Brittany', [2, 3], repeating(9, [K, W]), [
    canton(0.4, 4 / 9, W), ...[0.09, 0.222, 0.354].map((y, i) => charge('diamond', 0.2, y, 0.09, K, row(i === 1 ? 3 : 4, 0.135))),
  ], { note: 'Small diamonds stand in for the eleven ermine spots of the canton.' })),
  regional(FR, flag('fr-corsica', 'Corsica', [2, 3], plain(W), [disc(0.5, 0.5, 0.6, K), bar(1.5, [0.48, 0.4], [1.04, 0.4], 0.09, W)], {
    note: 'A black disc with a white band stands in for the Moor’s head.',
  })),
  regional(FR, flag('fr-normandy', 'Normandy', [2, 3], plain('#D3131E'), [
    bar(1.5, [0.4, 0.3], [1.1, 0.3], 0.2, '#FFD100'), bar(1.5, [0.4, 0.7], [1.1, 0.7], 0.2, '#FFD100'),
  ], { note: 'Two plain gold bars stand in for the two walking lions.' })),
  regional(FR, flag('fr-alsace', 'Alsace', [2, 3], level(['#E2001A', W]), [], {
    versionNote: 'This is the traditional red and white flag, not a banner of the arms of Alsace.',
  })),
  regional(FR, flag('fr-languedoc', 'Languedoc', [2, 3], plain('#D3131E'), [
    bar(1.5, [0.39, 0.5], [1.11, 0.5], 0.24, '#FFD100'), bar(1.5, [0.75, 0.14], [0.75, 0.86], 0.24, '#FFD100'),
    bar(1.5, [0.45, 0.5], [1.05, 0.5], 0.12, '#D3131E'), bar(1.5, [0.75, 0.2], [0.75, 0.8], 0.12, '#D3131E'),
    ...[-18.4, 0, 18.4].map((start) => disc(0.5, 0.5, 0.08, '#FFD100', ring(4, start ? 0.38 : 0.39, start))),
  ], { note: 'The Occitan cross is drawn with straight arms instead of flared, pointed ones.' })),
  regional(FR, flag('fr-provence', 'Provence', [2, 3], { type: 'stripes', orientation: 'vertical', count: 9, colors: ['#FCDD09', '#DA121A'] })),
  regional(FR, flag('fr-savoy', 'Savoy', [2, 3], plain('#D3131E'), [cross(0.2, W)])),
  regional(FR, flag('fr-burgundy', 'Burgundy', [2, 3], quartered('#D3131E', '#D3131E', '#D3131E', '#D3131E'), [
    ...([[0.375, 0.25], [1.125, 0.75]] as const).flatMap(([x, y]) => [
      bar(1.5, [x - 0.32, y], [x + 0.32, y], 0.4, FRENCH_BLUE),
      ...scatter('fleur-de-lis', 0.16, '#FFD100', [[(x - 0.17) / 1.5, y - 0.09], [(x + 0.17) / 1.5, y - 0.09], [x / 1.5, y + 0.1]]),
    ]),
    ...([[1.125, 0.25], [0.375, 0.75]] as const).flatMap(([x, y]) => [
      bar(1.5, [x - 0.32, y], [x + 0.32, y], 0.4, '#FFD100'),
      bar(1.5, [x - 0.15, y - 0.15], [x + 0.15, y + 0.15], 0.1, FRENCH_BLUE),
    ]),
  ], { note: 'The blue and gold diagonal stripes are reduced to one band in each quarter, and the borders are plain red without their white parts.' })),
  regional(FR, flag('fr-picardy', 'Picardy', [2, 3], quartered(FRENCH_BLUE, W, W, FRENCH_BLUE),
    scatter('fleur-de-lis', 0.18, '#FFD100', [[0.15, 0.14], [0.35, 0.14], [0.25, 0.36], [0.65, 0.64], [0.85, 0.64], [0.75, 0.86]]), {
      note: 'The three red lions in each white quarter are left out, and the blue quarters hold fewer fleurs-de-lis than they should.',
    })),
  regional(FR, flag('fr-lorraine', 'Lorraine', [2, 3], plain('#FFD100'), [
    bend('bend', 0.28, '#D3131E'), charge('eagle', 0.5, 0.5, 0.2, W, { rotation: 34, ...row(3, 0.42, 33.7) }),
  ], { note: 'Small spread eagles stand in for the three eaglets without beaks or feet.' })),
  regional(FR, flag('fr-auvergne', 'Auvergne', [2, 3], plain('#FFD100'), [
    bar(1.5, [0.42, 0.33], [1.08, 0.33], 0.34, '#009246'), ...[0.51, 0.75, 0.99].map((x) => bar(1.5, [x, 0.4], [x, 0.84], 0.18, '#009246')),
    bar(1.5, [0.45, 0.33], [1.05, 0.33], 0.28, '#D3131E'), ...[0.51, 0.75, 0.99].map((x) => bar(1.5, [x, 0.4], [x, 0.81], 0.12, '#D3131E')),
  ], { note: 'The red church banner with its green fringe is drawn from plain blocks, without its rings.' })),
  regional(FR, flag('fr-artois', 'Artois', [2, 3], plain(FRENCH_BLUE), [
    ...FLEUR_FIELD,
    bar(1.5, [0, 0.13], [1.5, 0.13], 0.12, '#D3131E'), ...[0.25, 0.75, 1.25].map((x) => bar(1.5, [x, 0.13], [x, 0.38], 0.15, '#D3131E')),
  ], { note: 'The nine small gold castles on the red label are left out, and there are fewer fleurs-de-lis than there should be.' })),
  regional(FR, flag('fr-anjou', 'Anjou', [2, 3], plain(FRENCH_BLUE), [border(0.1, '#D3131E'), ...FLEUR_THREE])),
  regional(FR, flag('fr-berry', 'Berry', [2, 3], plain(FRENCH_BLUE), [border(0.08, '#D3131E'), ...FLEUR_THREE], {
    note: 'The red border has a scalloped inner edge that is drawn straight here.',
  })),
  regional(FR, flag('fr-ile-de-france', 'Île-de-France', [2, 3], plain(FRENCH_BLUE), [...FLEUR_THREE])),
  regional(FR, flag('fr-orleanais', 'the Orléanais', [2, 3], plain(FRENCH_BLUE), [
    ...scatter('fleur-de-lis', 0.32, '#FFD100', [[0.3, 0.48], [0.7, 0.48], [0.5, 0.79]]),
    bar(1.5, [0.35, 0.11], [1.15, 0.11], 0.05, W), ...[0.45, 0.75, 1.05].map((x) => bar(1.5, [x, 0.11], [x, 0.24], 0.07, W)),
  ])),
  regional(FR, flag('fr-dauphine', 'the Dauphiné', [2, 3], plain('#FFD100'), [charge('fish', 0.5, 0.5, 0.72, '#1C6FB8')], {
    note: 'A generic fish stands in for the curved heraldic dolphin with its red fins.',
  })),
  regional(FR, flag('fr-champagne', 'Champagne', [2, 3], plain(FRENCH_BLUE), [bend('bend', 0.2, W, ['#FFD100', 0.06])], {
    note: 'The gold bands beside the white one are drawn plain, without their pattern of small crutch shapes.',
  })),
  regional(FR, flag('fr-franche-comte', 'Franche-Comté', [2, 3], plain('#1C57A5'), [
    ...[0.14, 0.38, 0.62, 0.86].map((y, i) => charge('square', 0.5, y, 0.09, '#FFD100', { id: 'billets', ...row(i % 2 ? 5 : 6, 0.25) })),
  ], { note: 'The golden lion is left out, and small squares stand in for the upright gold bricks around it.' })),
  regional(FR, flag('fr-limousin', 'Limousin', [2, 3], plain(W), [
    border(0.1, '#D3131E'), ...[0.26, 0.5, 0.74].map((y, i) => charge('diamond', 0.5, y, 0.13, K, row(i === 1 ? 4 : 5, 0.24))),
  ], { note: 'Small diamonds stand in for the ermine spots.' })),
  regional(FR, flag('fr-gascony', 'Gascony', [2, 3], quartered('#1C57A5', '#D3131E', '#D3131E', '#1C57A5'),
    scatter('wheat-ear', 0.38, '#FFD100', [[0.75, 0.25], [0.25, 0.75]]), {
      note: 'The white lions in the blue quarters are left out, and single ears of wheat stand in for the bound sheaves.',
    })),
  city(FR, flag('fr-city-paris', 'Paris', [2, 3], upright(['#0055A4', '#E1000F']))),
  city(FR, flag('fr-city-marseille', 'Marseille', [2, 3], plain(W), [cross(0.2, '#2E9BD6')])),
  city(FR, flag('fr-city-lyon', 'Lyon', [2, 3], level([FRENCH_BLUE, '#D3131E'], [1, 2]), [charge('fleur-de-lis', 0.5, 1 / 6, 0.24, '#FFD100', row(3, 0.45))], {
    note: 'The white lion on the red part is left out.',
  })),
  city(FR, flag('fr-city-nice', 'Nice', [2, 3], plain(W), [charge('eagle', 0.5, 0.42, 0.66, '#D3131E'), disc(0.5, 0.84, 0.18, '#2E8B57', { id: 'hills', ...row(3, 0.16) })], {
    note: 'A plain spread eagle stands in for the crowned red eagle, the three hills are plain discs, and the sea is left out.',
  })),
  city(FR, flag('fr-city-strasbourg', 'Strasbourg', [2, 3], plain(W), [bend('bend', 0.28, '#D3131E')])),
  city(FR, flag('fr-city-saint-malo', 'Saint-Malo', [2, 3], plain('#0055A4'), [canton(13 / 30, 0.4, '#D3131E'), cross(0.2, W), charge('bird', 0.217, 0.2, 0.22, W)], {
    note: 'A small white bird stands in for the walking ermine on the red quarter.',
  })),
  city(FR, flag('fr-city-lille', 'Lille', [2, 3], plain('#D3131E'), [charge('fleur-de-lis', 0.5, 0.5, 0.78, W)])),
];

const PORTUGAL: readonly SubnationalFlag[] = [
  regional(PT, flag('pt-azores', 'the Azores', [2, 3], upright(['#003DA5', W], [2, 3]), [
    charge('eagle', 0.4, 0.6, 0.4, '#FFD100'), star(0.4, 0.62, 0.09, '#FFD100', arc(9, 0.42, -70, 70)), shield(0.09, 0.17, 0.2, W),
    charge('square', 0.09, 0.17, 0.14, '#D3131E', { id: 'shield-red' }),
  ], { note: 'The goshawk is drawn as a plain spread eagle, and the small shield of Portugal as a red and white block.' })),
  regional(PT, flag('pt-madeira', 'Madeira', [2, 3], upright(['#003DA5', '#FFCD00', '#003DA5']), [
    charge('cross', 0.5, 0.5, 0.42, '#D3131E'), charge('cross', 0.5, 0.5, 0.26, W, { id: 'cross-white' }),
  ], { note: 'The Cross of the Order of Christ is drawn with straight arms instead of flared ones.' })),
  city(PT, flag('pt-city-lisbon', 'Lisbon', [2, 3], { type: 'gyronny', rays: 8, colors: [K, W] }, [], { note: ARMS })),
];

const NORDIC_UK = 7 / 20;
const BRITAIN: readonly SubnationalFlag[] = [
  regional(UK, flag('gb-cornwall', 'Cornwall', [3, 5], plain(K), [cross(0.2, W)])),
  regional(UK, flag('gb-devon', 'Devon', [3, 5], plain('#006A4D'), [cross(0.16, W, [K, 0.05])])),
  regional(UK, flag('gb-yorkshire', 'Yorkshire', [3, 5], plain('#0072CE'), [
    charge('star-5', 0.5, 0.5, 0.78, '#009A44', { rotation: 36, id: 'sepals' }), ...rose(0.5, 0.5, 0.66, W, '#FFD100'),
  ], { note: 'The White Rose of York is drawn from plain discs, with a green star for its sepals.' })),
  regional(UK, flag('gb-lancashire', 'Lancashire', [3, 5], plain('#FFD100'), [
    charge('star-5', 0.5, 0.5, 0.78, '#009A44', { rotation: 36, id: 'sepals' }), ...rose(0.5, 0.5, 0.66, '#D3131E', '#FFD100'),
  ], { note: 'The Red Rose of Lancaster is drawn from plain discs, with a green star for its sepals.' })),
  regional(UK, flag('gb-kent', 'Kent', [3, 5], plain('#D3131E'), [disc(0.5, 0.5, 0.56, W)], {
    note: 'A plain white disc stands in for the rearing white horse.',
  })),
  regional(UK, flag('gb-essex', 'Essex', [3, 5], plain('#D3131E'), [charge('sword', 0.5, 0.5, 0.56, W, { rotation: 90, ...row(3, 0.3, 90) })], {
    note: 'Straight white swords stand in for the three curved, notched seaxes with gold hilts.',
  })),
  regional(UK, flag('gb-middlesex', 'Middlesex', [3, 5], plain('#D3131E'), [
    charge('crown', 0.5, 0.17, 0.24, '#FFD100'), charge('sword', 0.5, 0.62, 0.42, W, { rotation: 90, ...row(3, 0.235, 90) }),
  ], { note: 'Straight white swords stand in for the three curved seaxes with gold hilts, and a generic crown for the Saxon one.' })),
  regional(UK, flag('gb-sussex', 'Sussex', [3, 5], plain('#0057B8'), [
    charge('bird', 0.5, 0.2, 0.25, '#FFD100', row(3, 0.45)), charge('bird', 0.5, 0.5, 0.25, '#FFD100', row(2, 0.45)), charge('bird', 0.5, 0.8, 0.25, '#FFD100'),
  ], { note: 'Plain birds stand in for the six martlets, heraldic swallows without feet.' })),
  regional(UK, flag('gb-surrey', 'Surrey', [3, 5], { type: 'checky', columns: 10, rows: 6, colors: ['#FFD100', '#0057B8'] })),
  regional(UK, flag('gb-northumberland', 'Northumberland', [3, 5], { type: 'checky', columns: 8, rows: 2, colors: ['#D3131E', '#FFD100'] }, [], {
    note: 'The line between the upper and lower halves is drawn straight here instead of interlocking like battlements.',
  })),
  regional(UK, flag('gb-county-durham', 'County Durham', [3, 5], level(['#FFD100', '#0057B8']), [
    bar(5 / 3, [5 / 6, 0.14], [5 / 6, 0.5], 0.18, '#0057B8'), bar(5 / 3, [5 / 6 - 0.36, 0.455], [5 / 6 + 0.36, 0.455], 0.09, '#0057B8'),
    bar(5 / 3, [5 / 6, 0.5], [5 / 6, 0.86], 0.18, '#FFD100'), bar(5 / 3, [5 / 6 - 0.36, 0.545], [5 / 6 + 0.36, 0.545], 0.09, '#FFD100'),
  ], { note: 'The Cross of Saint Cuthbert is drawn with straight arms instead of flared ones.' })),
  regional(UK, flag('gb-dorset', 'Dorset', [3, 5], plain('#FFD100'), [cross(0.16, W, ['#D3131E', 0.05])])),
  regional(UK, flag('gb-norfolk', 'Norfolk', [3, 5], upright(['#FFD100', K]), [
    bend('bend', 0.28, W), charge('diamond', 0.5, 0.5, 0.12, K, { rotation: 31, ...row(7, 0.24, 31) }),
  ], { note: 'Small diamonds stand in for the nine ermine spots on the white band.' })),
  regional(UK, flag('gb-suffolk', 'Suffolk', [3, 5], plain('#0057B8'), [
    bar(5 / 3, [0.48, 0.15], [1.18, 0.85], 0.045, '#FFD100'), bar(5 / 3, [1.18, 0.15], [0.48, 0.85], 0.045, '#FFD100'), charge('crown', 0.5, 0.5, 0.42, '#FFD100'),
  ], { note: 'The two crossed arrows are drawn as plain shafts, and a generic crown stands in for that of Saint Edmund.' })),
  regional(UK, flag('gb-east-anglia', 'East Anglia', [3, 5], plain(W), [cross(0.2, '#D3131E'), shield(0.5, 0.5, 0.6, '#0072CE'),
    ...scatter('crown', 0.17, '#FFD100', [[0.43, 0.4], [0.57, 0.4], [0.5, 0.6]])], {
    note: 'The blue shield is drawn as a square, with generic crowns.',
  })),
  regional(UK, flag('gb-cumberland', 'Cumberland', [3, 5], wavy(level(['#00843D', W, '#0072CE', W, '#0072CE', W, '#0072CE'], [6, 1, 1, 1, 1, 1, 1]), 5, 0.03), [
    charge('star-5', 0.5, 0.25, 0.24, W, row(3, 0.45)),
  ], { note: 'White stars stand in for the three grass-of-Parnassus flowers.' })),
  regional(UK, flag('gb-westmorland', 'Westmorland', [3, 5], level([W, '#D3131E', W, '#D3131E', W]), [charge('tree', 0.5, 0.5, 0.74, '#FFC72C')], {
    note: 'A generic tree stands in for the golden apple tree.',
  })),
  regional(UK, flag('gb-derbyshire', 'Derbyshire', [3, 5], plain('#5BB4E5'), [cross(0.16, '#00843D', [W, 0.04]), ...rose(0.5, 0.5, 0.34, '#FFD100', '#FFF2A8')], {
    note: 'The golden Tudor rose is drawn from plain discs.',
  })),
  regional(UK, flag('gb-nottinghamshire', 'Nottinghamshire', [3, 5], plain('#00843D'), [cross(0.16, '#D3131E', [W, 0.04]), shield(0.5, 0.5, 0.42, W)], {
    note: 'The white shield is drawn as a square, without the green figure of Robin Hood.',
  })),
  regional(UK, flag('gb-lincolnshire', 'Lincolnshire', [3, 5], quartered('#00843D', '#0072CE', '#0072CE', '#00843D'), [
    cross(0.16, '#D3131E', ['#FFD100', 0.04]), charge('fleur-de-lis', 0.5, 0.5, 0.36, '#FFD100'),
  ])),
  regional(UK, flag('gb-northamptonshire', 'Northamptonshire', [3, 5], plain('#7A1633'), [cross(0.16, '#FFD100', [K, 0.03]), ...rose(0.5, 0.5, 0.36, '#D3131E', '#FFD100')], {
    note: 'The rose in the center is drawn from plain discs.',
  })),
  regional(UK, flag('gb-gloucestershire', 'Gloucestershire', [3, 5], plain('#00843D'), [cross(0.16, '#5B9BD5', ['#FBF0C0', 0.05])])),
  regional(UK, flag('gb-staffordshire', 'Staffordshire', [3, 5], plain('#FFD100'), [chevron(0.86, 0.3, '#D3131E')], {
    note: 'The gold Stafford knot on the red chevron is left out.',
  })),
  regional(UK, flag('gb-cheshire', 'Cheshire', [3, 5], plain('#0057B8'), [
    charge('sword', 0.5, 0.33, 0.52, '#FFD100'), ...scatter('wheat-ear', 0.34, '#FFD100', [[0.25, 0.33], [0.75, 0.33], [0.5, 0.79]]),
  ], { note: 'Single ears of wheat stand in for the three bound sheaves, and the sword is drawn too small.' })),
  regional(UK, flag('gb-buckinghamshire', 'Buckinghamshire', [3, 5], upright(['#D3131E', K]), [charge('bird', 0.5, 0.5, 0.62, W)], {
    note: 'A plain bird stands in for the white swan with a gold crown and chain around its neck.',
  })),
  regional(UK, flag('gb-hertfordshire', 'Hertfordshire', [3, 5], wavy(level(['#0072CE', W, '#0072CE', W, '#0072CE', W, '#0072CE', W]), 5, 0.04), [shield(0.5, 0.5, 0.56, '#FFD100')], {
    note: 'The gold shield is drawn as a square, without the resting stag.',
  })),
  regional(UK, flag('gb-isles-of-scilly', 'the Isles of Scilly', [3, 5], level(['#F47920', '#0057B8']), [
    cross(0.18, W), ...([[0.68, 0.22, 0.1], [0.76, 0.11, 0.1], [0.8, 0.3, 0.12], [0.87, 0.16, 0.1], [0.72, 0.34, 0.08]] as const).map(([x, y, s]) => star(x, y, s, W)),
  ], { note: 'The five stars are set roughly like the main islands, not exactly.' })),
  regional(UK, flag('gb-orkney', 'Orkney', [3, 5], plain('#D3131E'), [nordicCross(NORDIC_UK, 0.13, '#003DA5', ['#FFD100', 0.06])])),
  regional(UK, flag('gb-shetland', 'Shetland', [3, 5], plain('#0065BD'), [nordicCross(NORDIC_UK, 0.2, W)])),
  regional(UK, flag('gb-caithness', 'Caithness', [3, 5], plain(K), [nordicCross(NORDIC_UK, 0.12, '#0072CE', ['#FFD100', 0.05]), charge('ship', 0.13, 0.2, 0.26, '#FFD100')], {
    note: 'A generic ship stands in for the galley with a raven on its sail.',
  })),
  regional(UK, flag('gb-barra', 'Barra', [3, 5], plain('#00843D'), [nordicCross(NORDIC_UK, 0.17, W)])),
  regional(UK, flag('gb-south-uist', 'South Uist', [3, 5], plain('#00843D'), [nordicCross(NORDIC_UK, 0.13, '#0057B8', [W, 0.05])])),
  regional(UK, flag('gb-northern-ireland', 'Northern Ireland', [1, 2], plain(W), [
    cross(0.2, '#CC0000'), charge('star-6', 0.5, 0.5, 0.44, W), charge('crown', 0.5, 0.18, 0.2, '#FFC72C'),
  ], {
    note: 'The red hand inside the white star is left out, and a generic crown stands in for the royal one.',
    versionNote: 'This is the Ulster Banner, which has had no official status since 1973. Northern Ireland has no official flag of its own.',
  })),
  regional(UK, flag('gb-anglesey', 'Anglesey', [3, 5], plain('#D3131E'), [chevron(0.76, 0.18, '#FFD100')], { note: 'The three golden lions around the chevron are left out.' })),
  regional(UK, flag('gb-glamorgan', 'Glamorgan', [3, 5], plain('#D3131E'), [0.17, 0.45, 0.73].flatMap((y) => rafters(y, 0.11, W)))),
  regional(UK, flag('gb-pembrokeshire', 'Pembrokeshire', [3, 5], plain('#1C6FB8'), [
    cross(0.2, '#FFD100'), disc(0.5, 0.5, 0.42, '#00843D'), ...rose(0.5, 0.5, 0.34, '#D3131E', W),
  ], { note: 'A green disc stands in for the five-sided center, and the red and white Tudor rose is drawn from plain discs.' })),
  regional(UK, flag('gb-flintshire', 'Flintshire', [3, 5], plain(W), [
    cross(0.18, K), ...scatter('bird', 0.24, K, [[0.23, 0.2], [0.77, 0.2], [0.23, 0.8], [0.77, 0.8]]),
  ], { note: 'The black cross has a scalloped edge that is drawn straight here, and plain birds stand in for the four choughs.' })),
  regional(UK, flag('gb-monmouthshire', 'Monmouthshire', [3, 5], upright(['#0072CE', K]), scatter('fleur-de-lis', 0.36, '#FFD100', TWO_ONE))),
  regional(UK, flag('gb-caernarfonshire', 'Caernarfonshire', [3, 5], plain('#00843D'), [charge('eagle', 0.5, 0.5, 0.42, '#FFD100', row(3, 0.52))], {
    note: 'The three golden eagles are drawn as plain spread eagles.',
  })),
  city(UK, flag('gb-city-london', 'the City of London', [3, 5], plain(W), [cross(0.2, '#D3131E'), charge('sword', 0.2, 0.2, 0.34, '#D3131E')])),
];

const IRELAND: readonly SubnationalFlag[] = [
  regional(IE, flag('ie-connacht', 'Connacht', [2, 3], upright([W, '#1C57A5']), [charge('eagle', 0.25, 0.5, 0.6, K), charge('sword', 0.75, 0.46, 0.6, W)], {
    note: 'The black eagle, half of one in reality, is drawn whole, and the arm that holds the sword is left out.',
  })),
  regional(IE, flag('ie-leinster', 'Leinster', [2, 3], plain('#00843D'), [disc(0.5, 0.5, 0.56, '#FFD100')], {
    note: 'A plain gold disc stands in for the harp with silver strings.',
  })),
  regional(IE, flag('ie-munster', 'Munster', [2, 3], plain('#1C57A5'), scatter('crown', 0.4, '#FFD100', TWO_ONE), {
    note: 'Generic crowns stand in for the three antique ones.',
  })),
  regional(IE, flag('ie-ulster', 'Ulster', [2, 3], plain('#FFD100'), [cross(0.2, '#D3131E'), shield(0.5, 0.5, 0.5, W)], {
    note: 'The white shield is drawn as a square, without its red hand.',
  })),
  city(IE, flag('ie-city-dublin', 'Dublin', [1, 2], plain('#00843D'), [
    canton(0.5, 0.5, '#1C4C9C'), charge('tower', 0.25, 0.25, 0.28, W, row(3, 0.29)), disc(0.75, 0.5, 0.42, '#FFD100'),
  ], { note: 'A plain gold disc stands in for the harp, and the three castles are drawn in a row, without their flames.' })),
];

const NORDICS: readonly SubnationalFlag[] = [
  regional('Sweden', flag('se-scania', 'Scania', [5, 8], plain('#D3131E'), [nordicCross(6 / 16, 0.2, '#FFCD00')])),
  regional('Sweden', flag('se-jamtland', 'Jämtland', [5, 8], level(['#0065BD', W, '#00843D']), [], {
    versionNote: 'It is in wide local use, but it is not an official provincial flag.',
  })),
  regional('Sweden', flag('se-tornedalen', 'Tornedalen', [5, 8], level(['#FFCD00', W, '#0065BD']), [], {
    versionNote: 'This is the flag of the Tornedalian minority, which is also flown for the Torne Valley itself.',
  })),
  city('Sweden', flag('se-city-stockholm', 'Stockholm', [5, 8], plain('#0065BD'), [disc(0.5, 0.6, 0.46, '#FFCD00'), charge('crown', 0.5, 0.27, 0.36, '#FFCD00')], {
    note: 'A plain gold disc under a crown stands in for the crowned head of Saint Eric.',
  })),
  regional('Norway', flag('no-nordland', 'Nordland', [8, 11], plain('#FFCD00'), [charge('ship', 0.5, 0.5, 0.74, K)], {
    note: 'A generic ship stands in for the black Nordland boat with one square sail.',
  })),
  regional('Norway', flag('no-finnmark', 'Finnmark', [8, 11], plain(K), [charge('tower', 0.5, 0.5, 0.74, '#FFCD00')], {
    note: 'A generic tower stands in for the golden fortress of Vardøhus.',
  })),
  regional('Norway', flag('no-rogaland', 'Rogaland', [8, 11], plain('#0065BD'), [charge('cross', 0.5, 0.5, 0.74, W)], {
    note: 'A plain cross stands in for the old stone cross with a pointed foot.',
  })),
  regional('Norway', flag('no-vestfold', 'Vestfold', [8, 11], plain('#D3131E'), [charge('crown', 0.5, 0.5, 0.7, '#FFCD00')], {
    note: 'A generic crown stands in for the royal one.',
  })),
  regional('Norway', flag('no-more-og-romsdal', 'Møre og Romsdal', [8, 11], plain('#0065BD'), scatter('ship', 0.38, '#FFCD00', TWO_ONE), {
    note: 'Generic ships stand in for the three golden Viking ships.',
  })),
  regional('Norway, Sweden, Finland and Russia', flag('no-sapmi', 'Sápmi', [112, 152], upright(['#D3131E', '#007229', '#FFCC00', '#0033A0'], [62, 10, 10, 70]), [
    disc(72 / 152, 0.5, 80 / 112, '#0033A0', { id: 'circle' }), halfDisc(72 / 152, 0.5, 40.6 / 112, '#D3131E', 90, 31),
    disc(72 / 152, 0.5, 60 / 112, '#D3131E', { id: 'circle-inside' }), halfDisc(72 / 152, 0.5, 30.4 / 112, '#0033A0', 90, 31),
    bar(152 / 112, [67 / 112, 0.5 - 28.5 / 112], [67 / 112, 0.5 + 28.5 / 112], 10 / 112, '#007229'),
    bar(152 / 112, [77 / 112, 0.5 - 28.5 / 112], [77 / 112, 0.5 + 28.5 / 112], 10 / 112, '#FFCC00'),
  ])),
  regional('Denmark', flag('dk-bornholm', 'Bornholm', [28, 37], plain('#D3131E'), [nordicCross(14 / 37, 1 / 7, '#00843D')], {
    versionNote: 'It is widely used on the island but not official. Some versions edge the green cross in white.',
  })),
  city('Finland', flag('fi-city-helsinki', 'Helsinki', [11, 18], plain('#0065BD'), [
    charge('ship', 0.5, 0.52, 0.46, '#FFCD00'), charge('crown', 0.5, 0.15, 0.2, '#FFCD00'), charge('waves', 0.5, 0.84, 0.3, W, row(3, 0.3)),
  ], { note: 'A generic ship, crown and waves stand in for the golden boat, its crown and the silver water.' })),
  city('Iceland', flag('is-city-reykjavik', 'Reykjavik', [18, 25], plain(W), [
    shield(0.5, 0.5, 0.8, '#0065BD'), charge('waves', 0.5, 0.5, 0.56, W), bar(25 / 18, [0.6, 0.24], [0.6, 0.76], 0.06, W), bar(25 / 18, [0.79, 0.24], [0.79, 0.76], 0.06, W),
  ], { note: 'The blue shield is drawn as a square, with generic waves and plain bars for the two floating pillars.' })),
];

const BALKANS_AND_BALTICS: readonly SubnationalFlag[] = [
  regional('Serbia', flag('rs-vojvodina', 'Vojvodina', [2, 3], level(['#D3131E', '#0C4076', W], [1, 2, 1]), [star(0.5, 0.5, 0.13, '#FFD100', ring(3, 0.13))])),
  regional('Bosnia and Herzegovina', flag('ba-republika-srpska', 'Republika Srpska', [1, 2], level(['#D3131E', '#0C4076', W]))),
  regional('Croatia', flag('hr-istria', 'Istria', [1, 2], level(['#3C9BD8', '#00954C']), [], { note: 'The coat of arms with its golden goat is left out.' })),
  regional('Greece', flag('gr-crete', 'Crete', [2, 3], plain('#0D5EAF'), [canton(13 / 30, 0.4, '#D3131E'), cross(0.2, W), star(0.217, 0.2, 0.26, W)], {
    versionNote: 'This is the flag of the Cretan State of 1898 to 1913. It is still flown on the island but has no official status.',
  })),
  regional('Greece', flag('gr-macedonia', 'Greek Macedonia', [2, 3], plain('#0D5EAF'), [charge('sun', 0.5, 0.5, 0.74, '#FFD100')], {
    note: 'A generic sun stands in for the Vergina Sun with its sixteen separate rays.',
    versionNote: 'It is widely flown in the region, but it is not a flag set by law.',
  })),
  regional('Greece', flag('gr-mount-athos', 'Mount Athos', [2, 3], plain('#FFD100'), [charge('eagle', 0.5, 0.5, 0.78, K)], {
    note: 'A plain one-headed eagle stands in for the crowned double-headed eagle of Byzantium.',
  })),
  city('Estonia', flag('ee-city-tallinn', 'Tallinn', [1, 2], repeating(6, ['#0072CE', W]))),
  city('Latvia', flag('lv-city-riga', 'Riga', [1, 2], level(['#0072CE', W]), [], { note: ARMS })),
];

/** Regional and city flags of western, southern and northern Europe. None has been reviewed by a person yet. */
export const REGIONAL_WSN_EUROPE: readonly SubnationalFlag[] = [
  ...SPAIN, ...ITALY, ...FRANCE, ...PORTUGAL, ...BRITAIN, ...IRELAND, ...NORDICS, ...BALKANS_AND_BALTICS,
];

/** Flags left out on purpose, with the reason. */
export const SKIPPED_WSN_EUROPE: ReadonlyArray<{ name: string; reason: string }> = [
  { name: 'Valencia', reason: 'The city flies the same crowned flag as the Valencian Community.' },
  { name: 'Seville', reason: 'Without its lettering it is a plain crimson field.' },
  { name: 'Zaragoza', reason: 'Its present design still has to be confirmed.' },
  { name: 'Apulia', reason: 'The arrangement around its coat of arms still has to be confirmed.' },
  { name: 'Calabria', reason: 'Its emblem has four different quarters on a blue field, none of which can be drawn.' },
  { name: 'Lazio', reason: 'Its emblem combines the arms of five provinces, and little else is on the flag.' },
  { name: 'Veneto', reason: 'Its landscape, winged lion and seven tails cannot be drawn with the available parts.' },
  { name: 'Turin', reason: 'Which design the city flies still has to be confirmed.' },
  { name: 'Bologna', reason: 'Which design the city flies still has to be confirmed.' },
  { name: 'Palermo', reason: 'Which design the city flies still has to be confirmed.' },
  { name: 'French Flanders', reason: 'It flies the black lion of Flanders, which cannot be drawn and belongs with Belgium.' },
  { name: 'the French Basque Country', reason: 'It flies the same flag as the Basque Country in Spain.' },
  { name: 'Toulouse', reason: 'It flies the same Occitan cross as Languedoc.' },
  { name: 'Bordeaux', reason: 'Its lion, castle and crescent leave no plain design to draw.' },
  { name: 'Nantes', reason: 'Its present design still has to be confirmed.' },
  { name: 'Porto', reason: 'The colors of its field still have to be confirmed.' },
  { name: 'Somerset', reason: 'Without its red dragon it is a plain yellow field.' },
  { name: 'Edinburgh', reason: 'Its present design still has to be confirmed.' },
  { name: 'Belfast', reason: 'Its present design still has to be confirmed.' },
  { name: 'Cork', reason: 'Its present design still has to be confirmed.' },
  { name: 'Oslo', reason: 'The arrangement of its blue and white parts still has to be confirmed.' },
  { name: 'Gothenburg', reason: 'Its crowned lion covers most of the flag and cannot be drawn.' },
  { name: 'Dubrovnik', reason: 'Without the figure of Saint Blaise and its letters it is a plain white field.' },
  { name: 'Vilnius', reason: 'Its present design still has to be confirmed.' },
];
