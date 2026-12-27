import {
  arc, bend, border, canton, charge, crescent, cross, disc, flag, ground, halfDisc, hoistBand, level, pall, plain,
  quartered, ring, row, saltire, star, triangle, upright, wavy, type ChargeInput, type OverlayInput,
} from './encode';
import { city, regional, type SubnationalFlag } from './subnational';

const W = '#FFFFFF';
const K = '#000000';
const YELLOW = '#FCD116';

const JAPAN = 'Japan';
const RUSSIA = 'Russia';
const UKRAINE = 'Ukraine';
const MALAYSIA = 'Malaysia';
const UAE = 'the United Arab Emirates';
const MYANMAR = 'Myanmar';
const ETHIOPIA = 'Ethiopia';
const SOMALIA = 'Somalia';

const ARMS = 'The coat of arms is left out.';

type Parts = ReadonlyArray<OverlayInput | ChargeInput>;

/** A Japanese prefecture: one emblem on a plain 2:3 field. The library has none of the emblems, so all but a few are stand-ins. */
const prefecture = (id: string, name: string, field: string, emblem: Parts, note?: string): SubnationalFlag =>
  regional(JAPAN, flag(`jp-${id}`, name, [2, 3], plain(field), [...emblem], note === undefined ? {} : { note }));

