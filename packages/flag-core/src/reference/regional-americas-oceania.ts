import {
  arc, bend, border, canton, charge, crescent, cross, diagonal, disc, fess, flag, halfDisc, hoistBand, level, lozenge,
  nordicCross, plain, quartered, repeating, ring, row, saltire, star, triangle, unionCanton, upright, wavy,
  type ChargeInput, type OverlayInput,
} from './encode';
import { city, regional, type SubnationalFlag } from './subnational';
import type { EncodedFlag } from './types';

const W = '#FFFFFF';
const K = '#000000';
const NAVY = '#012169';
const RED = '#C8102E';
const ARMS = 'The coat of arms is left out.';
const ARMS_BLOCK = 'The coat of arms is reduced to a plain block.';

/** An upright rectangle of `w` by `h` flag heights centered on `x`, `y`: a run of overlapping squares. */
function block(x: number, y: number, w: number, h: number, color: string, id = 'part-block'): ChargeInput {
  const side = Math.min(w, h);
  const long = Math.max(w, h);
  const count = Math.ceil(long / side - 0.03);
  if (count < 2) return charge('square', x, y, side / 0.8, color, { id });
  return charge('square', x, y, side / 0.8, color, { id, ...row(count, (long - side) / (count - 1), w >= h ? 0 : 90) });
}

type Star = readonly [x: number, y: number, size: number];
const stars = (points: readonly Star[], color: string, kind = 'star-5'): ChargeInput[] =>
  points.map(([x, y, s]) => charge(kind, x, y, s, color, { id: 'star' }));

/** The Southern Cross with its small fifth star, centered on `x`, `y`; `k` is its height in flag heights. */
const crux = (aspect: number, x: number, y: number, k: number, size: number, color: string, kind = 'star-5'): ChargeInput[] =>
  stars([
    [x, y - k / 2, size], [x, y + k / 2, size], [x - (k * 0.36) / aspect, y - k * 0.06, size], [x + (k * 0.34) / aspect, y - k * 0.14, size],
    [x + (k * 0.16) / aspect, y + k * 0.12, size * 0.6],
  ], color, kind);

/** An Australian state flag: a blue ensign with the state badge in the fly. */
const australian = (id: string, name: string, badge: ChargeInput[], note?: string): SubnationalFlag =>
  regional('Australia', flag(id, name, [1, 2], plain(NAVY), [unionCanton(), badge], note ? { note } : {}));

/** A Canadian red ensign: a shield with the cross of St. George above and green below. */
const redEnsign = (id: string, name: string, extra: ChargeInput[], note: string): EncodedFlag =>
  flag(id, name, [1, 2], plain(RED), [
    unionCanton(),
    block(0.75, 0.55, 0.42, 0.38, '#00843D', 'shield'),
    block(0.75, 0.33, 0.42, 0.16, W), block(0.75, 0.33, 0.42, 0.045, RED), block(0.75, 0.33, 0.045, 0.16, RED),
    extra,
  ], { note });

