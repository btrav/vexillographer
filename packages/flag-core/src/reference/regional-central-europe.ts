import {
  bend, canton, charge, crescent, cross, diagonal, flag, ground, hoistBand, level, plain, quartered, repeating,
  row, star, upright, wavy, type ChargeInput, type FieldInput, type OverlayInput,
} from './encode';
import { city, regional, type SubnationalFlag } from './subnational';

const W = '#FFFFFF';
const K = '#000000';
const ARMS = 'The coat of arms is left out.';
const CIVIL = 'The civil flag. The state flag adds the coat of arms.';

type Parts = ReadonlyArray<OverlayInput | ChargeInput | ReadonlyArray<OverlayInput | ChargeInput>>;
type Extra = Parameters<typeof flag>[5];

/** A block `side` flag heights wide and tall. The square symbol fills 80% of its size. */
const block = (x: number, y: number, side: number, color: string, id = 'part-block'): ChargeInput =>
  charge('square', x, y, side / 0.8, color, { id });

const DE = 'Germany';
const deCity = (id: string, name: string, colors: string[], extra?: Extra) => city(DE, flag(`de-city-${id}`, name, [3, 5], level(colors), [], extra));

const AT = 'Austria';
const atState = (id: string, name: string, colors: string[]) =>
  regional(AT, flag(`at-${id}`, name, [2, 3], level(colors), [], { versionNote: CIVIL }));

const CH = 'Switzerland';
const kanton = (id: string, name: string, field: FieldInput, parts: Parts = [], extra?: Extra) =>
  regional(CH, flag(`ch-${id}`, name, [1, 1], field, parts, extra));
const chCity = (id: string, name: string, field: FieldInput, parts: Parts = [], extra?: Extra) =>
  city(CH, flag(`ch-city-${id}`, name, [1, 1], field, parts, extra));

const NL = 'the Netherlands';
const province = (id: string, name: string, field: FieldInput, parts: Parts = [], extra?: Extra, ratio: [number, number] = [2, 3]) =>
  regional(NL, flag(`nl-${id}`, name, ratio, field, parts, extra));
const nlCity = (id: string, name: string, field: FieldInput, parts: Parts = [], extra?: Extra) =>
  city(NL, flag(`nl-city-${id}`, name, [2, 3], field, parts, extra));

const BE = 'Belgium';
const beRegion = (id: string, name: string, field: FieldInput, parts: Parts = [], extra?: Extra) =>
  regional(BE, flag(`be-${id}`, name, [2, 3], field, parts, extra));
const beCity = (id: string, name: string, field: FieldInput, parts: Parts = [], extra?: Extra) =>
  city(BE, flag(`be-city-${id}`, name, [2, 3], field, parts, extra));

const PL = 'Poland';
const plRegion = (id: string, name: string, field: FieldInput, parts: Parts = [], extra?: Extra) =>
  regional(PL, flag(`pl-${id}`, name, [5, 8], field, parts, extra));
const plCity = (id: string, name: string, field: FieldInput, parts: Parts = [], extra?: Extra) =>
  city(PL, flag(`pl-city-${id}`, name, [5, 8], field, parts, extra));