const JAPANESE: readonly SubnationalFlag[] = [
  prefecture('hokkaido', 'Hokkaido', '#0B2B66', [charge('star-7', 0.5, 0.5, 0.72, W, { id: 'part-star-edging' }), charge('star-7', 0.5, 0.5, 0.52, '#D7003A')]),
  prefecture('aomori', 'Aomori Prefecture', W, [crescent(0.5, 0.5, 0.56, '#006E54', { rotation: -90 })],
    'A crescent with its horns up stands in for the green map of the prefecture and its two peninsulas.'),
  prefecture('iwate', 'Iwate Prefecture', '#5B7480', [disc(0.5, 0.5, 0.54, W)], 'A plain disc stands in for the emblem, a rounded form of the character for "rock".'),
  prefecture('miyagi', 'Miyagi Prefecture', '#00693E', [charge('trefoil', 0.5, 0.5, 0.6, W)], 'A plain trefoil stands in for the three stylized bush clover leaves.'),
  prefecture('akita', 'Akita Prefecture', '#8B2A2B', [crescent(0.5, 0.5, 0.54, W, { rotation: 135 })], 'A crescent stands in for the emblem, a curved form of the letter "a".'),
  prefecture('yamagata', 'Yamagata Prefecture', '#2A8FD0', [charge('triangle', 0.5, 0.53, 0.42, W, row(3, 0.26))],
    'Three plain triangles stand in for the joined mountains of the emblem.'),
  prefecture('fukushima', 'Fukushima Prefecture', '#E5462D', [charge('ring', 0.5, 0.5, 0.56, W)], 'A ring stands in for the round emblem, a stylized form of the syllable "fu".'),
  prefecture('ibaraki', 'Ibaraki Prefecture', '#11469B', [disc(0.5, 0.5, 0.56, W), charge('ring', 0.5, 0.5, 0.34, '#11469B')],
    'A disc with a ring stands in for the opening rosebud and its spiral petals.'),
  prefecture('tochigi', 'Tochigi Prefecture', '#00704A', [charge('triangle', 0.5, 0.5, 0.36, W, row(3, 0.2, 90))],
    'Three stacked triangles stand in for the emblem, which has three arrows pointing up.'),
  prefecture('gunma', 'Gunma Prefecture', '#6A3A8E', [
    crescent(0.5, 0.52, 0.34, W, { rotation: 90, ...ring(3, 0.25, 0, 'outward') }), charge('square', 0.5, 0.52, 0.16, W),
  ], 'A small square stands in for the character "gun" between the three crescents.'),
  prefecture('saitama', 'Saitama Prefecture', W, [disc(0.5, 0.5, 0.085, '#E60012', ring(16, 0.27))], 'Sixteen small discs stand in for the ring of comma-shaped beads.'),
  prefecture('tokyo', 'Tokyo', '#7B2D8E', [charge('star-6', 0.5, 0.5, 0.62, W), disc(0.5, 0.5, 0.4, W)],
    'A disc on a six-pointed star stands in for the metropolitan crest, a sun with six short rays.'),
  prefecture('kanagawa', 'Kanagawa Prefecture', W, [charge('diamond', 0.5, 0.5, 0.56, '#0068B7', { rotation: 90 })],
    'A plain diamond stands in for the blue emblem, a stylized form of the character "kana".'),
  prefecture('niigata', 'Niigata Prefecture', '#D7252D', [charge('ring', 0.5, 0.5, 0.56, '#F3C300'), disc(0.5, 0.5, 0.2, '#F3C300')],
    'A ring and a disc stand in for the round golden emblem, which is made of characters.'),
  prefecture('ishikawa', 'Ishikawa Prefecture', '#0074BE', [charge('triangle', 0.5, 0.52, 0.56, W)],
    'A plain triangle stands in for the emblem, which joins the characters of the name with the outline of the prefecture.'),
  prefecture('fukui', 'Fukui Prefecture', '#0E3A7C', [charge('ring', 0.5, 0.5, 0.54, W)], 'A ring stands in for the round emblem, which is made of the syllables of the name.'),
  prefecture('yamanashi', 'Yamanashi Prefecture', '#7A2459', [charge('mountain', 0.5, 0.5, 0.56, W)],
    'A plain mountain stands in for the emblem, an outline of Mount Fuji around three stylized people.'),
  prefecture('nagano', 'Nagano Prefecture', '#F07F19', [disc(0.5, 0.5, 0.6, W), charge('bird', 0.5, 0.5, 0.38, '#F07F19')],
    'A plain bird stands in for the emblem on the white disc, a mountain and its reflection that together look like a flying bird.'),
  prefecture('gifu', 'Gifu Prefecture', W, [charge('ring', 0.5, 0.5, 0.58, '#00873C'), charge('square', 0.5, 0.5, 0.24, '#00873C')],
    'A square stands in for the character "gi" inside the ring.'),
  prefecture('shizuoka', 'Shizuoka Prefecture', '#0078C1', [charge('mountain', 0.5, 0.5, 0.62, ['#E9531D', W])],
    'A plain mountain stands in for the emblem, which joins Mount Fuji with a rounded map of the prefecture.'),
  prefecture('aichi', 'Aichi Prefecture', '#C9171E', [charge('rising-sun', 0.5, 0.5, 0.6, W)],
    'A plain rising sun stands in for the emblem, a sun over the sea made of the letters of the name.'),
  prefecture('mie', 'Mie Prefecture', '#17508F', [crescent(0.5, 0.5, 0.52, W, { rotation: -90 }), disc(0.5, 0.44, 0.18, W)],
    'A crescent and a disc stand in for the emblem, a stylized letter "mi" with a pearl.'),
  prefecture('shiga', 'Shiga Prefecture', '#0080C6', [charge('ring', 0.5, 0.5, 0.34, W), charge('square', 0.5, 0.5, 0.2, W, row(2, 0.46))],
    'A ring between two squares stands in for the emblem, letters set around Lake Biwa.'),
  prefecture('kyoto', 'Kyoto Prefecture', '#6E4A9E', [charge('diamond', 0.5, 0.5, 0.3, W, { id: 'petals', ...ring(6, 0.17, 0, 'outward') }), disc(0.5, 0.5, 0.16, '#E8B923')],
    'Six plain petals and a gold disc stand in for the flower-shaped emblem and the stylized character inside it.'),
  prefecture('osaka', 'Osaka Prefecture', '#1B59A8', [disc(0.5, 0.58, 0.4, W), disc(0.5, 0.31, 0.15, W, row(3, 0.18)), disc(0.5, 0.58, 0.2, '#1B59A8')],
    'Plain discs stand in for the stylized cluster of gourds.'),
  prefecture('hyogo', 'Hyogo Prefecture', '#0079C2', [charge('waves', 0.5, 0.5, 0.6, W)],
    'Plain waves stand in for the emblem, a wave-shaped form of the character "hyo".'),
  prefecture('nara', 'Nara Prefecture', W, [charge('ring', 0.5, 0.5, 0.6, '#B3203C'), disc(0.5, 0.5, 0.22, '#B3203C')],
    'The ring is drawn closed and even, without the shape of the letter "na".'),
  prefecture('wakayama', 'Wakayama Prefecture', W, [crescent(0.5, 0.52, 0.56, '#1D3F8B', { rotation: 90 })],
    'A crescent with its horns down stands in for the blue emblem, a broad form of the letter "wa".'),
  prefecture('tottori', 'Tottori Prefecture', '#0067B1', [charge('bird', 0.5, 0.5, 0.6, W)], 'A plain bird stands in for the emblem, a bird in the shape of the letter "to".'),
  prefecture('shimane', 'Shimane Prefecture', '#8A2349', [disc(0.5, 0.5, 0.25, '#F0C24B', ring(4, 0.16, 45))],
    'Four plain discs stand in for the emblem, four cloud-like rounded letters around a center.'),
  prefecture('hiroshima', 'Hiroshima Prefecture', '#96203A', [charge('ring', 0.5, 0.5, 0.56, W), disc(0.54, 0.46, 0.26, W)],
    'A ring and a disc stand in for the round emblem, a stylized letter "hi".'),
  prefecture('yamaguchi', 'Yamaguchi Prefecture', '#A63B25', [crescent(0.5, 0.52, 0.56, W, { rotation: -90 }), disc(0.5, 0.36, 0.16, W)],
    'A crescent and a disc stand in for the emblem, a bird flying toward the sun made of the characters of the name.'),
  prefecture('tokushima', 'Tokushima Prefecture', '#14286E', [charge('bird', 0.5, 0.5, 0.6, '#F5D33F')],
    'A plain bird stands in for the emblem, a flying bird made of letters.'),
  prefecture('kagawa', 'Kagawa Prefecture', '#5B7F2B', [charge('diamond', 0.5, 0.5, 0.56, W)],
    'A plain diamond stands in for the emblem, a letter "ka" drawn as a mountain and an olive leaf.'),
  prefecture('kochi', 'Kochi Prefecture', '#A32638', [charge('ring', 0.5, 0.54, 0.46, W), charge('diamond', 0.5, 0.34, 0.34, W)],
    'A ring and a diamond stand in for the emblem, a circle with an upright point made of letters.'),
  prefecture('fukuoka', 'Fukuoka Prefecture', '#0068B6', [disc(0.5, 0.51, 0.25, W, { id: 'petals', ...ring(5, 0.17) }), disc(0.5, 0.51, 0.14, '#0068B6')],
    'Five plain petals stand in for the plum blossom, which is made of letters.'),
  prefecture('saga', 'Saga Prefecture', '#4FA646', [disc(0.5, 0.52, 0.32, W, { id: 'petals', ...ring(3, 0.16) }), disc(0.5, 0.52, 0.15, '#E5352B')],
    'Three plain petals stand in for the stylized camphor blossom.'),
  prefecture('oita', 'Oita Prefecture', W, [charge('ring', 0.5, 0.5, 0.6, '#E60012'), charge('triangle', 0.5, 0.48, 0.3, '#E60012')],
    'A triangle stands in for the character "o" inside the ring.'),
  prefecture('kagoshima', 'Kagoshima Prefecture', W, [crescent(0.5, 0.5, 0.6, '#1C2A5A', { rotation: 90 }), disc(0.5, 0.54, 0.17, '#E60012')],
    'A crescent with its horns down stands in for the map of the prefecture and its two peninsulas.'),
  prefecture('okinawa', 'Okinawa Prefecture', W, [
    disc(0.5, 0.5, 0.62, '#C9152B'), disc(0.5, 0.53, 0.46, W, { id: 'part-ring' }), disc(0.5, 0.5, 0.27, '#C9152B', { id: 'inner-disc' }),
  ], 'The circles are only roughly placed inside one another.'),

  city(JAPAN, flag('jp-city-yokohama', 'Yokohama', [2, 3], plain(W), [charge('diamond', 0.5, 0.5, 0.58, '#E60012', { rotation: 90 })], {
    note: 'A plain diamond stands in for the red emblem, the letters "hama" fitted into a diamond.',
  })),
  city(JAPAN, flag('jp-city-nagoya', 'Nagoya', [2, 3], plain(W), [
    charge('ring', 0.5, 0.5, 0.64, '#E60012'), charge('square', 0.44, 0.5, 0.075, '#E60012', { rotation: 20, id: 'stroke', ...row(6, 0.045, 110) }),
    charge('square', 0.56, 0.5, 0.075, '#E60012', { rotation: -20, id: 'stroke', ...row(6, 0.045, 70) }),
  ], { note: 'Two straight bars stand in for the strokes of the character "eight" inside the ring.' })),
  city(JAPAN, flag('jp-city-osaka', 'Osaka', [2, 3], plain('#1C4F9C'), [
    charge('square', 0.5, 0.5, 0.1, W, { id: 'post', ...row(8, 0.075, 90) }), charge('square', 0.5, 0.34, 0.07, W, { id: 'bar', ...row(7, 0.05) }),
    charge('square', 0.5, 0.5, 0.09, W, { id: 'brace', rotation: 45, ...ring(2, 0.13, 90) }),
  ], { note: 'A post with a crossbar and two blocks stands in for the emblem, an old channel marker with slanting braces.' })),
  city(JAPAN, flag('jp-city-kobe', 'Kobe', [2, 3], plain(W), [charge('ring', 0.5, 0.5, 0.42, '#00803C', row(2, 0.24))], {
    note: 'Two overlapping rings stand in for the emblem, two linked arcs that recall the letter "ka" and the two old harbors.',
  })),
];