const CANADA: readonly SubnationalFlag[] = [
  regional('Canada', flag('ca-alberta', 'Alberta', [1, 2], plain('#00388D'), [
    block(0.5, 0.5, 0.5, 0.58, '#7DB8E0', 'shield'),
    block(0.5, 0.28, 0.5, 0.14, W), block(0.5, 0.28, 0.5, 0.04, RED), block(0.5, 0.28, 0.04, 0.14, RED),
    block(0.5, 0.62, 0.5, 0.12, '#5A8F3C'), block(0.5, 0.735, 0.5, 0.11, '#F0B323'),
  ], { note: 'The shield is reduced to a block with its cross, sky, prairie and wheat bands, without the mountains.' })),
  regional('Canada', flag('ca-british-columbia', 'British Columbia', [3, 5],
    wavy(level([W, '#003DA5', W, '#003DA5', W, '#003DA5', W], [4.4, 0.8, 0.8, 0.8, 0.8, 0.8, 0.8]), 4, 0.035), [
      unionCanton(1, 0.4), charge('rising-sun', 0.5, 0.82, 0.62, '#FFB81C'),
    ], { note: 'The crown at the center of the Union Jack is left out, and the sun is simplified.' })),
  regional('Canada', redEnsign('ca-manitoba', 'Manitoba', [], 'The shield is reduced to a block with its cross and green ground, without the bison.')),
  regional('Canada', flag('ca-new-brunswick', 'New Brunswick', [5, 8], plain('#FFCD00'), [
    fess(1 / 6, 1 / 3, RED), fess(0.93, 0.14, '#003DA5'), { ...fess(0.9, 0.025, W), id: 'part-wave' }, { ...fess(0.95, 0.025, W), id: 'part-wave' },
    charge('ship', 0.5, 0.62, 0.52, '#6B4423'),
  ], { note: 'The golden lion on the red band is left out, and the galley and waves are simplified.' })),
  regional('Canada', flag('ca-northwest-territories', 'the Northwest Territories', [1, 2], upright(['#0047AB', W, '#0047AB'], [1, 2, 1]), [
    block(0.5, 0.56, 0.44, 0.44, '#00843D', 'shield'),
    charge('triangle', 0.5, 0.6, 0.4, '#C8102E', { id: 'part-shield' }),
    block(0.5, 0.29, 0.44, 0.12, '#5B9BD5'),
  ], { note: 'The shield is reduced to plain areas of blue, green and red, without the white polar ice, the gold bars and the fox.' })),
  regional('Canada', flag('ca-nova-scotia', 'Nova Scotia', [1, 2], plain(W), [
    saltire(0.2, '#003DA5'), block(0.5, 0.5, 0.36, 0.44, '#FFCD00', 'shield'),
    block(0.5, 0.5, 0.28, 0.36, '#C8102E'), block(0.5, 0.5, 0.24, 0.32, '#FFCD00'),
  ], { note: 'The red lion is left out of the golden shield, whose flowered double border is a plain line here.' })),
  regional('Canada', flag('ca-nunavut', 'Nunavut', [9, 16], upright(['#FFD100', W]), [
    block(0.5, 0.16, 0.16, 0.13, '#C8102E', 'inuksuk'), block(0.5, 0.31, 0.54, 0.13, '#C8102E'),
    block(0.5, 0.47, 0.17, 0.2, '#C8102E'), block(0.5, 0.62, 0.36, 0.11, '#C8102E'),
    block(0.43, 0.8, 0.11, 0.26, '#C8102E'), block(0.57, 0.8, 0.11, 0.26, '#C8102E'),
    star(0.86, 0.23, 0.24, '#003DA5'),
  ], { note: 'The stone inuksuk is built from plain blocks.' })),
  regional('Canada', redEnsign('ca-ontario', 'Ontario', [
    charge('maple-leaf', 0.75, 0.5, 0.17, '#FFCD00', { id: 'leaf', ...row(2, 0.19) }), charge('maple-leaf', 0.75, 0.65, 0.17, '#FFCD00', { id: 'leaf' }),
  ], 'The shield is drawn as a square block.')),
  regional('Canada', flag('ca-prince-edward-island', 'Prince Edward Island', [2, 3], level([RED, W, '#00843D'], [6, 9.5, 3]), [
    charge('tree', 0.67, 0.62, 0.4, '#00843D'), charge('tree', 0.31, 0.72, 0.2, '#00843D', { id: 'saplings', ...row(3, 0.15) }),
    block(0.5, 0.97, 1.5, 0.06, W, 'part-edge'), block(0.02, 0.68, 0.06, 0.64, W, 'part-edge'), block(0.98, 0.68, 0.06, 0.64, W, 'part-edge'),
    charge('square', 0.5, 0.97, 0.075, RED, { id: 'part-dash', ...row(13, 0.12) }),
    charge('square', 0.02, 0.63, 0.075, RED, { id: 'part-dash', ...row(5, 0.12, 90) }),
    charge('square', 0.98, 0.63, 0.075, RED, { id: 'part-dash', ...row(5, 0.12, 90) }),
  ], { note: 'The golden lion on the red band is left out, and the red and white edging has shorter dashes here.' })),
  regional('Canada', flag('ca-quebec', 'Quebec', [2, 3], plain('#003DA5'), [
    cross(0.2, W),
    ...[[0.215, 0.2], [0.785, 0.2], [0.215, 0.8], [0.785, 0.8]].map(([x, y]) => charge('fleur-de-lis', x!, y!, 0.32, W)),
  ])),
  regional('Canada', flag('ca-saskatchewan', 'Saskatchewan', [1, 2], level(['#046A38', '#FFCD00']), [
    block(0.17, 0.25, 0.3, 0.34, '#00843D', 'shield'), block(0.17, 0.12, 0.3, 0.1, '#FFCD00'),
    charge('wheat-ear', 0.17, 0.3, 0.2, '#FFCD00', { id: 'part-wheat', ...row(3, 0.09) }),
    block(0.74, 0.68, 0.03, 0.5, '#00843D', 'stem'),
    charge('diamond', 0.74, 0.34, 0.34, '#E4002B', { id: 'petals', ...arc(5, 0.15, -100, 100, 'outward') }),
  ], { note: 'The lily is built from plain petals, and the shield is a block without its red lion.' })),
  regional('Canada', flag('ca-yukon', 'Yukon', [1, 2], upright(['#00843D', W, '#003DA5'], [1, 1.5, 1]), [
    block(0.5, 0.42, 0.28, 0.34, '#003DA5', 'shield'), charge('triangle', 0.465, 0.51, 0.2, '#C8102E', { id: 'part-shield' }),
    charge('triangle', 0.535, 0.51, 0.2, '#C8102E', { id: 'part-shield' }), block(0.5, 0.27, 0.28, 0.1, W), block(0.5, 0.27, 0.28, 0.035, RED), block(0.5, 0.27, 0.035, 0.1, RED),
    charge('crescent', 0.5, 0.68, 0.56, '#C2185B', { rotation: -90, id: 'fireweed' }),
  ], { note: 'The coat of arms is reduced to a block, its husky is left out, and a crescent stands in for the wreath of fireweed.' })),
  regional('Canada', flag('ca-labrador', 'Labrador', [1, 2], level([W, '#00843D', '#6CACE4'], [2, 1, 2]), [
    charge('conifer', 0.14, 0.2, 0.32, '#00843D', { id: 'twig' }),
  ], { note: 'A small fir tree stands in for the spruce twig.' })),
  regional('Canada', flag('ca-saguenay-lac-saint-jean', 'Saguenay–Lac-Saint-Jean', [2, 3], level(['#00843D', '#FFCD00']), [
    nordicCross(0.38, 0.13, '#B8BCC0', [RED, 0.04]),
  ])),
  regional('Canada', flag('ca-vancouver-island', 'Vancouver Island', [1, 2], plain(NAVY), [unionCanton(), disc(0.75, 0.5, 0.5, W, { id: 'badge' })], {
    note: 'The colonial badge, with its trident, staff and pine cone, is reduced to a plain white disc.',
  })),
  city('Canada', flag('ca-city-edmonton', 'Edmonton', [1, 2], upright(['#5BA4D9', W, '#5BA4D9'], [1, 2, 1]), [
    block(0.5, 0.52, 0.32, 0.36, '#00843D', 'shield'), block(0.5, 0.52, 0.32, 0.1, '#FFCD00'),
  ], { note: ARMS_BLOCK })),
  city('Canada', flag('ca-city-hamilton', 'Hamilton', [1, 2], upright(['#003DA5', '#FFCD00', '#003DA5'], [1, 2, 1]), [
    charge('ring', 0.5, 0.5, 0.76, '#003DA5', { id: 'chain' }),
    disc(0.5, 0.5, 0.15, '#003DA5', { id: 'cinquefoil', ...ring(5, 0.11) }), disc(0.5, 0.5, 0.06, '#FFCD00', { id: 'part-center' }),
  ], { note: 'A plain ring stands in for the chain of six links.' })),
  city('Canada', flag('ca-city-montreal', 'Montreal', [1, 2], plain(W), [
    cross(0.2, '#E4002B'),
    charge('fleur-de-lis', 0.225, 0.2, 0.32, '#003DA5'),
    disc(0.775, 0.2, 0.14, '#E4002B', { id: 'rose', ...ring(5, 0.085) }), disc(0.775, 0.2, 0.08, '#FFCD00', { id: 'part-rose' }),
    charge('triangle', 0.225, 0.74, 0.17, '#7B2D8E', { id: 'thistle', rotation: 180 }), disc(0.225, 0.8, 0.13, '#00843D', { id: 'part-thistle' }),
    block(0.225, 0.89, 0.025, 0.14, '#00843D', 'part-stem'),
    charge('trefoil', 0.775, 0.8, 0.3, '#00843D', { id: 'shamrock' }),
    disc(0.5, 0.5, 0.36, '#E4002B', { id: 'part-roundel' }), charge('conifer', 0.5, 0.5, 0.28, W),
  ], { note: 'The rose, thistle, shamrock and white pine are drawn as simple shapes.', versionNote: 'The flag in use since 2017, with the white pine at the center.' })),
  city('Canada', flag('ca-city-ottawa', 'Ottawa', [1, 2], upright(['#0072CE', '#00843D']), [
    charge('ring', 0.5, 0.5, 0.7, W, { id: 'emblem' }), charge('maple-leaf', 0.5, 0.5, 0.36, W, { id: 'part-emblem' }),
  ], { note: 'A plain ring and leaf stand in for the flowing white emblem.' })),
  city('Canada', flag('ca-city-quebec-city', 'Quebec City', [2, 3], plain('#003DA5'), [
    border(0.1, W),
    charge('square', 0.5, 0.135, 0.09, W, { id: 'part-battlement', ...row(9, 0.144) }), charge('square', 0.5, 0.865, 0.09, W, { id: 'part-battlement', ...row(9, 0.144) }),
    charge('square', 0.09, 0.5, 0.09, W, { id: 'part-battlement', ...row(5, 0.144, 90) }), charge('square', 0.91, 0.5, 0.09, W, { id: 'part-battlement', ...row(5, 0.144, 90) }),
    charge('ship', 0.5, 0.5, 0.5, '#FFCD00'),
  ], { note: 'The ship is drawn in one color, without its white sails.' })),
  city('Canada', flag('ca-city-toronto', 'Toronto', [1, 2], plain('#00407A'), [
    block(0.41, 0.48, 0.08, 0.74, W, 'towers'), block(0.59, 0.48, 0.08, 0.74, W, 'part-tower'),
    block(0.5, 0.86, 0.56, 0.06, W, 'part-base'), charge('maple-leaf', 0.5, 0.68, 0.25, '#E4002B'),
  ], { note: 'Plain white bars stand in for the outline of the two curved City Hall towers.' })),
  city('Canada', flag('ca-city-vancouver', 'Vancouver', [3, 5], wavy(repeating(10, [W, '#0057A8']), 5, 0.035), [
    { ...hoistBand(0.18, '#FFCD00'), id: 'part-edging' },
    { ...hoistBand(0.15, '#00843D'), id: 'pentagon' },
    charge('square', 0.18, 0.5, 0.884, '#FFCD00', { id: 'part-edging', rotation: 45 }),
    charge('square', 0.15, 0.5, 0.884, '#00843D', { id: 'part-pentagon', rotation: 45 }),
    disc(0.18, 0.5, 0.34, '#FFCD00', { id: 'badge' }),
  ], { note: 'The city badge is reduced to a plain golden disc.' })),
];