const GERMANY: readonly SubnationalFlag[] = [
  regional(DE, flag('de-baden-wurttemberg', 'Baden-Württemberg', [3, 5], level([K, '#FFCC00']), [], { versionNote: CIVIL })),
  regional(DE, flag('de-bavaria', 'Bavaria', [3, 5], level([W, '#0098D4']), [], {
    versionNote: 'The striped flag. The flag of white and blue lozenges has equal standing.',
  })),
  regional(DE, flag('de-berlin', 'Berlin', [3, 5], level(['#E2001A', W, '#E2001A'], [1, 3, 1]), [], { note: 'The black bear is left out of the white stripe.' })),
  regional(DE, flag('de-brandenburg', 'Brandenburg', [3, 5], level(['#E3001B', W]), [], { note: 'The shield with the red eagle is left out.' })),
  regional(DE, flag('de-bremen', 'Bremen', [2, 3], repeating(8, ['#E1000F', W]), [
    charge('square', 1 / 8, 0.4375, 0.125 / 0.8, W, { id: 'part-check-white', ...row(4, 0.25, 90) }),
    charge('square', 1 / 8, 0.5625, 0.125 / 0.8, '#E1000F', { id: 'part-check-red', ...row(4, 0.25, 90) }),
  ], { versionNote: 'The civil flag. The state flags add the coat of arms.' })),
  regional(DE, flag('de-hamburg', 'Hamburg', [2, 3], plain('#DA121A'), [charge('tower', 0.5, 0.5, 0.62, W)], {
    note: 'A generic single tower stands in for the castle with three towers and two stars.',
  })),
  regional(DE, flag('de-hesse', 'Hesse', [3, 5], level(['#E3000F', W]), [], { versionNote: CIVIL })),
  regional(DE, flag('de-lower-saxony', 'Lower Saxony', [3, 5], level([K, '#DD0000', '#FFCE00']), [block(0.5, 0.5, 0.46, '#C8102E', 'shield')], {
    note: 'The coat of arms is reduced to a plain red block, without its white horse.',
  })),
  regional(DE, flag('de-mecklenburg-western-pomerania', 'Mecklenburg-Western Pomerania', [3, 5],
    level(['#0B5CAD', W, '#FFD700', W, '#E3000F'], [4, 3, 1, 3, 4]), [], { versionNote: CIVIL })),
  regional(DE, flag('de-north-rhine-westphalia', 'North Rhine-Westphalia', [3, 5], level(['#009036', W, '#E3000F']), [], { versionNote: CIVIL })),
  regional(DE, flag('de-rhineland-palatinate', 'Rhineland-Palatinate', [2, 3], level([K, '#DD0000', '#FFCE00']), [
    block(0.17, 0.24, 0.36, W, 'shield'), charge('cross', 0.17, 0.24, 0.32, '#C8102E', { id: 'shield-cross' }),
  ], { note: 'The coat of arms is reduced to a white block with the red cross of Trier, without its wheel, lion and crown.' })),
  regional(DE, flag('de-saarland', 'Saarland', [3, 5], level([K, '#DD0000', '#FFCE00']), [block(0.5, 0.5, 0.46, '#0F47AF', 'shield')], {
    note: 'The quartered coat of arms is reduced to a plain blue block.',
  })),
  regional(DE, flag('de-saxony', 'Saxony', [3, 5], level([W, '#008C3A']), [], { versionNote: CIVIL })),
  regional(DE, flag('de-saxony-anhalt', 'Saxony-Anhalt', [3, 5], level(['#FFCC00', K]), [], { versionNote: CIVIL })),
  regional(DE, flag('de-schleswig-holstein', 'Schleswig-Holstein', [3, 5], level(['#0F4DA8', W, '#E3000F']), [], { versionNote: CIVIL })),
  regional(DE, flag('de-thuringia', 'Thuringia', [1, 2], level([W, '#E3000F']), [], { versionNote: CIVIL })),

  deCity('augsburg', 'Augsburg', ['#D8171E', '#00853F', W]),
  deCity('bochum', 'Bochum', ['#0057A8', W]),
  deCity('braunschweig', 'Braunschweig', ['#DA121A', W]),
  deCity('chemnitz', 'Chemnitz', ['#0057A8', '#FFD500'], { note: ARMS }),
  deCity('cologne', 'Cologne', ['#E2001A', W], { versionNote: 'The plain flag. Another version adds the coat of arms.' }),
  deCity('dortmund', 'Dortmund', ['#DC241F', W]),
  deCity('dresden', 'Dresden', [K, '#FFD100'], { note: ARMS }),
  deCity('essen', 'Essen', ['#004E9E', '#FFDD00'], { note: ARMS }),
  deCity('frankfurt', 'Frankfurt', [W, '#E2001A'], { note: ARMS }),
  city(DE, flag('de-city-freiburg', 'Freiburg', [3, 5], plain(W), [cross(0.2, '#E3000F')])),
  deCity('hanover', 'Hanover', ['#E30613', W]),
  deCity('karlsruhe', 'Karlsruhe', ['#DA121A', '#FFD700', '#DA121A'], { note: 'The coat of arms with its motto is left out.' }),
  deCity('kassel', 'Kassel', ['#0065BD', W], { note: ARMS }),
  deCity('leipzig', 'Leipzig', ['#0D5EAF', '#FFDD00'], { note: ARMS }),
  city(DE, flag('de-city-lubeck', 'Lübeck', [3, 5], level([W, '#DC121A']), [charge('eagle', 0.4, 0.5, 0.66, K)], {
    note: 'A generic one-headed eagle stands in for the double-headed one with its red and white shield.',
  })),
  deCity('magdeburg', 'Magdeburg', ['#009640', '#E30613'], { note: ARMS }),
  deCity('mannheim', 'Mannheim', ['#0065BD', W, '#DA121A']),
  deCity('munich', 'Munich', [K, '#FFCC00'], { versionNote: 'The striped flag. The city also flies one with black and gold lozenges.' }),
  deCity('nuremberg', 'Nuremberg', ['#D8121A', W]),
  deCity('potsdam', 'Potsdam', ['#DA121A', '#FFD700'], { note: ARMS }),
  city(DE, flag('de-city-rostock', 'Rostock', [3, 5], level(['#0067B1', W, '#E2001A'], [2, 1, 1]), [], { note: 'The golden griffin on the blue stripe is left out.' })),
  deCity('stuttgart', 'Stuttgart', [K, '#FFD200'], { note: ARMS }),
  deCity('ulm', 'Ulm', [K, W]),
];