const RUSSIAN: readonly SubnationalFlag[] = [
  flag('ru-adygea', 'Adygea', [1, 2], plain('#009A3D'), [star(0.5, 0.6, 0.1, YELLOW, arc(9, 0.44, -78, 78)), star(0.5, 0.36, 0.1, YELLOW, row(3, 0.16))], {
    note: 'The three crossed golden arrows are left out.',
  }),
  flag('ru-altai-republic', 'the Altai Republic', [1, 2], level([W, '#4A9BDC', W, '#4A9BDC'], [15, 1, 1, 7]), [], {
    note: 'The widths of the stripes are only roughly right.',
  }),
  flag('ru-altai-krai', 'Altai Krai', [2, 3], plain('#D52B1E'), [hoistBand(0.2, '#3B7DC4'), charge('wheat-ear', 0.1, 0.5, 0.7, YELLOW)], {
    note: 'The coat of arms in the center is left out.',
  }),
  flag('ru-amur-oblast', 'Amur Oblast', [2, 3], wavy(level(['#D52B1E', W, '#0039A6'], [12, 1, 6]), 4, 0.05), [], { note: 'The waves are only roughly drawn.' }),
  flag('ru-arkhangelsk-oblast', 'Arkhangelsk Oblast', [2, 3], plain(W), [saltire(0.13, '#0039A6')], { note: 'The coat of arms over the center of the saltire is left out.' }),
  flag('ru-astrakhan-oblast', 'Astrakhan Oblast', [2, 3], plain('#0066B3'), [charge('crown', 0.5, 0.32, 0.3, YELLOW), charge('sword', 0.5, 0.68, 0.34, W, { rotation: 90 })], {
    note: 'A plain crown and a straight sword stand in for the golden crown and the curved eastern sword.',
  }),
  flag('ru-bashkortostan', 'Bashkortostan', [2, 3], level(['#0072BC', W, '#00953A']), [charge('ring', 0.5, 0.5, 0.3, '#E8B00F'), charge('star-7', 0.5, 0.5, 0.18, '#E8B00F')], {
    note: 'A seven-pointed star stands in for the seven-petaled kurai flower inside the ring.',
  }),
  flag('ru-buryatia', 'Buryatia', [1, 2], level(['#0F4FA8', W, '#FCD116'], [2, 1, 1]), [disc(0.13, 0.2, 0.12, YELLOW), crescent(0.13, 0.31, 0.2, YELLOW, { rotation: -90 })], {
    note: 'The flame above the sun and moon is left out.',
  }),
  flag('ru-chechnya', 'Chechnya', [2, 3], level(['#009A3D', W, '#D52B1E'], [13, 2, 7]), [hoistBand(0.1, W)], { note: 'The golden ornament on the white hoist band is left out.' }),
  flag('ru-chuvashia', 'Chuvashia', [5, 8], level(['#FFCD00', '#94173A'], [4, 1]), [
    charge('tree', 0.5, 0.58, 0.5, '#94173A'), charge('star-8', 0.5, 0.58, 0.14, '#94173A', arc(3, 0.41, -42, 42)),
  ], { note: 'A plain tree stands in for the angular tree of life.' }),
  flag('ru-dagestan', 'Dagestan', [2, 3], level(['#009A3D', '#0091D5', '#D52B1E'])),
  flag('ru-ingushetia', 'Ingushetia', [2, 3], level(['#009A3D', W, '#009A3D'], [1, 4, 1]), [
    charge('ring', 0.5, 0.5, 0.32, '#E3000F'), charge('square', 0.5, 0.5, 0.055, '#E3000F', { id: 'ray', ...ring(3, 0.19, 0, 'outward') }),
  ], { note: 'The three curved rays of the solar sign are drawn as short stubs.' }),
  flag('ru-irkutsk-oblast', 'Irkutsk Oblast', [2, 3], upright(['#0067B9', W, '#0067B9'], [1, 2, 1]), [], {
    note: 'The black babr with a red sable in its jaws and the green cedar branches around it are left out.',
  }),
  flag('ru-jewish-autonomous-oblast', 'the Jewish Autonomous Oblast', [2, 3], plain(W), (
    ['#E3000F', '#F39200', '#FFED00', '#009640', '#36A9E1', '#1D3F94', '#662483'].map((color, i): OverlayInput => ({
      type: 'fess', y: 0.5 + (i - 3) / 30, width: 1 / 40, color,
    }))
  )),
  flag('ru-kabardino-balkaria', 'Kabardino-Balkaria', [2, 3], level(['#1B75BC', W, '#009A3D']), [
    disc(0.5, 0.5, 0.3, '#1B75BC'), halfDisc(0.5, 0.5, 0.15, '#009A3D', 180), charge('mountain', 0.5, 0.485, 0.2, W),
  ], { note: 'A plain mountain stands in for the white outline of Mount Elbrus.' }),
  flag('ru-kaliningrad-oblast', 'Kaliningrad Oblast', [2, 3], level(['#D52B1E', '#FFD500', '#1B3F94'], [7, 1, 7]), [charge('tower', 0.18, 0.23, 0.32, W)], {
    note: 'A plain tower stands in for the castle with its open gate and the monogram on it.',
  }),
  flag('ru-kalmykia', 'Kalmykia', [1, 2], plain('#FFCC00'), [
    disc(0.5, 0.5, 0.57, '#1F8FD1'), charge('diamond', 0.5, 0.6, 0.27, W, { id: 'petals', ...arc(5, 0.14, -80, 80, 'outward') }),
  ], { note: 'Five plain petals stand in for the nine-petaled lotus.' }),
  flag('ru-kamchatka-krai', 'Kamchatka Krai', [2, 3], level([W, '#0067B9'], [2, 1]), [charge('mountain', 0.2, 0.34, 0.34, ['#2B2B2B', '#D52B1E'])], {
    note: 'One mountain with a red top stands in for the three erupting volcanoes and the sea below them.',
  }),
  flag('ru-karachay-cherkessia', 'Karachay-Cherkessia', [1, 2], level(['#2A8FD8', '#009A3D', '#D52B1E']), [
    disc(0.5, 0.5, 0.34, '#FFE36E'), charge('mountain', 0.5, 0.5, 0.2, ['#7F8C8D', W]),
  ], { note: 'A plain mountain stands in for the rising sun behind the mountain pass on the disc.' }),
  flag('ru-karelia', 'Karelia', [2, 3], level(['#E3000F', '#1B9AD6', '#009A3D'])),
  flag('ru-khabarovsk-krai', 'Khabarovsk Krai', [2, 3], level([W, '#3E9BDC']), [triangle(0.5, '#009A3D')]),
  flag('ru-khakassia', 'Khakassia', [1, 2], level(['#0F4FA8', W, '#D52B1E']), [hoistBand(0.25, '#009A3D'), charge('ring', 0.125, 0.5, 0.26, YELLOW), disc(0.125, 0.5, 0.1, YELLOW)], {
    note: 'The four small rays around the solar sign are left out.',
  }),
  flag('ru-khanty-mansi', 'Khanty-Mansi Autonomous Okrug', [1, 2], level(['#0067B9', '#009A3D']), [
    { type: 'pale', x: 0.975, width: 0.05, color: W }, charge('crown', 0.13, 0.25, 0.22, W),
  ], { note: 'A plain crown stands in for the white ornament shaped like antlers.' }),
  flag('ru-komi', 'the Komi Republic', [2, 3], level(['#0F5FB4', '#009A3D', W])),
  flag('ru-krasnodar-krai', 'Krasnodar Krai', [2, 3], level(['#0067B9', '#B5174B', '#009A3D'], [1, 2, 1]), [], { note: 'The golden coat of arms in the center is left out.' }),
  flag('ru-mordovia', 'Mordovia', [2, 3], level(['#A6192E', W, '#16277A'], [1, 2, 1]), [charge('star-8', 0.5, 0.5, 0.32, '#A6192E')], {
    note: 'An eight-pointed star stands in for the solar rosette with its eight split arms.',
  }),
  flag('ru-north-ossetia', 'North Ossetia', [1, 2], level([W, '#D52B1E', '#FFD200'])),
  flag('ru-omsk-oblast', 'Omsk Oblast', [2, 3], upright(['#D52B1E', W, '#D52B1E']), [{ type: 'pale', x: 0.5, width: 1 / 9, color: '#0067B9' }], {
    note: 'The wavy blue line in the white band is drawn straight.',
  }),
  flag('ru-rostov-oblast', 'Rostov Oblast', [2, 3], level(['#0067B9', '#FFD200', '#D52B1E']), [hoistBand(0.2, W)], { note: 'The coat of arms is left out.' }),
  flag('ru-sakha', 'Sakha', [1, 2], level(['#3FA0DC', W, '#D52B1E', '#009A3D'], [12, 1, 1, 2]), [disc(0.5, 0.375, 0.42, W)]),
  flag('ru-samara-oblast', 'Samara Oblast', [2, 3], level(['#D52B1E', W, '#0067B9']), [], { note: ARMS }),
  flag('ru-saratov-oblast', 'Saratov Oblast', [2, 3], level([W, '#D52B1E'], [2, 1]), [], { note: ARMS }),
  flag('ru-sverdlovsk-oblast', 'Sverdlovsk Oblast', [2, 3], level([W, '#0067B9', W, '#009A3D'], [7, 9, 1, 3]), [], { note: ARMS }),
  flag('ru-tatarstan', 'Tatarstan', [1, 2], level(['#009A3D', W, '#D52B1E'], [7, 1, 7])),
  flag('ru-tuva', 'Tuva', [2, 3], plain('#4189DD'), [triangle(0.33, '#FFD200'), pall(0.33, 0.11, '#4189DD', [W, 0.035])]),
  flag('ru-udmurtia', 'Udmurtia', [1, 2], upright([K, W, '#CE1126']), [charge('star-8', 0.5, 0.5, 0.4, '#CE1126')], {
    note: 'An eight-pointed star stands in for the solar sign, a cross with eight stepped arms.',
  }),
].map((f) => regional(RUSSIA, f));