const BRAZIL_GREEN = '#009739';
const BRAZIL_YELLOW = '#FEDD00';

const BRAZIL: readonly SubnationalFlag[] = [
  regional('Brazil', flag('br-acre', 'Acre', [7, 10], diagonal('bend-sinister', BRAZIL_YELLOW, BRAZIL_GREEN), [star(0.14, 0.2, 0.26, '#E4002B')])),
  regional('Brazil', flag('br-alagoas', 'Alagoas', [2, 3], upright(['#D21034', W, '#0F5FBA']), [block(0.5, 0.48, 0.24, 0.32, '#0F5FBA', 'shield'), block(0.44, 0.48, 0.06, 0.32, '#D21034')], { note: ARMS_BLOCK })),
  regional('Brazil', flag('br-amazonas', 'Amazonas State', [7, 10], level([W, '#E4002B', W]), [
    canton(0.43, 2 / 3, '#002F6C'), star(0.215, 1 / 3, 0.15, W, { id: 'large-star' }),
    star(0.215, 0.09, 0.05, W, { id: 'stars', ...row(6, 0.09) }), star(0.215, 0.2, 0.05, W, { id: 'stars', ...row(6, 0.09) }),
    star(0.215, 0.46, 0.05, W, { id: 'stars', ...row(6, 0.09) }), star(0.215, 0.57, 0.05, W, { id: 'stars', ...row(6, 0.09) }),
  ], { note: 'The 25 stars are only roughly placed.' })),
  regional('Brazil', flag('br-bahia', 'Bahia', [2, 3], repeating(4, [W, '#E4002B']), [canton(1 / 3, 0.5, '#0047AB'), charge('triangle', 1 / 6, 0.27, 0.36, W)])),
  regional('Brazil', flag('br-ceara', 'Ceará', [7, 10], plain('#00A03B'), [lozenge(0.86, 0.84, '#FFDF00'), disc(0.5, 0.5, 0.46, W), block(0.5, 0.5, 0.18, 0.24, '#5AB1E6', 'shield')], { note: ARMS_BLOCK })),
  regional('Brazil', flag('br-federal-district', 'the Federal District of Brazil', [13, 18], plain(W), [
    charge('square', 0.5, 0.5, 0.65, '#00843D'), charge('cross', 0.5, 0.5, 0.46, '#FFD100', { id: 'arrows' }),
  ], { note: 'A plain cross stands in for the four yellow arrows that point outward.' })),
  regional('Brazil', flag('br-espirito-santo', 'Espírito Santo', [7, 10], level(['#0088CE', W, '#F7A1C4']), [], { note: 'The blue motto on the white stripe is left out.' })),
  regional('Brazil', flag('br-goias', 'Goiás', [7, 10], repeating(8, ['#00923F', '#FFDF00']), [canton(0.36, 0.5, '#0066B3'), crux(10 / 7, 0.18, 0.25, 0.36, 0.09, W)])),
  regional('Brazil', flag('br-maranhao', 'Maranhão', [2, 3], repeating(9, ['#E4002B', W, K, W]), [canton(1 / 3, 5 / 9, '#003DA5'), star(1 / 6, 5 / 18, 0.4, W)])),
  regional('Brazil', flag('br-mato-grosso', 'Mato Grosso', [7, 10], plain('#0047AB'), [lozenge(0.84, 0.82, W), disc(0.5, 0.5, 0.5, '#00963F'), star(0.5, 0.5, 0.48, '#FFDF00')])),
  regional('Brazil', flag('br-mato-grosso-do-sul', 'Mato Grosso do Sul', [7, 10], diagonal('bend-sinister', '#008C45', '#0066B3'), [
    bend('bend-sinister', 0.24, W), star(0.8, 0.74, 0.34, '#FFD100'),
  ])),
  regional('Brazil', flag('br-minas-gerais', 'Minas Gerais', [7, 10], plain(W), [charge('triangle', 0.5, 0.52, 0.6, '#E4002B')], { note: 'The Latin motto around the triangle is left out.' })),
  regional('Brazil', flag('br-para', 'Pará', [2, 3], plain('#E4002B'), [bend('bend', 0.34, W), star(0.5, 0.5, 0.24, '#0057B8')])),
  regional('Brazil', flag('br-paraiba', 'Paraíba', [7, 10], upright([K, '#E4002B'], [1, 2]), [], { note: 'The white word "NEGO" on the red part is left out.' })),
  regional('Brazil', flag('br-parana', 'Paraná', [7, 10], plain('#00753B'), [
    bend('bend', 0.46, W), disc(0.5, 0.5, 0.46, '#1D4F9E'), crux(10 / 7, 0.5, 0.52, 0.24, 0.06, W),
  ], { note: 'The band with the name of the state and the two green branches are left out.' })),
  regional('Brazil', flag('br-pernambuco', 'Pernambuco', [2, 3], level(['#0047AB', W], [2, 1]), [
    disc(0.5, 2 / 3, 0.88, '#E4002B', { id: 'rainbow' }), disc(0.5, 2 / 3, 0.8, '#FFD100', { id: 'rainbow' }), disc(0.5, 2 / 3, 0.72, '#00963F', { id: 'rainbow' }),
    disc(0.5, 2 / 3, 0.64, '#0047AB', { id: 'part-sky' }), block(0.5, 5 / 6, 1.5, 1 / 3, W, 'part-ground'),
    charge('sun', 0.5, 0.52, 0.24, '#FFD100'), star(0.5, 0.12, 0.11, '#FFD100'), charge('cross', 0.5, 0.835, 0.22, '#E4002B'),
  ])),
  regional('Brazil', flag('br-piaui', 'Piauí', [7, 10], repeating(13, ['#00843D', '#FFD100']), [canton(0.36, 7 / 13, '#003DA5'), star(0.18, 0.25, 0.3, W)], { note: 'The date in the canton is left out.' })),
  regional('Brazil', flag('br-rio-de-janeiro', 'Rio de Janeiro State', [7, 10], quartered(W, '#4A9FD8', '#4A9FD8', W), [
    disc(0.5, 0.5, 0.42, '#0B6B3A', { id: 'arms' }), disc(0.5, 0.5, 0.32, '#0072BC', { id: 'part-arms' }),
  ], { note: 'The coat of arms is reduced to a plain disc.' })),
  regional('Brazil', flag('br-rio-grande-do-norte', 'Rio Grande do Norte', [2, 3], level(['#00843D', W]), [block(0.5, 0.5, 0.36, 0.44, '#FFD100', 'shield')], { note: 'The coat of arms is reduced to its yellow shield.' })),
  regional('Brazil', flag('br-rio-grande-do-sul', 'Rio Grande do Sul', [7, 10], diagonal('bend-sinister', '#00963F', '#FFD700'), [bend('bend-sinister', 0.42, '#E4002B'), disc(0.5, 0.5, 0.34, W, { id: 'arms' })], {
    note: 'The coat of arms is reduced to a plain white disc.',
  })),
  regional('Brazil', flag('br-roraima', 'Roraima', [7, 10], diagonal('bend-sinister', '#3FA9DC', '#00963F'), [
    bend('bend-sinister', 0.36, W), fess(0.96, 0.05, '#E4002B'), star(0.5, 0.5, 0.5, '#FFD700'),
  ])),
  regional('Brazil', flag('br-santa-catarina', 'Santa Catarina', [8, 11], level(['#E4002B', W, '#E4002B']), [lozenge(0.62, 0.84, '#8CC63F')], { note: ARMS })),
  regional('Brazil', flag('br-sao-paulo', 'São Paulo State', [2, 3], repeating(13, [K, W]), [
    canton(0.4, 5 / 13, '#E4002B'), disc(0.2, 5 / 26, 0.32, W), charge('diamond', 0.2, 5 / 26, 0.24, '#0057B8', { id: 'map' }),
    ...stars([[0.05, 0.06, 0.09], [0.35, 0.06, 0.09], [0.05, 0.325, 0.09], [0.35, 0.325, 0.09]], '#FFD700'),
  ], { note: 'A plain diamond stands in for the blue map of Brazil.' })),
  regional('Brazil', flag('br-sergipe', 'Sergipe', [7, 10], repeating(4, ['#00843D', '#FFD100']), [
    canton(0.4, 0.5, '#003DA5'), star(0.2, 0.25, 0.18, W, { id: 'large-star' }),
    ...stars([[0.075, 0.1, 0.1], [0.325, 0.1, 0.1], [0.075, 0.4, 0.1], [0.325, 0.4, 0.1]], W),
  ])),
  regional('Brazil', flag('br-tocantins', 'Tocantins', [7, 10], diagonal('bend-sinister', '#00338D', '#FFC72C'), [
    bend('bend-sinister', 0.52, W), charge('sun', 0.5, 0.5, 0.46, '#FFC72C'),
  ])),
  city('Brazil', flag('br-city-rio-de-janeiro', 'Rio de Janeiro', [7, 10], plain(W), [saltire(0.14, '#0072BC'), block(0.5, 0.5, 0.26, 0.34, '#D21034', 'shield')], {
    note: 'The red coat of arms is reduced to a plain block.',
  })),
  city('Brazil', flag('br-city-sao-paulo', 'São Paulo', [7, 10], plain(W), [
    { ...nordicCross(0.36, 0.2, '#E4002B'), id: 'cross' }, { ...nordicCross(0.36, 0.07, W), id: 'part-inner-cross' },
    disc(0.36, 0.5, 0.56, '#E4002B', { id: 'part-ring' }), disc(0.36, 0.5, 0.48, W, { id: 'disc' }), block(0.36, 0.5, 0.2, 0.26, '#E4002B', 'shield'),
  ], { note: 'The arms in the disc are reduced to a block, and the cross has straight ends here instead of flared ones.' })),
];