const AUSTRIA: readonly SubnationalFlag[] = [
  atState('burgenland', 'Burgenland', ['#ED2939', '#FFD700']),
  atState('carinthia', 'Carinthia', ['#FFD700', '#ED2939', W]),
  atState('lower-austria', 'Lower Austria', ['#0072BC', '#FFD700']),
  atState('salzburg', 'the state of Salzburg', ['#ED2939', W]),
  atState('styria', 'Styria', [W, '#128843']),
  atState('tyrol', 'Tyrol', [W, '#ED1C24']),
  atState('upper-austria', 'Upper Austria', [W, '#ED2939']),
  atState('vienna', 'Vienna', ['#E4002B', W]),
  atState('vorarlberg', 'Vorarlberg', ['#EF3340', W]),
  city(AT, flag('at-city-graz', 'Graz', [2, 3], level([W, '#00843D']), [], { note: ARMS })),
  city(AT, flag('at-city-innsbruck', 'Innsbruck', [2, 3], level(['#E2001A', W]), [], { note: ARMS })),
  city(AT, flag('at-city-salzburg', 'the city of Salzburg', [2, 3], level(['#DA121A', W]), [], { note: ARMS })),
];

const SWISS_RED = '#E8112D';
const SWISS_BLUE = '#0F6AB4';
const SWISS_YELLOW = '#FFD72E';
const SWISS_GREEN = '#00923F';