/** A canton with a crescent and star, as in several Malaysian states. The horns point toward the fly. */
const moonCanton = (color: string): ChargeInput => charge('crescent-star', 0.25, 0.25, 0.34, color);
const NINE_POINTS = [0, 40, 80];

const MALAYSIAN: readonly SubnationalFlag[] = [
  flag('my-johor', 'Johor', [1, 2], plain('#010082'), [canton(0.5, 0.5, '#CC0000'), moonCanton(W)]),
  flag('my-kedah', 'Kedah', [1, 2], plain('#CC0000'), [
    charge('wheat-ear', 0.14, 0.27, 0.36, '#FFCC00', { ...ring(2, 0.12, 90) }), crescent(0.14, 0.36, 0.22, '#007A33', { rotation: -90 }), charge('square', 0.14, 0.22, 0.13, '#FFCC00', { id: 'shield' }),
  ], { note: 'Two plain ears, a block and a crescent stand in for the yellow rice sheaves, the shield and the green crescent.' }),
  flag('my-kelantan', 'Kelantan', [1, 2], plain('#DE1A22'), [crescent(0.5, 0.52, 0.5, W, { rotation: -90 }), star(0.5, 0.42, 0.2, W)], {
    note: 'The white spears and the two krises around the crescent and star are left out.',
    excludeFromMashup: true,
  }),
  flag('my-malacca', 'Malacca', [1, 2], level(['#CC0000', W]), [canton(0.5, 0.5, '#010082'), moonCanton('#FFCC00')]),
  flag('my-negeri-sembilan', 'Negeri Sembilan', [1, 2], plain('#FFCC00'), [
    canton(0.5, 0.5, '#CC0000'),
    // The black half of the canton, then the yellow ground again where the squares run past its edge.
    { ...ground(2, [1, 0.5], [0, 0], 0.46, K), id: 'part-black-half' },
    ground(2, [1, 1], [1, -0.2], 0.7, '#FFCC00'),
    ground(2, [0, 0.5], [1.2, 0.5], 0.4, '#FFCC00'),
  ]),
  flag('my-pahang', 'Pahang', [1, 2], level([W, K])),
  flag('my-penang', 'Penang', [1, 2], upright(['#63B1E5', W, '#FFDF00']), [charge('tree', 0.5, 0.5, 0.62, '#00843D')], {
    note: 'A plain tree stands in for the areca palm on its green mound.',
  }),
  flag('my-perak', 'Perak', [1, 2], level([W, '#FFCC00', K])),
  flag('my-perlis', 'Perlis', [1, 2], level(['#FFCC00', '#00209F'])),
  flag('my-putrajaya', 'Putrajaya', [1, 2], upright(['#010082', '#FFCC00', '#010082'], [1, 2, 1]), [], { note: 'The national coat of arms in the center is left out.' }),
  flag('my-sabah', 'Sabah', [1, 2], level(['#0F6FCB', W, '#EE2B2B']), [canton(0.5, 0.5, '#7FC4EE'), charge('mountain', 0.25, 0.26, 0.38, '#10239E')], {
    note: 'A plain mountain stands in for the outline of Mount Kinabalu.',
  }),
  flag('my-sarawak', 'Sarawak', [1, 2], plain('#FFCC00'), [
    // Two bands side by side, each one half of the diagonal stripe.
    ground(2, [0, 0], [2, 1], 0.2, K), { ...ground(2, [2, 1], [0, 0], 0.2, '#CC0000'), id: 'part-red-half' },
    ...NINE_POINTS.map((rotation, i) => charge('triangle', 0.5, 0.5, 0.36, '#FFCC00', { rotation, id: i ? 'part-star' : 'star' })),
  ]),
  flag('my-selangor', 'Selangor', [1, 2], quartered('#CC0000', '#FFCC00', '#FFCC00', '#CC0000'), [moonCanton(W)]),
  flag('my-terengganu', 'Terengganu', [1, 2], plain(K), [border(0.12, W), charge('crescent-star', 0.5, 0.5, 0.42, W)]),
].map((f) => regional(MALAYSIA, f));