const CELESTE = '#75AADB';

const SOUTHERN_CONE: readonly SubnationalFlag[] = [
  regional('Argentina', flag('ar-buenos-aires', 'Buenos Aires Province', [9, 14], level(['#0072CE', '#00843D']), [
    charge('sun', 0.5, 0.5, 0.56, '#FFC72C'), halfDisc(0.5, 0.5, 0.2, '#C8102E', 180),
    charge('wheat-ear', 0.3, 0.5, 0.6, '#FFC72C', { id: 'wheat' }), charge('wheat-ear', 0.7, 0.5, 0.6, '#00843D', { id: 'laurel' }),
  ], { note: 'The half sun, half cogwheel, laurel and wheat are drawn as simple shapes.' })),
  regional('Argentina', flag('ar-cordoba', 'Córdoba Province', [5, 8], upright(['#D50032', W, '#6CACE4']), [charge('sun', 0.5, 0.5, 0.4, '#FFB81C')], {
    note: 'The sun is drawn plain, without the emblem at its center.',
  })),
  regional('Argentina', flag('ar-entre-rios', 'Entre Ríos', [2, 3], level([CELESTE, W, CELESTE]), [bend('bend', 0.2, '#D52B1E')])),
  regional('Argentina', flag('ar-mendoza', 'Mendoza Province', [2, 3], level([W, '#8DC8E8']), [disc(0.5, 0.5, 0.42, '#C49A3A', { id: 'arms' }), disc(0.5, 0.5, 0.32, W, { id: 'part-arms' })], {
    note: 'The arms of the Army of the Andes are reduced to a plain ring.',
  })),
  regional('Argentina', flag('ar-misiones', 'Misiones', [2, 3], level(['#D52B1E', '#0039A6', W]))),
  regional('Argentina', flag('ar-rio-negro', 'Río Negro', [2, 3], level(['#418FDE', W, '#00843D']), [canton(1 / 3, 1 / 3, K), star(1 / 6, 1 / 6, 0.055, W, ring(13, 0.11))])),
  regional('Argentina', flag('ar-salta', 'Salta', [2, 3], upright([K, '#A6192E', K], [1, 8, 1]), [charge('star-6', 0.5, 0.5, 0.42, W, { id: 'star' })], {
    note: 'The silver star with the provincial arms is drawn as a plain white star.',
  })),
  regional('Argentina', flag('ar-tierra-del-fuego', 'Tierra del Fuego Province', [2, 3], diagonal('bend', '#4BA3DC', '#F2701D'), [
    charge('bird', 0.48, 0.5, 0.85, W, { rotation: 20 }), crux(1.5, 0.79, 0.28, 0.36, 0.09, W),
  ], { note: 'A plain bird stands in for the white albatross between the two halves.' })),
  regional('Argentina', flag('ar-tucuman', 'Tucumán', [2, 3], level([W, CELESTE, W]))),
  city('Argentina', flag('ar-city-buenos-aires', 'Buenos Aires', [9, 14], plain(W), [charge('eagle', 0.5, 0.48, 0.66, K), charge('crown', 0.5, 0.1, 0.12, '#FFC72C')], {
    note: 'The eagle is drawn plain, without its four eaglets, its red cross and the rest of the arms.',
  })),
  regional('Chile', flag('cl-easter-island', 'Easter Island', [2, 3], plain(W), [crescent(0.5, 0.42, 0.62, '#CE1126', { rotation: -90 })], {
    note: 'A plain crescent stands in for the red reimiro, a wooden breast ornament with a carved head at each end.',
  })),
  regional('Chile', flag('cl-magallanes', 'the Magallanes Region', [2, 3], level(['#0F4DA8', '#FFC72C'], [3, 2]), [
    charge('triangle', 0.5, 0.56, 0.34, W, { id: 'snow', ...row(7, 0.25) }), charge('triangle', 0.5, 0.67, 0.34, '#FFC72C', { id: 'part-hills', ...row(7, 0.25) }),
    crux(1.5, 0.27, 0.22, 0.3, 0.1, W),
  ], { note: 'The mountain ridge and its snow have an even zigzag here instead of an uneven outline.' })),
];