const SWITZERLAND: readonly SubnationalFlag[] = [
  kanton('aargau', 'the canton of Aargau', upright([K, SWISS_BLUE]), [
    charge('waves', 0.25, 0.5, 0.44, W),
    star(0.64, 0.33, 0.17, W), star(0.86, 0.33, 0.17, W), star(0.75, 0.62, 0.17, W),
  ], { note: 'The three white waves are shorter here and do not reach the edges of the black half.' }),
  kanton('bern', 'the canton of Bern', plain(SWISS_RED), [bend('bend', 0.42, SWISS_YELLOW)], { note: 'The black bear walking up the yellow band is left out.' }),
  kanton('fribourg', 'the canton of Fribourg', level([K, W])),
  kanton('geneva', 'the canton of Geneva', upright([SWISS_YELLOW, SWISS_RED]), [
    charge('eagle', 0.5, 0.5, 0.92, K),
    { ...ground(1, [0.5, 1], [0.5, 0], 0.5, SWISS_RED), id: 'part-red-half' },
    charge('key', 0.75, 0.5, 0.76, SWISS_YELLOW, { rotation: 180 }),
  ], { note: 'The half eagle lacks its crown and red details, and a plain key stands in for the ornate one.' }),
  kanton('glarus', 'the canton of Glarus', plain(SWISS_RED), [], { note: 'The figure of Saint Fridolin in black is left out.' }),
  kanton('graubunden', 'Graubünden', plain(W), [
    { ...canton(0.25, 0.5, K), id: 'black-quarter' },
    block(0.625, 0.125, 0.25, SWISS_BLUE), block(0.875, 0.125, 0.25, SWISS_YELLOW),
    block(0.625, 0.375, 0.25, SWISS_YELLOW), block(0.875, 0.375, 0.25, SWISS_BLUE),
  ], { note: 'The black ibex on the lower half and the cross over the blue and yellow quarters are left out.' }),
  kanton('jura', 'the canton of Jura', repeating(7, [SWISS_RED, W]), [hoistBand(0.5, W)], { note: 'The red bishop’s staff on the white half is left out.' }),
  kanton('lucerne', 'the canton of Lucerne', level([W, SWISS_BLUE]), [], { versionNote: 'The flag. The coat of arms shows the same colors side by side.' }),
  kanton('neuchatel', 'the canton of Neuchâtel', upright([SWISS_GREEN, W, SWISS_RED]), [charge('cross', 5 / 6, 0.17, 0.2, W)]),
  kanton('nidwalden', 'the canton of Nidwalden', plain(SWISS_RED), [charge('key', 0.5, 0.5, 0.86, W, { rotation: 180 })], {
    note: 'A plain key stands in for the one with two shafts.',
  }),
  kanton('obwalden', 'the canton of Obwalden', level([SWISS_RED, W]), [], { note: 'The upright key, white on the red half and red on the white half, is left out.' }),
  kanton('schaffhausen', 'the canton of Schaffhausen', plain(SWISS_YELLOW), [], { note: 'The leaping black ram with its crown is left out.' }),
  kanton('schwyz', 'the canton of Schwyz', plain('#ED1C24'), [charge('cross', 0.19, 0.19, 0.24, W)]),
  kanton('solothurn', 'the canton of Solothurn', level([SWISS_RED, W])),
  kanton('st-gallen', 'the canton of St. Gallen', plain(SWISS_GREEN), [], { note: 'The white bundle of rods with its ax is left out.' }),
  kanton('thurgau', 'the canton of Thurgau', diagonal('bend', W, SWISS_GREEN), [], { note: 'The two golden lions are left out.' }),
  kanton('ticino', 'the canton of Ticino', level([SWISS_RED, SWISS_BLUE]), [], { versionNote: 'The flag. The coat of arms shows the same colors side by side.' }),
  kanton('uri', 'the canton of Uri', plain('#FFDD00'), [], { note: 'The black bull’s head with its red tongue and nose ring is left out.' }),
  kanton('valais', 'the canton of Valais', upright([W, SWISS_RED]), [
    star(0.2, 0.5, 0.19, SWISS_RED, row(4, 0.22, 90)), star(0.8, 0.5, 0.19, W, row(4, 0.22, 90)),
  ], { note: 'The middle column of five stars, half red and half white, is left out.' }),
  kanton('vaud', 'the canton of Vaud', level([W, SWISS_GREEN]), [], { note: 'The golden motto on the white half is left out.' }),
  kanton('zug', 'the canton of Zug', level([W, SWISS_BLUE, W])),
  kanton('zurich', 'the canton of Zurich', diagonal('bend', W, SWISS_BLUE), [], { versionNote: 'The city of Zurich uses the same design.' }),
  chCity('lausanne', 'Lausanne', level([W, SWISS_RED], [1, 2])),
  chCity('lugano', 'Lugano', plain(SWISS_RED), [cross(0.2, W)], { note: 'The four letters in the corners are left out.' }),
];

const DUTCH = { red: '#CE1126', blue: '#0F47AF', yellow: '#FFD700', green: '#009A44' };
/** Friesland's outer white bands, parallel to the middle one that runs from corner to corner. */
const frisianBands = (): ChargeInput[] => {
  const aspect = 13 / 9;
  const d = Math.hypot(aspect, 1);
  const step = (2 * aspect) / d / 7;
  const band = (offset: number): ChargeInput => {
    // `offset` is how far the upper edge of the band lies below the diagonal.
    const [x, y] = [-offset / d, (offset * aspect) / d];
    return ground(aspect, [x, y], [x + aspect, y + 1], step, W);
  };
  return [band(step * 1.5), band(-step * 2.5)];
};