const EMIRATE_RED = '#EF2B2D';
const EMIRATES: readonly SubnationalFlag[] = [
  flag('ae-abu-dhabi', 'Abu Dhabi', [1, 2], plain(EMIRATE_RED), [canton(1 / 3, 0.5, W)]),
  flag('ae-ajman', 'Ajman', [1, 2], plain(EMIRATE_RED), [hoistBand(0.25, W)]),
  flag('ae-dubai', 'Dubai', [1, 2], plain(EMIRATE_RED), [hoistBand(0.25, W)]),
  flag('ae-ras-al-khaimah', 'Ras al-Khaimah', [1, 2], plain(EMIRATE_RED), [border(0.22, W)]),
  flag('ae-sharjah', 'Sharjah', [1, 2], plain(EMIRATE_RED), [border(0.22, W)]),
  flag('ae-umm-al-quwain', 'Umm al-Quwain', [1, 2], plain(EMIRATE_RED), [hoistBand(0.25, W), charge('crescent-star', 0.625, 0.5, 0.5, W)]),
].map((f) => regional(UAE, f));

const UKRAINIAN: readonly SubnationalFlag[] = [
  regional(UKRAINE, flag('ua-donetsk-oblast', 'Donetsk Oblast', [2, 3], level(['#3F8FD6', K]), [charge('rising-sun', 0.5, 0.385, 0.44, '#FFD200')], {
    note: 'The five golden ovals that reflect the sun on the black ground are left out.',
  })),
  city(UKRAINE, flag('ua-city-lviv', 'Lviv', [1, 1], plain('#0F5FB4'), [border(0.08, '#FFD200'), charge('tower', 0.5, 0.5, 0.52, '#FFD200')], {
    note: 'A plain tower stands in for the city gate with three towers and a lion, and the border of yellow and blue triangles is drawn plain.',
  })),
  city(UKRAINE, flag('ua-city-odesa', 'Odesa', [2, 3], upright(['#D52B1E', W, '#FFD200']), [], { note: 'The coat of arms with its anchor is left out.' })),
];