const ANDES: readonly SubnationalFlag[] = [
  regional('Bolivia', flag('bo-beni', 'Beni', [2, 3], plain('#007934'))),
  regional('Bolivia', flag('bo-chuquisaca', 'Chuquisaca', [2, 3], plain(W), [saltire(0.12, '#D52B1E')], { note: 'The knots along the arms of the ragged cross and the crown are left out.' })),
  regional('Bolivia', flag('bo-cochabamba', 'Cochabamba', [2, 3], plain('#6CB4E4'))),
  regional('Bolivia', flag('bo-la-paz', 'La Paz Department', [2, 3], level(['#D52B1E', '#007934']))),
  regional('Bolivia', flag('bo-oruro', 'Oruro', [2, 3], plain('#D52B1E'))),
  regional('Bolivia', flag('bo-santa-cruz', 'Santa Cruz Department', [2, 3], level(['#00843D', W, '#00843D']))),
  regional('Colombia', flag('co-antioquia', 'Antioquia', [2, 3], level([W, '#009A44']))),
  regional('Colombia', flag('co-choco', 'Chocó', [2, 3], level(['#009A44', '#FFD100', '#0047AB']))),
  regional('Colombia', flag('co-cundinamarca', 'Cundinamarca', [2, 3], level(['#6CB4E4', '#FFD100', '#CE1126']))),
  regional('Colombia', flag('co-narino', 'Nariño', [2, 3], level(['#FFD100', '#009A44']))),
  regional('Colombia', flag('co-san-andres-and-providencia', 'San Andrés and Providencia', [2, 3], plain('#5BB3E4'), [saltire(0.2, W)])),
  city('Colombia', flag('co-city-bogota', 'Bogotá', [2, 3], level(['#FFD100', '#CE1126']), [charge('eagle', 0.5, 0.48, 0.44, K, { id: 'arms' })], {
    note: 'The coat of arms is reduced to its black eagle.',
  })),
  city('Colombia', flag('co-city-cartagena', 'Cartagena', [2, 3], plain('#009A44'), [
    { ...border(0.32, '#FFD100'), id: 'yellow-frame' }, { ...border(0.16, '#CE1126'), id: 'red-frame' }, charge('star-8', 0.5, 0.5, 0.26, W),
  ])),
  city('Colombia', flag('co-city-medellin', 'Medellín', [2, 3], level([W, '#009A44']), [block(0.5, 0.5, 0.32, 0.4, '#5BB3E4', 'shield'), charge('tower', 0.5, 0.52, 0.3, '#FFD100')], {
    note: 'The coat of arms is reduced to a block with its tower.',
  })),
  city('Colombia', flag('co-city-santa-marta', 'Santa Marta', [2, 3], level([W, '#0072CE']))),
  regional('Ecuador', flag('ec-galapagos', 'the Galápagos Islands', [2, 3], level(['#00843D', W, '#0072CE']))),
  city('Ecuador', flag('ec-city-cuenca', 'Cuenca', [2, 3], level(['#DA291C', '#FFD100']))),
  city('Ecuador', flag('ec-city-guayaquil', 'Guayaquil', [2, 3], repeating(5, ['#6CB4E4', W]), [star(0.5, 0.5, 0.16, W, row(3, 0.36))])),
  city('Peru', flag('pe-city-arequipa', 'Arequipa', [2, 3], plain('#9B1B34'), [block(0.5, 0.5, 0.32, 0.42, W, 'shield')], { note: 'The coat of arms is reduced to a plain white block.' })),
  city('Peru', flag('pe-city-cusco', 'Cusco', [2, 3], level(['#E4002B', '#FF8200', '#FFE600', '#00A651', '#5BC2E7', '#0047BB', '#7B2D8E']), [charge('sun', 0.5, 0.5, 0.52, '#D4A017')], {
    note: 'A plain sun stands in for the golden Sun of Echenique.', versionNote: 'The version in use since 2021, with the golden sun.',
  })),
  city('Peru', flag('pe-city-lima', 'Lima', [2, 3], plain('#F2B700'), [block(0.5, 0.5, 0.34, 0.42, '#0057B8', 'shield'), charge('star-6', 0.5, 0.4, 0.13, '#FFE066', { id: 'part-star' })], {
    note: 'The coat of arms is reduced to a blue block with its star.',
  })),
  regional('Venezuela', flag('ve-zulia', 'Zulia', [2, 3], level(['#0047AB', K]), [charge('sun', 0.5, 0.5, 0.6, '#FFD100')], { note: 'The white lightning bolt across the sun is left out.' })),
];

