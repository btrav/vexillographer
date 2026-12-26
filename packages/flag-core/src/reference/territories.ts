import {
  arc, border, canton, charge, crescent, cross, diagonal, disc, flag, ground, halfDisc, level, lozenge, nordicCross, pile, plain,
  repeating, ring, row, saltire, star, triangle, unionCanton, upright, type ChargeInput,
} from './encode';
import type { ReferenceFlag } from './types';

const W = '#FFFFFF';
const K = '#000000';
const NAVY = '#012169';
const ARMS = 'The coat of arms is left out.';

/** A British ensign. Its shield is reduced to one block in the shield's main color, so that the family can be told apart. */
const ensign = (id: string, name: string, field: string, shield: string, size = 0.42, blue = 0.75): ReferenceFlag =>
  flag(id, name, [1, 2], plain(field), [unionCanton(), charge('square', blue, 0.5, size, shield, { id: 'shield' })], {
    note: 'The coat of arms is reduced to a plain block in one color.',
  });

const southernCross = (points: ReadonlyArray<readonly [number, number, number]>, color: string): ChargeInput[] =>
  points.map(([x, y, s]) => charge(s < 0.09 ? 'star-5' : 'star-7', x, y, s, color));

export const TERRITORIES: readonly ReferenceFlag[] = [
  flag('aland', 'Åland', [17, 26], plain('#0064AD'), [nordicCross(10.5 / 26, 3 / 17, '#DA0E15', ['#FFD300', 2 / 17])]),
  flag('american-samoa', 'American Samoa', [10, 19], plain('#000066'), [pile('fly', 1, 1, W, ['#BD1021', 0.05]), charge('eagle', 0.76, 0.5, 0.4, '#7B4A1E')], {
    note: 'The bald eagle is drawn as a plain spread eagle.',
  }),
  ensign('anguilla', 'Anguilla', NAVY, W),
  flag('aruba', 'Aruba', [2, 3], level(['#418FDE', '#FBE122', '#418FDE', '#FBE122', '#418FDE'], [24, 2, 2, 2, 6]), [
    charge('diamond', 0.165, 0.25, 0.39, W, { id: 'part-star-edging' }), charge('diamond', 0.165, 0.25, 0.39, W, { rotation: 90, id: 'part-star-edging' }),
    charge('diamond', 0.165, 0.25, 0.3, '#EF3340', { id: 'star' }), charge('diamond', 0.165, 0.25, 0.3, '#EF3340', { rotation: 90, id: 'part-star' }),
  ], { note: 'The four-pointed star is drawn heavier than it is.' }),
  ensign('bermuda', 'Bermuda', '#C8102E', W),
  flag('bonaire', 'Bonaire', [2, 3], diagonal('bend-sinister', W, '#012A87'), [
    ground(1.5, [0.63, 0], [0, 0.42], 0.4, '#F9D90F'), charge('ring', 0.29, 0.42, 0.26, K), charge('star-6', 0.29, 0.42, 0.17, '#DC171D'),
  ], { note: 'The compass points on the black ring are left out.' }),
  ensign('british-virgin-islands', 'the British Virgin Islands', NAVY, '#00A651'),
  ensign('cayman-islands', 'the Cayman Islands', NAVY, '#D4001A', 0.36),
  flag('christmas-island', 'Christmas Island', [1, 2], diagonal('bend', '#1C8A42', '#0021AD'), [
    southernCross([[0.125, 0.92, 0.12], [0.06, 0.66, 0.12], [0.125, 0.46, 0.12], [0.185, 0.62, 0.12], [0.15, 0.75, 0.07]], W), disc(0.5, 0.5, 0.3, '#FFC639'),
    charge('bird', 0.74, 0.23, 0.3, '#FFC639'),
  ], { note: 'The golden bosun bird is drawn as a plain bird, and the island map is left out.' }),
  flag('cocos-islands', 'the Cocos (Keeling) Islands', [1, 2], plain('#009000'), [
    disc(0.17, 0.27, 0.36, '#FFE000'), crescent(0.5, 0.5, 0.34, '#FFE000'),
    southernCross([[0.75, 0.83, 0.14], [0.64, 0.44, 0.14], [0.75, 0.17, 0.14], [0.86, 0.37, 0.14], [0.8, 0.53, 0.08]], '#FFE000'),
  ], { note: 'The palm tree is left out of the yellow disc.' }),
  flag('cook-islands', 'the Cook Islands', [1, 2], plain(NAVY), [unionCanton(), star(0.75, 0.5, 0.11, W, ring(15, 0.31))], {
    note: 'The red diagonals of the Union Jack are centered here; on the real flag they are offset.',
  }),
  flag('curacao', 'Curaçao', [2, 3], level(['#002B7F', '#F9E814', '#002B7F'], [5, 1, 2]), [star(1 / 9, 1 / 6, 0.167, W), star(2 / 9, 1 / 3, 0.222, W)]),
  flag('england', 'England', [3, 5], plain(W), [cross(0.2, '#CE1124')]),
  ensign('falkland-islands', 'the Falkland Islands', NAVY, '#7FB2E5', 0.46),
  flag('faroe-islands', 'the Faroe Islands', [8, 11], plain(W), [nordicCross(8 / 22, 1 / 8, '#EF303E', ['#005EB9', 1 / 16])]),
  flag('french-polynesia', 'French Polynesia', [2, 3], level(['#CE1126', W, '#CE1126'], [1, 2, 1]), [], { note: 'The emblem with its canoe is left out.' }),
  flag('gibraltar', 'Gibraltar', [1, 2], level([W, '#DA000C'], [2, 1]), [
    charge('tower', 0.5, 0.36, 0.5, '#DA000C'), charge('key', 0.5, 0.78, 0.3, '#F8D000'),
  ], { note: 'A single tower stands in for the castle with three towers.' }),
  flag('greenland', 'Greenland', [2, 3], level([W, '#D00C33']), [
    disc(7 / 18, 0.5, 2 / 3, '#D00C33'), halfDisc(7 / 18, 0.5, 1 / 3, W, 180),
  ]),
  flag('guam', 'Guam', [22, 41], plain('#00297B'), [border(0.05, '#C62139')], { note: 'The seal is left out.' }),
  flag('guernsey', 'Guernsey', [2, 3], plain(W), [cross(0.25, '#E8112D'), charge('cross', 0.5, 0.5, 0.78, '#F9DD16')], {
    note: 'The golden cross has straight, heavier arms here instead of slim, flared ones.',
  }),
  flag('hong-kong', 'Hong Kong', [2, 3], plain('#DE2910'), [charge('diamond', 0.5, 0.5, 0.3, W, { id: 'petals', ...ring(5, 0.15, 0, 'outward') })], {
    note: 'Five plain petals stand in for the bauhinia flower.',
  }),
  flag('isle-of-man', 'the Isle of Man', [1, 2], plain('#CF142B'), [disc(0.5, 0.5, 0.4, '#D8D8D8')], {
    note: 'A plain gray disc stands in for the three armored legs.',
  }),
  flag('jersey', 'Jersey', [3, 5], plain(W), [saltire(0.12, '#DF112D')], { note: 'The small coat of arms above the center is left out.' }),
  flag('kosovo', 'Kosovo', [5, 7], plain('#244AA5'), [
    charge('diamond', 0.5, 0.56, 0.55, '#D0A650', { id: 'map' }), star(0.5, 0.62, 0.1, W, arc(6, 0.46, -42, 42)),
  ], { note: 'A plain diamond stands in for the golden map.' }),
  flag('macau', 'Macau', [2, 3], plain('#00785E'), [
    star(0.5, 0.25, 0.17, '#FBD116'), star(0.415, 0.3, 0.09, '#FBD116'), star(0.585, 0.3, 0.09, '#FBD116'),
    star(0.35, 0.38, 0.09, '#FBD116'), star(0.65, 0.38, 0.09, '#FBD116'),
    charge('diamond', 0.5, 0.72, 0.36, W, { id: 'petals', ...arc(3, 0.18, -50, 50, 'outward') }),
  ], { note: 'Three plain petals stand in for the lotus, and the bridge and water are left out.' }),
  flag('martinique', 'Martinique', [2, 3], level(['#00A650', K]), [triangle(0.5, '#E31C23')]),
  ensign('montserrat', 'Montserrat', NAVY, '#5AB6E7', 0.36),
  flag('new-caledonia', 'New Caledonia', [1, 2], level(['#0035AD', '#ED4135', '#009543']), [
    disc(1 / 3, 0.5, 0.7, K, { id: 'part-disc-edging' }), disc(1 / 3, 0.5, 0.66, '#FAE600'),
  ], { note: 'The black roof spire is left out of the yellow disc.', versionNote: 'The Kanak flag, flown together with the French flag.' }),
  flag('niue', 'Niue', [1, 2], plain('#FEDD00'), [
    unionCanton(), disc(0.25, 0.25, 0.19, NAVY), star(0.25, 0.25, 0.17, '#FEDD00', { id: 'star' }), star(0.25, 0.25, 0.055, '#FEDD00', { ...row(2, 0.62), id: 'small-stars' }),
    star(0.25, 0.25, 0.055, '#FEDD00', { ...row(2, 0.36, 90), id: 'small-stars' }),
  ], { note: 'The red diagonals of the Union Jack are centered here; on the real flag they are offset.' }),
  flag('norfolk-island', 'Norfolk Island', [1, 2], upright(['#198200', W, '#198200'], [7, 9, 7]), [charge('conifer', 0.5, 0.5, 0.82, '#198200')], { note: 'The Norfolk Island pine is drawn as a plain fir tree.' }),
  flag('northern-mariana-islands', 'the Northern Mariana Islands', [20, 39], plain('#0071BC'), [
    charge('ring', 0.5, 0.5, 0.84, '#4FA84F', { id: 'wreath' }), charge('square', 0.5, 0.5, 0.32, '#8C8C8C', { id: 'stone' }), star(0.5, 0.47, 0.42, W),
  ], { note: 'A plain ring stands in for the flower wreath, and the latte stone is simplified.' }),
  ensign('pitcairn-islands', 'the Pitcairn Islands', NAVY, '#009E60', 0.36),
  flag('puerto-rico', 'Puerto Rico', [2, 3], repeating(5, ['#ED0000', W]), [triangle(0.577, '#0050F0'), star(0.192, 0.5, 0.34, W)]),
  flag('saba', 'Saba', [2, 3], level(['#DE2110', '#003994']), [lozenge(1, 1, W), star(0.5, 0.5, 0.5, '#FFD600')]),
  ensign('saint-helena', 'Saint Helena', NAVY, '#4F8F9F', 0.42),
  flag('sint-maarten', 'Sint Maarten', [2, 3], level(['#DC171D', '#012A87']), [triangle(0.5, W)], { note: ARMS }),
  ensign('south-georgia', 'South Georgia and the South Sandwich Islands', NAVY, '#B8D8C0', 0.42),
  flag('taiwan', 'Taiwan', [2, 3], plain('#FE0000'), [
    canton(0.5, 0.5, '#000095'), charge('star-6', 0.25, 0.25, 0.375, W, { id: 'sun' }), charge('star-6', 0.25, 0.25, 0.375, W, { rotation: 30, id: 'part-sun' }),
    disc(0.25, 0.25, 0.213, '#000095', { id: 'part-gap' }), disc(0.25, 0.25, 0.1875, W, { id: 'part-sun-disc' }),
  ]),
  flag('tokelau', 'Tokelau', [1, 2], plain('#00247D'), [
    charge('triangle', 0.6, 0.5, 0.75, '#FED100', { rotation: 10, id: 'sail' }),
    star(0.13, 0.28, 0.12, W), star(0.24, 0.42, 0.12, W), star(0.07, 0.46, 0.12, W), star(0.14, 0.7, 0.13, W),
  ], { note: 'A plain triangle stands in for the sailing canoe.' }),
  ensign('turks-and-caicos-islands', 'the Turks and Caicos Islands', NAVY, '#FCD116', 0.42),
  flag('wales', 'Wales', [3, 5], level([W, '#00AB39']), [], { note: 'The red dragon is left out.' }),
  flag('western-sahara', 'Western Sahara', [1, 2], level([K, W, '#007A3D']), [
    triangle(1 / 3, '#C4111B'), crescent(0.54, 0.5, 0.26, '#C4111B'), star(0.575, 0.5, 0.13, '#C4111B', { rotation: -18 }),
  ]),
];