const ADJARA_BLUE = '#123A8C';

const OTHERS: readonly SubnationalFlag[] = [
  city(RUSSIA, flag('ru-city-saint-petersburg', 'Saint Petersburg', [2, 3], plain('#DA2032'), [
    charge('anchor', 0.4, 0.47, 0.6, W, { rotation: 140 }), charge('anchor', 0.6, 0.47, 0.6, W, { rotation: -140 }),
    charge('square', 0.5, 0.5, 0.055, '#FFD200', { id: 'scepter', ...row(16, 0.042, 90) }),
  ], { note: 'Two equal anchors stand in for the sea anchor and the river anchor, and the eagle on the scepter is left out.' })),

  regional('Pakistan', flag('pk-azad-kashmir', 'Azad Kashmir', [2, 3], level(['#00622B', W, '#00622B', W, '#00622B', W, '#00622B', W, '#00622B'], [8, 1, 1, 1, 1, 1, 1, 1, 1]), [
    canton(1 / 3, 0.5, '#F7941D'), charge('crescent-star', 0.76, 0.25, 0.34, W, { rotation: -40 }),
  ], { note: 'The crescent, the star and the orange block are only roughly placed.', versionNote: 'Used by the regional government.' })),
  regional('Iraq', flag('iq-kurdistan-region', 'the Kurdistan Region', [2, 3], level(['#ED2024', W, '#278E43']), [charge('sun', 0.5, 0.5, 0.48, '#FEBD11')], {
    note: 'The sun has fewer rays here than its real 21.', versionNote: 'Used by the regional government.',
  })),
  regional('the Philippines', flag('ph-bangsamoro', 'Bangsamoro', [1, 2], level(['#00843D', W, '#D7182A']), [
    crescent(0.49, 0.5, 0.29, '#FFCC00'), charge('star-7', 0.515, 0.5, 0.12, '#FFCC00'), charge('sword', 0.5, 0.83, 0.42, W, { rotation: 90 }),
  ], { note: 'A straight sword stands in for the white kris.' })),

  regional(MYANMAR, flag('mm-chin-state', 'Chin State', [2, 3], level(['#0F4FA8', W, '#D52B1E']), [], { note: 'The pair of hornbills in the center is left out.' })),
  regional(MYANMAR, flag('mm-kayin-state', 'Kayin State', [2, 3], level(['#D52B1E', W, '#0F3F9E']), [
    canton(0.45, 2 / 3, '#0F3F9E'), charge('rising-sun', 0.225, 0.3, 0.42, '#D52B1E'),
  ], { note: 'The golden frog drum in front of the rising sun is left out.' })),
  regional(MYANMAR, flag('mm-mon-state', 'Mon State', [2, 3], plain('#D52B1E'), [charge('bird', 0.5, 0.5, 0.56, '#FFD200')], {
    note: 'A plain bird stands in for the golden hintha, a mythical shelduck.',
  })),
  regional(MYANMAR, flag('mm-shan-state', 'Shan State', [2, 3], level(['#FFD200', '#009A3D', '#E3202C']), [disc(0.5, 0.5, 0.5, W)])),

  regional(ETHIOPIA, flag('et-oromia', 'Oromia', [1, 2], level([K, '#E3202C', W]), [charge('tree', 0.5, 0.5, 0.42, '#00843D')], {
    note: 'A plain tree stands in for the sycamore fig and the emblem around it.',
  })),
  regional(ETHIOPIA, flag('et-somali-region', 'the Somali Region', [1, 2], level(['#00843D', W, '#E3202C']), [triangle(0.4, '#4189DD'), star(0.14, 0.5, 0.26, W)])),

  regional(SOMALIA, flag('so-puntland', 'Puntland', [2, 3], level(['#4189DD', W, '#009A3D']), [star(0.5, 1 / 6, 0.26, W)])),
  regional(SOMALIA, flag('so-somaliland', 'Somaliland', [1, 2], level(['#006C35', W, '#D21034']), [star(0.5, 0.5, 0.28, K)], {
    note: 'The white inscription on the green stripe is left out.',
    versionNote: 'Used by the government in Hargeisa. The status of Somaliland is disputed.',
    excludeFromMashup: true,
  })),
  regional('Tanzania', flag('tz-zanzibar', 'Zanzibar', [2, 3], level(['#0095D9', K, '#1EB53A']), [
    canton(0.4, 0.4, '#1EB53A'), { ...bend('bend-sinister', 0.23, K, [YELLOW, 0.07]), region: 'canton' } as OverlayInput,
  ], { note: 'The blue lower corner of the small national flag is drawn green.' })),
  regional('South Africa', flag('za-mpumalanga', 'Mpumalanga', [2, 3], wavy(level(['#0F4FA8', W, '#009A3D'], [5, 3, 5]), 6, 0.1), [
    hoistBand(0.25, '#D52B1E'), charge('star-8', 0.125, 0.5, 0.26, '#FFD200'),
  ], { note: 'The zigzag edges of the white band are drawn as waves, and an eight-pointed star stands in for the yellow flower-like star.' })),
  regional('the Comoros', flag('km-moheli', 'Mohéli', [2, 3], plain('#FFD200'), [star(0.5, 0.5, 0.56, '#D21034')])),

  regional('Georgia', flag('ge-adjara', 'Adjara', [2, 3], { type: 'stripes', orientation: 'horizontal', count: 7, colors: [ADJARA_BLUE, W] }, [
    canton(0.4, 3 / 7, W), { ...cross(0.2, '#FF0000'), region: 'canton' } as OverlayInput,
    ...[0.08, 0.32].flatMap((x) => [0.087, 0.342].map((y) => charge('cross', x, y, 0.08, '#FF0000'))),
  ], { note: 'The four small crosses of the national flag have straight arms here instead of flared ones.' })),
  regional('Uzbekistan', flag('uz-karakalpakstan', 'Karakalpakstan', [1, 2], level(['#0099B5', W, '#CE1126', '#FFD200', '#CE1126', W, '#1EB53A'], [16, 1, 1, 14, 1, 1, 16]), [
    crescent(0.09, 0.17, 0.22, W), star(0.09, 0.17, 0.05, W, arc(5, 0.145, 30, 150)),
  ], { note: 'The thin lines between the stripes and the places of the stars are only roughly right.' })),
  regional('Moldova', flag('md-gagauzia', 'Gagauzia', [1, 2], level(['#0F47AF', W, '#D52B1E'], [3, 1, 1]), [star(0.13, 0.32, 0.15, '#FFD200', ring(3, 0.14))])),

  city('Armenia', flag('am-city-yerevan', 'Yerevan', [1, 2], plain(W), [
    charge('triangle', 0.5, 0.5, 0.1, '#D52B1E', ring(12, 0.36, 0, 'outward')), disc(0.5, 0.5, 0.46, '#F2A33A'),
  ], { note: 'A plain disc stands in for the lion of the city emblem inside the ring of triangles.' })),
  city('Thailand', flag('th-city-bangkok', 'Bangkok', [2, 3], plain('#00744A'), [disc(0.5, 0.5, 0.62, W)], {
    note: 'A plain white disc stands in for the city seal, the god Indra riding an elephant.',
  })),
];