const NORTH_AND_CARIBBEAN: readonly SubnationalFlag[] = [
  regional('Mexico', flag('mx-jalisco', 'Jalisco', [4, 7], upright(['#0047AB', '#FFC72C']), [block(0.5, 0.5, 0.34, 0.44, W, 'shield'), charge('tree', 0.5, 0.5, 0.32, '#00843D', { id: 'part-arms' })], {
    note: 'The coat of arms is reduced to a white block with a tree.',
  })),
  regional('Mexico', flag('mx-yucatan', 'Yucatán', [2, 3], level(['#CE1126', W, '#CE1126']), [
    hoistBand(1 / 3, '#006847'), star(1 / 6, 0.3, 0.15, W, { id: 'star', ...row(2, 0.24) }), star(1 / 6, 0.5, 0.15, W), star(1 / 6, 0.7, 0.15, W, row(2, 0.24)),
  ], { versionNote: 'The flag of the former Republic of Yucatán, still widely flown there.' })),
  regional('Saint Kitts and Nevis', flag('kn-nevis', 'Nevis', [2, 3], plain('#FFD100'), [
    { ...canton(0.42, 0.42, '#009E49'), id: 'canton' },
    { ...bend('bend-sinister', 0.33, K, ['#FFD100', 0.06]), region: 'canton' } as OverlayInput,
    star(0.21, 0.21, 0.09, W, { id: 'star', rotation: -20, ...row(2, 0.26, -33.69) }),
    charge('triangle', 0.65, 0.62, 0.62, '#0047AB', { id: 'mountain' }), charge('triangle', 0.65, 0.67, 0.44, '#00843D', { id: 'part-mountain' }),
    charge('triangle', 0.65, 0.525, 0.2, W, { id: 'part-cloud' }),
  ], { note: 'The mountain is only roughly drawn, and the flag of Saint Kitts and Nevis in the canton is simplified.' })),
  regional('France', flag('fr-french-guiana', 'French Guiana', [2, 3], diagonal('bend', '#009A44', '#FFD100'), [star(0.5, 0.5, 0.36, '#E4002B')], {
    versionNote: 'The flag adopted by the departmental council in 2010. The French flag is the official one.',
  })),
  regional('France', flag('fr-guadeloupe', 'Guadeloupe', [2, 3], level(['#0055A4', K], [3, 7]), [
    charge('sun', 0.5, 0.65, 0.58, '#FFD100'), charge('fleur-de-lis', 0.5, 0.15, 0.22, '#FFD100', row(3, 0.42)),
    charge('wheat-ear', 0.5, 0.65, 0.46, '#00843D', { id: 'cane', rotation: 20 }),
  ], { note: 'A plain green ear stands in for the sugar cane on the sun.', versionNote: 'An unofficial flag based on the arms of Pointe-à-Pitre; it also exists with a red field.' })),
  regional('France', flag('fr-saint-pierre-and-miquelon', 'Saint Pierre and Miquelon', [2, 3], plain('#0090D0'), [
    hoistBand(0.22, W),
    block(0.11, 1 / 6, 0.33, 1 / 3, '#D52B1E', 'part-basque'), charge('cross', 0.11, 1 / 6, 0.34, '#009B48', { id: 'part-basque-saltire', rotation: 45 }), charge('cross', 0.11, 1 / 6, 0.32, W, { id: 'part-basque-cross' }),
    charge('trefoil', 0.11, 0.5, 0.07, K, { id: 'part-ermine', ...row(3, 0.1) }), charge('trefoil', 0.11, 0.42, 0.07, K, { id: 'part-ermine', ...row(2, 0.1) }), charge('trefoil', 0.11, 0.58, 0.07, K, { id: 'part-ermine', ...row(2, 0.1) }),
    block(0.11, 5 / 6, 0.33, 1 / 3, '#D52B1E', 'part-normandy'),
    charge('ship', 0.61, 0.47, 0.66, '#FFD100'), charge('waves', 0.61, 0.88, 0.3, W, row(4, 0.3)),
  ], { note: 'The two lions of Normandy are left out, and the Basque flag, the ermine and the ship are simplified.', versionNote: 'An unofficial flag. The French flag is the official one.' })),
];