const NETHERLANDS: readonly SubnationalFlag[] = [
  province('drenthe', 'Drenthe', level([W, '#D8121A', W, '#D8121A', W], [1, 1, 5, 1, 1]), [], { note: 'The black castle and the six red stars are left out.' }),
  province('flevoland', 'Flevoland', wavy(level(['#0061A8', '#FFDD00', '#00933B'], [4, 1, 4]), 3, 0.06), [charge('fleur-de-lis', 0.16, 0.22, 0.27, W)], {
    note: 'The yellow stripe is wavy along its whole length here instead of only near the hoist.',
  }),
  province('friesland', 'Friesland', plain('#0E4DA4'), [
    bend('bend', (2 * 13) / Math.hypot(13, 9) / 7, W), frisianBands(),
    charge('heart', 0.5, 0.5, 0.17, '#E1001A', { id: 'leaves-middle', ...row(3, 0.46, 34.7) }),
    charge('heart', 0.189, 0.761, 0.17, '#E1001A', { id: 'leaves-lower', ...row(2, 0.4, 34.7) }),
    charge('heart', 0.811, 0.239, 0.17, '#E1001A', { id: 'leaves-upper', ...row(2, 0.4, 34.7) }),
  ], { note: 'Plain hearts stand in for the seven red water lily leaves.' }, [9, 13]),
  province('gelderland', 'Gelderland', level(['#0E5CA8', '#FFD100', K])),
  province('groningen', 'the province of Groningen', quartered('#E1001A', '#0061A8', '#0061A8', '#E1001A'), [cross(0.14, '#00933B', [W, 0.12])]),
  province('limburg', 'the province of Limburg', level([W, '#0E5CA8', '#FFD100'], [2, 1, 2]), [], { note: 'The red lion near the hoist is left out.' }),
  province('north-brabant', 'North Brabant', { type: 'checky', columns: 6, rows: 4, colors: ['#E1001A', W] }),
  province('north-holland', 'North Holland', level(['#FFD100', '#E1001A', '#0061A8'])),
  province('overijssel', 'Overijssel', level(['#E1001A', '#FFD100', '#0061A8', '#FFD100', '#E1001A']), [], {
    note: 'The blue stripe has straight edges here instead of wavy ones.',
  }),
  province('south-holland', 'South Holland', plain('#FFD100'), [], { note: 'The red lion is left out.' }),
  province('utrecht', 'the province of Utrecht', level([W, '#E1001A']), [
    canton(1 / 3, 0.5, '#E1001A'), { type: 'cross', region: 'canton', width: 0.22, color: W },
  ]),
  province('zeeland', 'Zeeland', wavy(level(['#0061A8', W, '#0061A8', W, '#0061A8', W, '#0061A8']), 4, 0.05), [], { note: ARMS }),

  nlCity('alkmaar', 'Alkmaar', repeating(6, [W, DUTCH.red]), [canton(1 / 3, 0.5, DUTCH.red), charge('tower', 1 / 6, 0.25, 0.34, W)], {
    note: 'A generic tower stands in for the castle of the coat of arms.',
  }),
  nlCity('amsterdam', 'Amsterdam', level(['#E1001A', K, '#E1001A']), [charge('cross', 0.5, 0.5, 0.27, W, { rotation: 45, ...row(3, 0.33) })]),
  nlCity('arnhem', 'Arnhem', level([W, '#0061A8']), [], { note: 'The double-headed eagle near the hoist, in reversed colors, is left out.' }),
  nlCity('breda', 'Breda', plain(DUTCH.red), [
    charge('cross', 0.5, 0.29, 0.38, W, { rotation: 45, ...row(2, 0.52) }), charge('cross', 0.5, 0.71, 0.38, W, { rotation: 45 }),
  ]),
  nlCity('delft', 'Delft', wavy(level([W, K, W]), 3, 0.05)),
  nlCity('dordrecht', 'Dordrecht', level([DUTCH.red, W, DUTCH.red])),
  nlCity('groningen', 'Groningen', level([W, DUTCH.green, W])),
  nlCity('haarlem', 'Haarlem', plain(DUTCH.red), [
    charge('sword', 0.28, 0.54, 0.56, W), charge('cross', 0.28, 0.17, 0.12, W),
    star(0.28, 0.38, 0.11, DUTCH.yellow, row(2, 0.28)), star(0.28, 0.64, 0.11, DUTCH.yellow, row(2, 0.28)),
  ], { note: 'The sword, cross and stars of the arms are plain library shapes, only roughly placed.' }),
  nlCity('leiden', 'Leiden', level(['#D8121A', W, '#D8121A']), [
    charge('key', 0.5, 0.5, 0.3, '#D8121A', { rotation: 135 }), charge('key', 0.5, 0.5, 0.3, '#D8121A', { rotation: -135 }),
  ], { note: 'The crossed keys are drawn plainer than they are.' }),
  nlCity('maastricht', 'Maastricht', plain('#DA121A'), [star(0.25, 0.5, 0.42, W)]),
  nlCity('rotterdam', 'Rotterdam', level(['#00A650', W, '#00A650'])),
  nlCity('the-hague', 'The Hague', level(['#FFD500', '#00843D'])),
  nlCity('utrecht', 'Utrecht', diagonal('bend', W, '#DA121A')),
  nlCity('zwolle', 'Zwolle', plain('#0057A8'), [cross(0.25, W)]),
];