/** Regional and city flags of Asia, Africa and Eastern Europe. None has been reviewed by a person yet. */
export const REGIONAL_ASIA_AFRICA_EEUROPE: readonly SubnationalFlag[] = [
  ...JAPANESE, ...RUSSIAN, ...MALAYSIAN, ...EMIRATES, ...UKRAINIAN, ...OTHERS,
];

const UNSURE = 'The layout or colors could not be recalled with enough certainty.';
const ONLY_ARMS = 'Without its coat of arms or seal it is a plain field.';
const CONTESTED = 'The status of the territory or of its flag is contested.';

/** Flags in this part of the world left out on purpose, with the reason. */
export const SKIPPED_ASIA_AFRICA_EEUROPE: ReadonlyArray<{ name: string; reason: string }> = [
  ...['Chiba', 'Toyama', 'Okayama', 'Ehime', 'Nagasaki', 'Kumamoto', 'Miyazaki'].map((n) => ({ name: `${n} Prefecture`, reason: UNSURE })),
  { name: 'Sapporo, Kyoto, Fukuoka, Hiroshima, Kawasaki and Sendai (Japan)', reason: UNSURE },
  { name: 'Mari El and the remaining oblasts and krais of Russia', reason: UNSURE },
  { name: 'Moscow (Russia)', reason: ONLY_ARMS },
  { name: 'Crimea and Sevastopol', reason: CONTESTED },
  { name: 'Kyiv and Kharkiv (Ukraine)', reason: ONLY_ARMS },
  { name: 'the other oblasts of Ukraine', reason: UNSURE },
  { name: 'the regions of Belarus and Minsk', reason: ONLY_ARMS },
  { name: 'Kuala Lumpur and Labuan (Malaysia)', reason: UNSURE },
  { name: 'Fujairah (the United Arab Emirates)', reason: 'It uses the national flag.' },
  { name: 'the states of India', reason: 'No state has an official flag in use today.' },
  { name: 'Jammu and Kashmir', reason: CONTESTED },
  { name: 'Gilgit-Baltistan, Sindh, Punjab, Balochistan and Khyber Pakhtunkhwa (Pakistan)', reason: UNSURE },
  { name: 'Aceh (Indonesia)', reason: CONTESTED },
  { name: 'the other provinces of Indonesia, including Jakarta', reason: ONLY_ARMS },
  { name: 'Manila and other cities of the Philippines', reason: UNSURE },
  { name: 'Seoul and the provinces of South Korea', reason: 'Their flags are logos on white, often with lettering, that no available part resembles.' },
  { name: 'Taipei and other cities of Taiwan', reason: UNSURE },
  { name: 'Kachin, Kayah and Rakhine states (Myanmar)', reason: UNSURE },
  { name: 'Afar, Amhara, Tigray and the other regions of Ethiopia', reason: UNSURE },
  { name: 'Jubaland, Galmudug and South West State (Somalia)', reason: UNSURE },
  { name: 'Anjouan and Grande Comore (the Comoros)', reason: UNSURE },
  { name: 'Príncipe', reason: UNSURE },
  { name: 'Rodrigues (Mauritius)', reason: UNSURE },
  { name: 'Nakhchivan (Azerbaijan)', reason: 'It uses the national flag.' },
  { name: 'the other provinces of South Africa', reason: 'Most use a coat of arms, not a flag of their own.' },
  { name: 'states, counties and governorates of Nigeria, Kenya, Sudan, South Sudan, Morocco and Egypt', reason: UNSURE },
  { name: 'Kathmandu (Nepal)', reason: UNSURE },
  { name: 'Jerusalem', reason: CONTESTED },
];