const PACIFIC: readonly SubnationalFlag[] = [
  regional('Australia', flag('au-australian-capital-territory', 'the Australian Capital Territory', [1, 2], upright(['#003DA5', '#FFCD00'], [1, 2]), [
    crux(2, 1 / 6, 0.5, 0.64, 0.12, W, 'star-7'), block(2 / 3, 0.5, 0.26, 0.34, '#003DA5', 'shield'), charge('tower', 2 / 3, 0.51, 0.24, W, { id: 'part-arms' }),
  ], { note: 'The arms of Canberra are reduced to a blue block with a tower, without the two swans.' })),
  australian('au-new-south-wales', 'New South Wales', [
    disc(0.75, 0.5, 0.44, W), charge('cross', 0.75, 0.5, 0.42, RED), star(0.75, 0.5, 0.075, '#FFCD00', { id: 'stars', ...ring(4, 0.155) }),
  ], 'The golden lion at the center of the cross is left out.'),
  regional('Australia', flag('au-northern-territory', 'the Northern Territory', [1, 2], upright([K, '#C25E03'], [1, 2]), [
    crux(2, 1 / 6, 0.5, 0.64, 0.12, W, 'star-7'),
    disc(2 / 3, 0.5, 0.24, W, { id: 'petals', ...ring(7, 0.17) }), disc(2 / 3, 0.5, 0.3, W, { id: 'part-petals' }), charge('star-7', 2 / 3, 0.5, 0.18, K, { id: 'center' }),
  ], { note: "Plain round petals stand in for those of the stylized Sturt's desert rose." })),
  australian('au-queensland', 'Queensland', [
    disc(0.75, 0.5, 0.44, W), charge('triangle', 0.75, 0.5, 0.2, '#0072CE', { id: 'maltese-cross', ...ring(4, 0.1, 180, 'outward'), rotation: 180 }), charge('crown', 0.75, 0.5, 0.11, '#C8102E', { id: 'crown' }),
  ], 'The Maltese cross has straight outer edges here, and the crown is simplified.'),
  australian('au-south-australia', 'South Australia', [disc(0.75, 0.5, 0.44, '#FFCD00'), charge('eagle', 0.75, 0.5, 0.34, K, { id: 'piping-shrike' })], 'A plain spread bird stands in for the piping shrike.'),
  australian('au-tasmania', 'Tasmania', [disc(0.75, 0.5, 0.44, W), block(0.75, 0.5, 0.24, 0.12, '#C8102E', 'lion')], 'A plain block stands in for the red lion on the white disc.'),
  regional('Australia', flag('au-torres-strait-islands', 'the Torres Strait Islands', [2, 3], level(['#00994D', K, '#0039A6', K, '#00994D'], [9, 1.5, 24, 1.5, 9]), [
    crescent(0.5, 0.5, 0.46, W, { rotation: 90, id: 'headdress' }), star(0.5, 0.57, 0.17, W),
  ], { note: 'A plain crescent stands in for the dhari, a feathered headdress.' })),
  australian('au-victoria', 'the state of Victoria', [
    ...[[0.75, 0.83, 'star-7', 0.13], [0.65, 0.5, 'star-7', 0.13], [0.75, 0.3, 'star-7', 0.13], [0.85, 0.44, 'star-6', 0.11], [0.79, 0.58, 'star-5', 0.08]].map(([x, y, kind, s]) =>
      charge(kind as string, x as number, y as number, s as number, W, { id: 'star' })),
    charge('crown', 0.75, 0.12, 0.16, '#FFCD00'),
  ], "The crown is drawn plainer than it is, and the stars all have five to seven points instead of five to eight."),
  australian('au-western-australia', 'Western Australia', [disc(0.75, 0.5, 0.44, '#FFCD00'), charge('bird', 0.75, 0.5, 0.32, K, { id: 'swan' })], 'A plain bird stands in for the black swan.'),
  city('Australia', flag('au-city-melbourne', 'Melbourne', [1, 2], plain(W), [
    cross(0.2, '#E4002B'), charge('crown', 0.5, 0.5, 0.16, '#FFCD00'), charge('fish', 0.225, 0.8, 0.26, '#3A6EA5', { id: 'whale' }), charge('ship', 0.775, 0.8, 0.32, '#6B4423'),
  ], { note: 'The fleece and the bull in the upper quarters are left out, and a plain fish stands in for the whale.' })),
  regional('Papua New Guinea', flag('pg-bougainville', 'Bougainville', [3, 4], plain('#0072CE'), [
    disc(0.5, 0.5, 0.66, '#00843D', { id: 'part-ring' }), charge('triangle', 0.5, 0.5, 0.08, W, { id: 'part-teeth', ...ring(24, 0.29, 0, 'outward') }),
    disc(0.5, 0.5, 0.52, K, { id: 'disc' }), block(0.5, 0.5, 0.2, 0.36, '#E4002B', 'headdress'), block(0.5, 0.5, 0.025, 0.36, W, 'part-headdress'),
  ], { note: 'The upe, a tall woven headdress, is reduced to a red block with a white line.' })),
  regional('the Federated States of Micronesia', flag('fm-chuuk', 'Chuuk', [10, 19], plain('#4B92DB'), [
    charge('tree', 0.5, 0.5, 0.44, W, { id: 'palm' }), star(0.5, 0.5, 0.055, W, { id: 'stars', ...ring(38, 0.37) }),
  ], { note: 'A plain tree stands in for the coconut palm.' })),
  regional('the Federated States of Micronesia', flag('fm-pohnpei', 'Pohnpei', [10, 19], plain('#4B92DB'), [
    charge('crescent', 0.5, 0.5, 0.86, '#00843D', { id: 'wreath', rotation: -90 }), star(0.5, 0.52, 0.085, W, { id: 'stars', ...arc(6, 0.24, -65, 65) }), halfDisc(0.5, 0.5, 0.13, '#7B4A1E', 180),
  ], { note: 'A plain crescent stands in for the wreath of palm leaves, and a half disc for the coconut cup.' })),
  regional('the Federated States of Micronesia', flag('fm-yap', 'Yap', [10, 19], plain('#4B92DB'), [
    charge('ring', 0.5, 0.5, 0.8, W, { id: 'ring' }), charge('ship', 0.5, 0.56, 0.38, W, { id: 'canoe' }), star(0.5, 0.26, 0.11, W),
  ], { note: 'A plain ship stands in for the outrigger canoe, and the ring is simplified.' })),
  regional('French Polynesia', flag('pf-marquesas-islands', 'the Marquesas Islands', [2, 3], level(['#FFD100', '#D52B1E']), [triangle(0.5, W), disc(0.16, 0.5, 0.26, K, { id: 'tiki' })], {
    note: 'A plain black disc stands in for the head of the tiki.',
  })),
  regional('the Marshall Islands', flag('mh-bikini-atoll', 'Bikini Atoll', [10, 19], repeating(13, ['#B22234', W]), [
    canton(0.4, 7 / 13, '#3C3B6E'),
    star(0.2, 0.07, 0.07, W, { id: 'stars', ...row(5, 0.14) }), star(0.2, 0.17, 0.07, W, { id: 'stars', ...row(4, 0.14) }), star(0.2, 0.27, 0.07, W, { id: 'stars', ...row(5, 0.14) }),
    star(0.2, 0.37, 0.07, W, { id: 'stars', ...row(4, 0.14) }), star(0.2, 0.47, 0.07, W, { id: 'stars', ...row(5, 0.14) }),
    star(0.88, 0.115, 0.09, K, { id: 'black-stars', ...row(3, 0.12) }), star(0.88, 0.81, 0.09, K, { id: 'black-stars', ...row(2, 0.12) }),
  ], { note: 'The words along the lower stripes are left out, and the stars are only roughly placed.' })),
  regional('France', flag('fr-wallis-and-futuna', 'Wallis and Futuna', [2, 3], plain('#ED2939'), [
    { ...canton(0.4, 0.4, W), id: 'part-canton-edging' }, { ...canton(0.38, 0.38, '#ED2939'), id: 'canton' },
    upperTricolor(0.253, W), upperTricolor(0.127, '#002395'),
    charge('square', 0.68, 0.62, 0.62, W, { id: 'emblem' }),
    ...[45, -45].map((angle) => charge('square', 0.68, 0.62, 0.1, '#ED2939', { id: 'part-gap', rotation: 45, ...row(11, 0.07, angle) })),
  ], { note: 'The four white triangles are drawn as one square cut by a red saltire.', versionNote: 'An unofficial flag. The French flag is the official one.' })),
];