const BELGIUM: readonly SubnationalFlag[] = [
  beRegion('brussels', 'the Brussels-Capital Region', plain('#0050A0'), [charge('fleur-de-lis', 0.5, 0.5, 0.62, '#FFDA00')], {
    note: 'A generic fleur-de-lis stands in for the stylized yellow and white iris.',
  }),
  beRegion('flanders', 'Flanders', plain('#FFE615'), [], { note: 'The black lion with its red claws and tongue is left out.' }),
  beRegion('wallonia', 'Wallonia', plain('#FFF200'), [], { note: 'The red rooster is left out.' }),
  beRegion('flemish-brabant', 'Flemish Brabant', plain(K), [], { note: 'The golden lion of Brabant is left out.' }),
  beRegion('hainaut', 'Hainaut', plain('#FCD116'), [], { note: 'The four lions, two black and two red, are left out.' }),
  beRegion('luxembourg', 'the province of Luxembourg', repeating(10, [W, '#00A1DE']), [], { note: 'The crowned red lion is left out.' }),
  beRegion('namur', 'the province of Namur', plain('#FCDD09'), [bend('bend', 0.17, '#DA121A')], { note: 'The black lion beneath the red band is left out.' }),
  beRegion('west-flanders', 'West Flanders', { type: 'gyronny', rays: 12, colors: ['#FFD700', '#0057A8'] }, [block(0.5, 0.5, 0.3, '#DA121A', 'shield')], {
    note: 'A plain red block stands in for the small red shield in the middle.',
  }),
  beCity('antwerp', 'Antwerp', level(['#DA121A', W, '#DA121A'], [1, 3, 1])),
  beCity('bruges', 'Bruges', repeating(8, [W, '#DA121A']), [], { note: 'The blue lion with its golden crown is left out.' }),
  beCity('leuven', 'Leuven', level(['#DA121A', W, '#DA121A'])),
  beCity('liege', 'Liège', upright(['#D8121A', '#FFD700'])),
  beCity('mechelen', 'Mechelen', upright(['#FFD700', '#DA121A', '#FFD700', '#DA121A', '#FFD700', '#DA121A', '#FFD700']), [
    block(0.5, 0.5, 0.42, '#FFD700', 'shield'), charge('eagle', 0.5, 0.5, 0.38, K),
  ], { note: 'A plain block stands in for the small yellow shield.' }),
];

const POLISH_RED = '#DC143C';
const POLAND: readonly SubnationalFlag[] = [
  plRegion('kashubia', 'Kashubia', level([K, '#FFD700']), [], { versionNote: 'The flag of a historical region, not of a voivodeship.' }),
  plRegion('kuyavian-pomeranian', 'the Kuyavian-Pomeranian Voivodeship', level(['#E30613', W, K], [1, 2, 1])),
  plRegion('lesser-poland', 'the Lesser Poland Voivodeship', level([W, '#FFD700', '#E30613'], [2, 1, 2])),
  plRegion('lodz', 'the Łódź Voivodeship', upright(['#E30613', '#FFD700', '#E30613', '#FFD700', '#E30613']), [], { versionNote: CIVIL }),
  plRegion('lower-silesian', 'the Lower Silesian Voivodeship', plain('#FFD700'), [
    charge('eagle', 0.5, 0.5, 0.86, K), crescent(0.5, 0.53, 0.26, W, { rotation: -90 }), charge('cross', 0.5, 0.45, 0.09, W),
  ], { note: 'A generic eagle, with a plain crescent and cross, stands in for the Silesian eagle.' }),
  plRegion('lublin', 'the Lublin Voivodeship', level([W, '#E30613', '#FFD700']), [], { note: ARMS }),
  plRegion('lubusz', 'the Lubusz Voivodeship', level(['#FFD700', W, '#E30613', '#009640'], [2, 1, 1, 2]), [], { versionNote: CIVIL }),
  plRegion('masovian', 'the Masovian Voivodeship', plain('#E30613'), [charge('eagle', 0.4, 0.5, 0.76, W)], { note: 'A generic spread eagle stands in for the Masovian one with its golden beak and claws.' }),
  plRegion('opole', 'the Opole Voivodeship', level(['#FFD700', '#0057A8'], [2, 1])),
  plRegion('podlaskie', 'the Podlaskie Voivodeship', level([W, '#E30613', '#FFD700', '#0072BC'])),
  plRegion('pomeranian', 'the Pomeranian Voivodeship', plain('#FFD700'), [], { note: 'The black griffin with its red tongue is left out.' }),
  plRegion('silesian', 'the Silesian Voivodeship', level(['#0065B3', '#FFD700', '#0065B3'], [2, 1, 2]), [], { versionNote: CIVIL }),
  plRegion('upper-silesia', 'Upper Silesia', level(['#FFD700', '#0065B3']), [], { versionNote: 'The flag of a historical region, not of a voivodeship.' }),
  plRegion('west-pomeranian', 'the West Pomeranian Voivodeship', upright([W, '#E30613', W]), [], { note: 'The coat of arms with its red griffin is left out.' }),

  plCity('gdansk', 'Gdańsk', plain('#DA121A'), [
    charge('crown', 0.2, 0.2, 0.2, '#FFD700'), charge('cross', 0.2, 0.6, 0.23, W, row(2, 0.3, 90)),
  ], { note: 'The two white crosses have straight arms here instead of flared ones, and the crown is a generic one.' }),
  plCity('krakow', 'Kraków', level([W, '#0072CE'])),
  plCity('lodz', 'Łódź', level(['#FFD700', POLISH_RED]), [], { note: ARMS }),
  plCity('lublin', 'Lublin', level([W, '#009640', '#E30613'], [2, 1, 2]), [], { versionNote: 'The plain flag. The official version adds the coat of arms.' }),
  city(PL, flag('pl-city-szczecin', 'Szczecin', [1, 2], repeating(6, ['#E30613', '#0057A8']), [], { note: ARMS })),
  plCity('warsaw', 'Warsaw', level(['#FFD700', '#E4002B'])),
  plCity('wroclaw', 'Wrocław', level(['#E30613', '#FFD100'])),
];