function upperTricolor(edge: number, color: string): OverlayInput {
  return { ...canton(edge, 0.38, color), id: 'part-tricolor' };
}

/** Regional and city flags of the Americas outside the United States, and of Oceania. All from memory. */
export const REGIONAL_AMERICAS_OCEANIA: readonly SubnationalFlag[] = [
  ...CANADA, ...BRAZIL, ...SOUTHERN_CONE, ...ANDES, ...NORTH_AND_CARIBBEAN, ...PACIFIC,
];

/** Flags looked at and left out, with the reason. */
export const SKIPPED_AMERICAS_OCEANIA: ReadonlyArray<{ name: string; reason: string }> = [
  { name: 'Newfoundland and Labrador', reason: 'Its triangles drawn in red outline and its golden arrow cannot be built from the available parts.' },
  { name: 'Calgary', reason: 'The white letter C with a hat inside is the main device, and letters cannot be drawn.' },
  { name: 'Winnipeg, Halifax, Victoria, Regina, Saskatoon, London (Ontario) and St. John\'s', reason: 'The arrangement of the fields could not be recalled with certainty.' },
  { name: 'Mississauga, Laval, Gatineau and other large Canadian cities', reason: 'The flags are a logo or wordmark on a plain field, or could not be recalled with certainty.' },
  { name: 'Cape Breton Island', reason: 'Several designs are in use and none could be recalled well enough.' },
  { name: 'Amapá', reason: 'The order and widths of its stripes could not be recalled with certainty.' },
  { name: 'Rondônia', reason: 'The shape of its green and yellow lower half could not be recalled with certainty.' },
  { name: 'Belo Horizonte, Porto Alegre, Santos and Jujuy Province', reason: 'Without its coat of arms each is a plain white field.' },
  { name: 'Salvador, Curitiba, Recife, Fortaleza and Manaus', reason: 'The layouts could not be recalled with certainty.' },
  { name: 'Santa Fe, Corrientes, San Juan, Chaco, Chubut, Formosa, Neuquén, La Pampa and the remaining Argentine provinces', reason: 'The layouts or emblems could not be recalled with certainty.' },
  { name: 'Barranquilla', reason: 'It uses the same design as Cartagena, which is included.' },
  { name: 'Bolívar, Boyacá, Caldas, Santander, Tolima, Valle del Cauca, Cali and other Colombian departments and cities', reason: 'The order or widths of the stripes could not be recalled with certainty.' },
  { name: 'Miranda, Táchira, Mérida, Lara, Nueva Esparta and other Venezuelan states', reason: 'The order of the stripes or the emblems could not be recalled with certainty.' },
  { name: 'Caracas', reason: 'Its flag was replaced in 2022, and the new design is mostly a detailed emblem.' },
  { name: 'Most Mexican states and cities', reason: 'Their flags are the coat of arms on a plain white field, or have no official standing.' },
  { name: 'Pando, Potosí and Tarija', reason: 'The order of the colors could not be recalled with certainty.' },
  { name: 'Quito, Guayas, Azuay and other parts of Ecuador', reason: 'The layout could not be recalled with certainty, or it repeats a city flag that is included.' },
  { name: 'Guna Yala', reason: 'Its main device is a swastika, an old local symbol, which this tool does not draw.' },
  { name: 'Tobago, Barbuda and Carriacou', reason: 'No design could be recalled with certainty.' },
  { name: 'Sydney, Brisbane, Perth, Adelaide, Hobart and Darwin', reason: 'The arrangement of the panels or emblems could not be recalled with certainty.' },
  { name: 'New Zealand\'s regions and cities', reason: 'The designs of Otago, Canterbury, Auckland, Wellington and others could not be recalled with certainty.' },
  { name: 'Kosrae', reason: 'The placing of its stars, olive branches and stone bowl could not be recalled with certainty.' },
  { name: 'Rotuma', reason: 'The design could not be recalled with certainty.' },
  { name: 'Other provinces of Papua New Guinea, the Solomon Islands and Vanuatu, and the states of Palau', reason: 'The designs could not be recalled with certainty.' },
];