const CZ = 'Czechia';
const OTHERS: readonly SubnationalFlag[] = [
  regional(CZ, flag('cz-central-bohemia', 'Central Bohemia', [2, 3], quartered('#DA121A', W, W, '#DA121A'), [
    charge('eagle', 0.75, 0.25, 0.42, K), charge('waves', 0.25, 0.75, 0.42, '#0057A8'),
  ], { note: 'The two white Bohemian lions are left out, and the flaming eagle and the waves are generic ones.' })),
  regional(CZ, flag('cz-hradec-kralove', 'the Hradec Králové Region', [2, 3], quartered('#DA121A', '#0057A8', '#0057A8', '#DA121A'), [
    charge('crown', 0.25, 0.75, 0.32, '#FFD700'),
  ], { note: 'The two white Bohemian lions and the golden letter are left out, and the crown is a generic one.' })),
  city(CZ, flag('cz-city-brno', 'Brno', [2, 3], level([W, '#DA121A', W, '#DA121A']))),
  city(CZ, flag('cz-city-prague', 'Prague', [2, 3], level(['#FFD700', '#E30613']))),
  city('Slovakia', flag('sk-city-bratislava', 'Bratislava', [2, 3], level([W, '#E30613']))),
  city('Hungary', flag('hu-city-budapest', 'Budapest', [2, 3], plain(W), [
    charge('triangle', 0.4583, 0.05, 0.14, '#CE2939', { id: 'teeth-top-red', rotation: 180, ...row(6, 0.25) }),
    charge('triangle', 0.5417, 0.05, 0.14, '#477050', { id: 'teeth-top-green', rotation: 180, ...row(6, 0.25) }),
    charge('triangle', 0.4583, 0.95, 0.14, '#CE2939', { id: 'teeth-bottom-red', ...row(6, 0.25) }),
    charge('triangle', 0.5417, 0.95, 0.14, '#477050', { id: 'teeth-bottom-green', ...row(6, 0.25) }),
  ], { note: 'The coat of arms is left out, and the number of red and green triangles along the edges is approximate.' })),
];

/** Regional and city flags of the German-speaking countries, the Low Countries and Central Europe. */
export const REGIONAL_CENTRAL_EUROPE: readonly SubnationalFlag[] = [
  ...GERMANY, ...AUSTRIA, ...SWITZERLAND, ...NETHERLANDS, ...BELGIUM, ...POLAND, ...OTHERS,
];

const UNSURE = 'Its colors and layout could not be recalled with confidence.';
const PLAIN_WHITE = 'Without its emblem it is a plain white field.';
const SAME_AS_CANTON = 'It uses the same design as the canton.';

export const SKIPPED_CENTRAL_EUROPE: ReadonlyArray<{ name: string; reason: string }> = [
  { name: 'Düsseldorf', reason: 'The order of its colors and its emblem could not be recalled with confidence.' },
  { name: 'the canton of Appenzell Ausserrhoden', reason: PLAIN_WHITE },
  { name: 'the canton of Appenzell Innerrhoden', reason: PLAIN_WHITE },
  { name: 'the canton of Basel-Landschaft', reason: PLAIN_WHITE },
  { name: 'the canton of Basel-Stadt', reason: PLAIN_WHITE },
  { name: 'the cities of Zurich, Bern, Geneva and Basel', reason: SAME_AS_CANTON },
  { name: 'Eindhoven', reason: 'The proportions of its upright and level stripes could not be recalled.' },
  { name: 'the province of Antwerp', reason: 'Its squares in four colors cannot be drawn as a checked field, and their order still has to be confirmed.' },
  { name: 'East Flanders', reason: UNSURE },
  { name: 'the Belgian province of Limburg', reason: PLAIN_WHITE },
  { name: 'the province of Liège', reason: UNSURE },
  { name: 'Walloon Brabant', reason: UNSURE },
  { name: 'the city of Brussels', reason: UNSURE },
  { name: 'Ghent', reason: UNSURE },
  { name: 'the cantons of Luxembourg', reason: UNSURE },
  { name: 'the municipalities of Liechtenstein', reason: UNSURE },
  { name: 'the Greater Poland Voivodeship', reason: 'It is not a rectangle, and flag documents are.' },
  { name: 'the Subcarpathian Voivodeship', reason: UNSURE },
  { name: 'the Świętokrzyskie Voivodeship', reason: UNSURE },
  { name: 'the Warmian-Masurian Voivodeship', reason: UNSURE },
  { name: 'Poznań', reason: UNSURE },
  { name: 'the other twelve Czech regions apart from Prague', reason: 'Their quartered banners of arms could not be recalled with confidence.' },
  { name: 'the regions of Slovakia', reason: UNSURE },
  { name: 'the counties of Hungary', reason: UNSURE },
];
