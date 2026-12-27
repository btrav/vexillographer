import {
  arc, bend, border, canton, charge, crescent, cross, disc, flag, ground, halfDisc, hoistBand, level, lozenge, nordicCross, pale, pall, pile,
  plain, fess, repeating, ring, row, saltire, star, triangle, unionCanton, upright, wavy, type ChargeInput, type OverlayInput,
} from './encode';
import { city, regional, type SubnationalFlag } from './subnational';
import type { EncodedFlag } from './types';

const W = '#FFFFFF';
const K = '#000000';
/** The red and blue of the national flag, which many states took over. */
const RED = '#BF0A30';
const BLUE = '#002868';

const ARMS = 'The state coat of arms is left out.';
const CITY_SEAL = 'The city seal is left out.';

const state = (flag_: EncodedFlag): SubnationalFlag => regional('the United States', flag_);
const town = (flag_: EncodedFlag): SubnationalFlag => city('the United States', flag_);

/**
 * Thirteen rays over the upper half. Each is one edge of a wide triangle whose point is at the center;
 * the next ray covers the rest, and the blue half covers what falls below the middle.
 */
const arizonaRays = (): ChargeInput[] =>
  Array.from({ length: 13 }, (_, k) => {
    const middle = -90 + (180 / 13) * k + 30;
    return charge('triangle', 0.5, 0.5, 1.5, k % 2 ? '#FED700' : '#CE1126', { id: 'part-ray', rotation: 180, ...arc(2, 0.75, middle, middle + 1, 'outward') });
  });

/** A line of evenly spaced copies from `a` to `b`, both in flag heights, on a flag `aspect` heights wide. */
const line = (kind: string, aspect: number, a: readonly [number, number], b: readonly [number, number], count: number, size: number, color: string, id?: string): ChargeInput => {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  return charge(kind, (a[0] + b[0]) / 2 / aspect, (a[1] + b[1]) / 2, size, color, {
    ...row(count, Math.hypot(dx, dy) / (count - 1), (Math.atan2(dy, dx) * 180) / Math.PI), ...(id ? { id } : {}),
  });
};

/** A counterchanged cross, centered at x, y (in flag heights): white on the red corners and red on the white ones. */
const crosslandCross = (x: number, y: number): ChargeInput[] => {
  const [reach, half, size] = [0.19, 0.045, 0.8];
  const corners = (side: number, away: number, falling: boolean, color: string) => {
    const d = falling ? 1 : -1;
    return line('square', 1.5, [x - away, y - away * d], [x + away, y + away * d], 2, side / size, color, 'part-cross');
  };
  const cover = 0.15;
  return [
    corners(reach, reach / 2, true, '#CE1126'), corners(reach, reach / 2, false, W),
    corners(cover, half + cover / 2, true, W), corners(cover, half + cover / 2, false, '#CE1126'),
  ];
};

/** The counterchanged bend of the Calvert arms, one square step to each of the six upright stripes. */
const calvertBend = (x: number, y: number, stripe: number, color: { gold: string; black: string }): ChargeInput[] => {
  // Six steps that just reach the top and the bottom of the arms.
  const drop = stripe * 0.6;
  const step = (k: number) => [x + (k + 0.5) * stripe, y + stripe / 2 + k * drop] as const;
  return [
    line('square', 1.5, step(0), step(4), 3, stripe / 0.8, color.black, 'part-bend'),
    line('square', 1.5, step(1), step(5), 3, stripe / 0.8, color.gold, 'part-bend'),
  ];
};
const CALVERT = { gold: '#FFC72C', black: K };

/** Bars of the Zia sun: whole lines across the flag, whose ends are covered afterwards. */
const ziaBars = (): OverlayInput[] =>
  [-0.075, -0.025, 0.025, 0.075].flatMap((d) => [
    { ...fess(0.5 + d, 0.03, RED), id: 'ray' },
    { ...pale(0.5 + d / 1.5, 0.02, RED), id: 'ray' },
  ]);

/** A regular hexagon with a corner at the top; `radius` in flag heights. */
const hexagon = (x: number, y: number, radius: number, color: string): ChargeInput => {
  const size = radius / Math.cos(Math.PI / 6);
  return charge('triangle', x, y, size, color, { id: 'part-hexagon', rotation: 180, ...ring(6, size / 2, 30, 'outward') });
};

const STATES: readonly EncodedFlag[] = [
  flag('us-alabama', 'Alabama', [2, 3], plain(W), [saltire(0.17, '#B10021')]),
  flag('us-alaska', 'Alaska', [125, 177], plain('#0F204B'), [
    star(0.85, 0.16, 0.16, '#FFB612'),
    ...[[0.13, 0.27], [0.25, 0.35], [0.34, 0.45], [0.42, 0.57], [0.41, 0.74], [0.6, 0.83], [0.66, 0.64]].map(([x, y]) => star(x!, y!, 0.095, '#FFB612')),
  ]),
  flag('us-arizona', 'Arizona', [2, 3], level(['#FED700', '#002868']), [
    arizonaRays(), ground(1.5, [0, 0.5], [1.5, 0.5], 0.5, '#002868'), star(0.5, 0.5, 0.5, '#CE5C17'),
  ]),
  flag('us-arkansas', 'Arkansas', [2, 3], plain(RED), [
    { ...lozenge(0.9, 0.9, BLUE), id: 'blue-lozenge' }, { ...lozenge(0.66, 0.66, W), id: 'white-lozenge' },
    line('star-5', 1.5, [0.165, 0.5], [0.652, 0.175], 6, 0.055, W), line('star-5', 1.5, [0.75, 0.11], [1.237, 0.435], 6, 0.055, W),
    line('star-5', 1.5, [1.335, 0.5], [0.848, 0.825], 6, 0.055, W), line('star-5', 1.5, [0.75, 0.89], [0.263, 0.565], 6, 0.055, W),
    star(0.5, 0.36, 0.11, BLUE), star(0.5, 0.63, 0.11, BLUE, row(2, 0.2)), star(0.5, 0.71, 0.11, BLUE),
  ], { note: 'The name of the state is left out, and 24 evenly spaced stars stand in for the 25 on the blue band.' }),
  flag('us-california', 'California', [2, 3], level([W, '#B71234'], [5, 1]), [star(0.12, 0.18, 0.2, '#B71234')], {
    note: 'The grizzly bear on its patch of grass and the words "California Republic" are left out.',
  }),
  flag('us-colorado', 'Colorado', [2, 3], level([BLUE, W, BLUE]), [
    disc(0.42, 0.5, 2 / 3, RED, { id: 'letter-c' }), charge('triangle', 0.42 + 0.1283, 0.5, 0.385, W, { rotation: -90, id: 'part-opening' }),
    charge('square', 0.42 + 0.3, 0.5, 5 / 12, W, { id: 'part-opening' }), disc(0.42, 0.5, 1 / 3, '#FFD700'),
  ]),
  flag('us-connecticut', 'Connecticut', [26, 33], plain('#003DA5'), [charge('square', 0.5, 0.45, 0.65, W, { id: 'shield' })], {
    note: 'A plain white block stands in for the shield with three grapevines, and the ribbon with the motto is left out.',
  }),
  flag('us-delaware', 'Delaware', [2, 3], plain('#6EA9C2'), [lozenge(0.8, 0.85, '#DFBE82')], {
    note: 'The coat of arms on the buff diamond and the date below it are left out.',
  }),
  flag('us-florida', 'Florida', [2, 3], plain(W), [saltire(0.18, '#C8102E'), disc(0.5, 0.5, 0.48, '#E8C872', { id: 'seal' })], {
    note: 'A plain golden disc stands in for the state seal.',
  }),
  flag('us-georgia', 'Georgia (U.S. state)', [5, 8], level([RED, W, RED]), [canton(5 / 12, 2 / 3, BLUE), star(5 / 24, 1 / 3, 0.085, W, ring(13, 0.25))], {
    note: 'The golden coat of arms and the motto inside the ring of stars are left out.',
  }),
  flag('us-hawaii', 'Hawaii', [1, 2], repeating(8, [W, '#C8102E', '#012169']), [unionCanton()]),
  flag('us-idaho', 'Idaho', [26, 33], plain('#002D72'), [], { note: 'The state seal and the red band with the name of the state are left out.' }),
  flag('us-illinois', 'Illinois', [3, 5], plain(W), [charge('eagle', 0.5, 0.43, 0.6, '#8A5A2B')], {
    note: 'A plain spread eagle stands in for the eagle of the state seal, and the name of the state is left out.',
  }),
  flag('us-indiana', 'Indiana', [2, 3], plain('#002D62'), [
    star(0.5, 0.5, 0.08, '#FFD100', ring(13, 0.36)), star(0.5, 0.5, 0.07, '#FFD100', arc(5, 0.23, 105, 255)), star(0.5, 0.26, 0.12, '#FFD100'),
  ], { note: 'The golden torch with its rays and the name of the state are left out.' }),
  flag('us-iowa', 'Iowa', [2, 3], upright(['#003DA5', W, '#C8102E'], [1, 2, 1]), [charge('eagle', 0.5, 0.38, 0.42, '#7B4A1E')], {
    note: 'A plain spread eagle stands in for the flying one, and its blue ribbon and the name of the state are left out.',
  }),
  flag('us-kansas', 'Kansas', [3, 5], plain('#002569'), [
    charge('sun', 0.5, 0.15, 0.2, ['#FFC72C', '#7B4A1E'], { id: 'sunflower' }), disc(0.5, 0.5, 0.45, '#D9C48A', { id: 'seal' }),
  ], { note: 'A plain disc stands in for the state seal and a plain sun for the sunflower, and the name of the state is left out.' }),
  flag('us-kentucky', 'Kentucky', [10, 19], plain('#000F64'), [], { note: 'The state seal, with the name of the state above and goldenrod below, is left out.' }),
  flag('us-louisiana', 'Louisiana', [7, 11], plain('#003087'), [charge('eagle', 0.5, 0.43, 0.65, W, { id: 'pelican' })], {
    note: 'A plain white bird stands in for the pelican feeding her young, and the ribbon with the motto is left out.',
  }),
  flag('us-maine', 'Maine', [26, 33], plain(BLUE), [], { note: ARMS }),
  flag('us-maryland', 'Maryland', [2, 3], { type: 'checky', columns: 4, rows: 4, colors: [W, '#CE1126'] }, [
    canton(0.5, 0.5, CALVERT.gold), ...[1, 3, 5].map((k): OverlayInput => ({ ...pale((k + 0.5) / 6, 1 / 6, K), region: 'canton' } as OverlayInput)),
    line('square', 1.5, [1, 0.75], [1.25, 0.75], 2, 0.625, CALVERT.gold, 'part-quarter'),
    ...[1, 3, 5].map((k) => line('square', 1.5, [0.75 + (k + 0.5) / 8, 0.5625], [0.75 + (k + 0.5) / 8, 0.9375], 4, 0.125 / 0.8, K, 'part-stripe')),
    calvertBend(0, 0, 0.125, CALVERT), calvertBend(0.75, 0.5, 0.125, CALVERT),
    crosslandCross(1.125, 0.25), crosslandCross(0.375, 0.75),
  ], { note: 'The diagonal bands are drawn in steps, and the crosses lack the three buds at the end of each arm.' }),
  flag('us-massachusetts', 'Massachusetts', [3, 5], plain(W), [charge('square', 0.5, 0.5, 0.55, '#003DA5', { id: 'shield' })], {
    note: 'A plain blue block stands in for the shield, and the crest and the ribbon with the motto are left out.',
  }),
  flag('us-michigan', 'Michigan', [2, 3], plain('#00205B'), [], { note: ARMS }),
  flag('us-minnesota', 'Minnesota', [3, 5], upright(['#002D5D', '#52C9E8'], [54, 46]), [
    charge('diamond', 0.54, 0.5, 1, '#52C9E8', { id: 'part-notch' }), charge('star-8', 0.19, 0.5, 0.42, W),
  ], { versionNote: 'The flag in use since May 2024. The one before it showed the state seal on blue.' }),
  flag('us-mississippi', 'Mississippi', [3, 5], upright(['#C8102E', '#FFB81C', '#012169', '#FFB81C', '#C8102E'], [11, 2, 26, 2, 11]), [
    star(0.5, 0.45, 0.06, W, arc(20, 0.31, 20, 340)), star(0.5, 0.14, 0.1, '#FFB81C', { id: 'gold-star' }),
    charge('diamond', 0.5, 0.45, 0.22, W, { id: 'petals', ...ring(6, 0.1, 0, 'outward') }), disc(0.5, 0.45, 0.07, '#FFB81C'),
  ], {
    note: 'Six plain petals stand in for the magnolia blossom, and the motto is left out.',
    versionNote: 'The flag in use since January 2021. The one before it, with the Confederate battle flag in its canton, was retired in 2020.',
  }),
  flag('us-missouri', 'Missouri', [7, 12], level(['#C8102E', W, '#00205B']), [
    disc(0.5, 0.5, 0.44, '#00205B', { id: 'band' }), star(0.5, 0.5, 0.042, W, ring(24, 0.19)), disc(0.5, 0.5, 0.32, W, { id: 'seal' }),
  ], { note: 'A plain white disc stands in for the state coat of arms inside the ring of stars.' }),
  flag('us-montana', 'Montana', [2, 3], plain('#003087'), [], { note: 'The state seal and the name of the state above it are left out.' }),
  flag('us-nebraska', 'Nebraska', [3, 5], plain('#00297B'), [], { note: 'The state seal in gold and silver is left out.' }),
  flag('us-nevada', 'Nevada', [2, 3], plain('#0032A0'), [star(0.18, 0.25, 0.2, '#D9D9D6')], {
    note: 'The sagebrush, the scroll and the lettering around the silver star are left out.',
  }),
  flag('us-new-hampshire', 'New Hampshire', [2, 3], plain('#003087'), [], { note: 'The state seal and its wreath of laurel and stars are left out.' }),
  flag('us-new-jersey', 'New Jersey', [2, 3], plain('#E1C584'), [], { note: ARMS }),
  flag('us-new-mexico', 'New Mexico', [2, 3], plain('#FFD700'), [
    ziaBars(),
    charge('square', 0.5, 0.5, 0.5, '#FFD700', { id: 'part-end', ...row(2, 1.1) }), charge('square', 0.5, 0.5, 0.375, '#FFD700', { id: 'part-end', ...row(2, 1, 90) }),
    ...[0.425, 0.575].map((y) => charge('square', 0.5, y, 0.0625, '#FFD700', { id: 'part-end', ...row(2, 0.65) })),
    ...[0.45, 0.55].map((x) => charge('square', x, 0.5, 0.0625, '#FFD700', { id: 'part-end', ...row(2, 0.65, 90) })),
    disc(0.5, 0.5, 0.27, RED, { id: 'sun' }), disc(0.5, 0.5, 0.21, '#FFD700', { id: 'part-sun-center' }),
  ]),
  flag('us-new-york', 'New York State', [1, 2], plain('#002D72'), [], { note: ARMS }),
  flag('us-north-carolina', 'North Carolina', [2, 3], level([RED, W]), [hoistBand(1 / 3, BLUE), star(1 / 6, 0.5, 0.28, W)], {
    note: 'The golden letters N and C and the two dated scrolls on the blue band are left out.',
  }),
  flag('us-north-dakota', 'North Dakota', [26, 33], plain('#003087'), [charge('eagle', 0.5, 0.45, 0.62, '#A9743B')], {
    note: 'A plain spread eagle stands in for the bald eagle, and its shield, its fan of stars and the ribbon with the name are left out.',
  }),
  flag('us-ohio', 'Ohio', [8, 13], repeating(5, ['#C8102E', W]), [
    triangle(0.52, '#001C5A'), disc(0.18, 0.5, 0.3, W, { id: 'letter-o' }), disc(0.18, 0.5, 0.18, '#C8102E'),
    star(0.18, 0.5, 0.06, W, arc(13, 0.215, 180, 360)), star(0.35, 0.5, 0.06, W, row(2, 0.1, 90)), star(0.415, 0.5, 0.06, W, row(2, 0.08)),
  ], { note: 'The real flag tapers toward the fly and ends in two points. Here it is a plain rectangle, and the 17 stars are only roughly placed.' }),
  flag('us-oklahoma', 'Oklahoma', [2, 3], plain('#0085AD'), [disc(0.5, 0.45, 0.55, '#C9A57A', { id: 'shield' })], {
    note: 'A plain disc stands in for the buffalo-hide shield with its feathers, pipe and olive branch, and the name of the state is left out.',
  }),
  flag('us-oregon', 'Oregon', [3, 5], plain('#002A86'), [], {
    note: 'The golden emblem and lettering are left out, and so is the golden beaver on the back of the flag.',
  }),
  flag('us-pennsylvania', 'Pennsylvania', [27, 37], plain('#00205B'), [], { note: 'The state coat of arms with its two black horses is left out.' }),
  flag('us-rhode-island', 'Rhode Island', [29, 33], plain(W), [
    charge('anchor', 0.5, 0.46, 0.42, '#F2B632'), star(0.5, 0.5, 0.1, '#F2B632', ring(13, 0.38)),
  ], { note: 'The blue ribbon with the motto "Hope" is left out.' }),
  flag('us-south-carolina', 'South Carolina', [2, 3], plain('#003366'), [
    charge('tree', 0.5, 0.52, 0.6, W, { id: 'palmetto' }), crescent(0.15, 0.22, 0.22, W, { rotation: -135 }),
  ], { note: 'A plain tree stands in for the palmetto.' }),
  flag('us-south-dakota', 'South Dakota', [3, 5], plain('#4298CC'), [
    charge('sun', 0.5, 0.5, 0.66, '#FFC72C'), disc(0.5, 0.5, 0.42, '#D6E4EA', { id: 'seal' }),
  ], { note: 'A plain disc stands in for the state seal, and the lettering around it is left out.' }),
  flag('us-tennessee', 'Tennessee', [3, 5], upright(['#CC0000', W, '#002D65'], [92, 2, 6]), [
    disc(0.46, 0.5, 0.56, W, { id: 'part-disc-edging' }), disc(0.46, 0.5, 0.5, '#002D65'), star(0.46, 0.5, 0.2, W, ring(3, 0.13, 15, 'outward')),
  ]),
  flag('us-texas', 'Texas', [2, 3], level([W, RED]), [hoistBand(1 / 3, BLUE), star(1 / 6, 0.5, 0.375, W)]),
  flag('us-utah', 'Utah', [3, 5], level(['#071D49', W, '#AF272F'], [45, 20, 35]), [
    charge('triangle', 0.5, 0.45, 0.24, W, { id: 'part-peak', ...row(8, 0.208) }), charge('triangle', 0.5, 0.65, 0.16, '#AF272F', { id: 'part-canyon', ...row(12, 0.1387) }),
    hexagon(0.5, 0.48, 0.36, '#FFB81C'), hexagon(0.5, 0.48, 0.325, '#071D49'),
    disc(0.5, 0.43, 0.26, '#FFB81C', { id: 'beehive' }), star(0.5, 0.67, 0.12, W),
  ], {
    note: 'A plain golden disc stands in for the beehive, and the outline of the mountains is only roughly drawn.',
    versionNote: 'The flag in use since March 2024. The one before it, with the state seal on blue, remains in use as the historic state flag.',
  }),
  flag('us-vermont', 'Vermont', [3, 5], plain('#002F6C'), [], { note: ARMS }),
  flag('us-virginia', 'Virginia', [2, 3], plain('#00205B'), [disc(0.5, 0.5, 0.65, W, { id: 'seal' })], {
    note: 'A plain white disc stands in for the state seal.',
  }),
  flag('us-washington', 'Washington State', [3, 5], plain('#00784A'), [disc(0.5, 0.5, 0.6, '#FFD100', { id: 'seal' })], {
    note: 'A plain yellow disc stands in for the state seal with its portrait of George Washington.',
  }),
  flag('us-west-virginia', 'West Virginia', [10, 19], plain(W), [border(0.07, '#002855')], {
    note: 'The state coat of arms with its rhododendron wreath and red ribbon is left out.',
  }),
  flag('us-wisconsin', 'Wisconsin', [2, 3], plain('#0033A0'), [], { note: 'The state coat of arms, the name of the state and the date below are left out.' }),
  flag('us-wyoming', 'Wyoming', [7, 10], plain('#002D72'), [{ ...border(0.15, W), id: 'white-border' }, { ...border(0.1, '#C8102E'), id: 'red-border' }], {
    note: 'The white bison with the state seal on its side is left out.',
  }),
  flag('us-district-of-columbia', 'the District of Columbia', [10, 19], level([W, '#E4002B', W, '#E4002B', W], [3, 2, 1, 2, 2]), [
    star(0.5, 0.16, 0.21, '#E4002B', row(3, 0.475)),
  ], { versionNote: 'The flag of the whole federal district, which is also the city of Washington.' }),
];

/** Regions that are not states but have a well-known flag of their own. */
const REGIONS: readonly EncodedFlag[] = [
  flag('us-acadiana', 'Acadiana', [2, 3], level(['#0033A0', '#C8102E']), [
    triangle(0.5, W), star(0.165, 0.5, 0.26, '#FFC72C'),
    charge('fleur-de-lis', 0.56, 0.15, 0.2, W), charge('fleur-de-lis', 0.84, 0.15, 0.2, W), charge('fleur-de-lis', 0.7, 0.35, 0.2, W),
    charge('tower', 0.7, 0.75, 0.34, '#FFC72C'),
  ], { note: 'A plain tower stands in for the castle.', versionNote: 'The flag of the French Louisiana region, which is not a state.' }),
  flag('us-new-england', 'New England', [2, 3], plain('#C8102E'), [canton(0.4, 0.5, W), charge('conifer', 0.2, 0.25, 0.4, '#00573F')], {
    versionNote: 'The popular pine tree flag. It has no official standing, and some versions add a red cross to the white canton.',
  }),
];

const CITIES: readonly EncodedFlag[] = [
  flag('us-city-albany', 'Albany', [3, 5], level(['#FF671F', W, '#003DA5']), [], { note: 'The city coat of arms is left out.' }),
  flag('us-city-anchorage', 'Anchorage', [2, 3], plain('#FFC72C'), [disc(0.5, 0.5, 0.6, W, { id: 'seal' }), charge('anchor', 0.5, 0.5, 0.45, '#003087')], {
    note: 'The city seal is reduced to a blue anchor on a white disc, without its ship, airplane and lettering.',
  }),
  flag('us-city-atlanta', 'Atlanta', [3, 5], plain('#003087'), [], { note: 'The golden city seal with its phoenix is left out.' }),
  flag('us-city-baltimore', 'Baltimore', [2, 3], upright([CALVERT.gold, K, CALVERT.gold, K, CALVERT.gold, K]), [
    calvertBend(0, 0, 0.25, CALVERT), charge('square', 0.5, 0.5, 0.75, CALVERT.gold, { id: 'part-shield-edging' }), charge('square', 0.5, 0.5, 0.67, K, { id: 'shield' }),
  ], { note: 'The diagonal band is drawn in steps, and a plain block stands in for the black shield with the white Battle Monument.' }),
  flag('us-city-boston', 'Boston', [3, 5], plain('#0C2340'), [], { note: CITY_SEAL }),
  flag('us-city-buffalo', 'Buffalo', [3, 5], plain('#00205B'), [disc(0.5, 0.5, 0.36, W, { id: 'seal' }), star(0.5, 0.5, 0.07, W, ring(13, 0.25))], {
    note: 'A plain white disc stands in for the city seal, and the lightning flashes around it are left out.',
  }),
  flag('us-city-chicago', 'Chicago', [2, 3], level([W, '#41B6E6', W, '#41B6E6', W], [1, 1, 2, 1, 1]), [charge('star-6', 0.5, 0.5, 0.29, '#E4002B', row(4, 0.32))]),
  flag('us-city-cincinnati', 'Cincinnati', [2, 3], wavy(level([W, '#003DA5', W, '#003DA5', W, '#003DA5', W], [34, 6, 7, 6, 7, 6, 34]), 6, 0.04), [
    disc(0.5, 0.5, 0.6, '#C8102E', { id: 'letter-c' }), disc(0.5, 0.5, 0.44, W, { id: 'part-letter-c' }),
  ], { note: 'The red letter C is drawn as a closed ring, and the city seal inside it and the buckeye leaf at its top are left out.' }),
  flag('us-city-cleveland', 'Cleveland', [3, 5], upright(['#C8102E', W, '#003087']), [], { note: 'The city shield, its wreath and the lettering on the white stripe are left out.' }),
  flag('us-city-dallas', 'Dallas', [2, 3], level(['#C8102E', W, '#003087'], [15, 1, 15]), [star(0.5, 0.52, 0.8, W)], {
    note: 'The city seal inside the white star is left out.',
  }),
  flag('us-city-denver', 'Denver', [2, 3], level(['#0032A0', '#C8102E'], [3, 1]), [
    charge('square', 0.5, 1, 1.24, W, { rotation: 45, id: 'part-white-peaks', ...row(2, 0.75) }),
    charge('square', 0.5, 1, 0.85, '#C8102E', { rotation: 45, id: 'part-red-peaks', ...row(2, 0.75) }),
    disc(0.5, 0.33, 0.33, '#FFCD00'),
  ]),
  flag('us-city-detroit', 'Detroit', [3, 5], level(['#C8102E', ...Array.from({ length: 13 }, (_, k) => (k % 2 ? W : '#C8102E'))], [13, ...Array<number>(13).fill(1)]), [
    canton(0.5, 0.5, '#003087'), charge('square', 0.25, 0.75, 0.625, W, { id: 'part-quarter', ...row(2, 0.3333) }),
    star(0.25, 0.25, 0.08, W, ring(13, 0.18)),
    charge('fleur-de-lis', 0.18, 0.61, 0.14, '#FFC72C', row(2, 0.4)), charge('fleur-de-lis', 0.18, 0.75, 0.14, '#FFC72C'), charge('fleur-de-lis', 0.18, 0.89, 0.14, '#FFC72C', row(2, 0.4)),
    disc(0.5, 0.5, 0.4, W, { id: 'seal' }),
  ], {
    note: 'The golden lions in the red quarter are left out, a plain white disc stands in for the city seal, and the pattern of stars and lilies is approximate.',
  }),
  flag('us-city-fort-wayne', 'Fort Wayne', [3, 5], plain('#00205B'), [pall(0.5, 0.12, W)], {
    note: 'The red and white emblems between the arms of the white figure are left out.',
  }),
  flag('us-city-honolulu', 'Honolulu', [2, 3], plain('#FFC72C'), [], { note: CITY_SEAL }),
  flag('us-city-houston', 'Houston', [2, 3], plain('#00205B'), [star(0.5, 0.53, 0.85, W)], { note: 'The city seal inside the white star is left out.' }),
  flag('us-city-indianapolis', 'Indianapolis', [2, 3], plain('#003087'), [cross(1 / 7, W), disc(0.5, 0.5, 0.4, '#C8102E'), star(0.5, 0.5, 0.34, W)]),
  flag('us-city-los-angeles', 'Los Angeles', [2, 3], plain('#C8102E'), [
    { type: 'hoist-band', id: 'gold-band', width: 0.71, serration: { teeth: 4, depth: 0.09 }, color: '#FFC72C' },
    { type: 'hoist-band', id: 'green-band', width: 0.38, serration: { teeth: 4, depth: 0.09 }, color: '#00843D' },
  ], { note: 'The city seal is left out, and the number of notches is approximate.' }),
  flag('us-city-louisville', 'Louisville', [3, 5], plain('#002F6C'), [charge('fleur-de-lis', 0.5, 0.5, 0.5, '#FFC72C')], {
    note: 'The city seal is reduced to its golden fleur-de-lis, without its ring, stars and lettering.',
  }),
  flag('us-city-madison', 'Madison', [2, 3], plain('#6CACE4'), [bend('bend-sinister', 0.33, W), disc(0.5, 0.5, 0.3, '#FFC72C'), charge('cross', 0.5, 0.5, 0.24, K)], {
    note: 'The black cross has straight arms here instead of shaped ones.',
    versionNote: 'The version of 2018, without the sun symbol of the Zia people that the first design used.',
  }),
  flag('us-city-milwaukee', 'Milwaukee', [3, 5], level(['#FFC52F', '#12284B']), [
    disc(0.5, 0.5, 0.56, W, { id: 'sun' }), ground(5 / 3, [0.5, 0.5], [7 / 6, 0.5], 0.5, '#12284B', 2), halfDisc(0.5, 0.5, 0.28, '#6CACE4', 180),
    ...[0.56, 0.65, 0.74].map((y) => charge('square', 0.5, y, 0.05, '#12284B', { id: 'part-ripple', ...row(15, 0.039) })),
  ], {
    note: 'The bands of light on the water are only roughly drawn.',
    versionNote: 'The "People\'s Flag" chosen in a 2016 contest. It is widely flown, but the official flag is still an older design from the 1950s.',
  }),
  flag('us-city-minneapolis', 'Minneapolis', [3, 5], plain(W), [pile('hoist', 1, 1, '#003DA5'), disc(0.27, 0.5, 0.44, W, { id: 'emblem' })], {
    note: 'The four small symbols inside the white disc are left out.',
  }),
  flag('us-city-nashville', 'Nashville', [3, 5], upright(['#0033A0', '#FFC72C'], [9, 1]), [disc(0.45, 0.5, 0.55, '#FFC72C', { id: 'part-seal-edging' }), disc(0.45, 0.5, 0.5, W, { id: 'seal' })], {
    note: 'A plain white disc with a golden edge stands in for the city seal.',
  }),
  flag('us-city-new-orleans', 'New Orleans', [2, 3], level(['#C8102E', W, '#003087'], [1, 5, 1]), [
    charge('fleur-de-lis', 0.5, 0.38, 0.27, '#D4A017', row(2, 0.42)), charge('fleur-de-lis', 0.5, 0.65, 0.27, '#D4A017'),
  ]),
  flag('us-city-new-york', 'New York City', [3, 5], upright(['#003DA5', W, '#FF671F']), [], { note: 'The city seal in blue on the white stripe is left out.' }),
  flag('us-city-philadelphia', 'Philadelphia', [3, 5], upright(['#2C7DC3', '#FFC72C', '#2C7DC3']), [], { note: 'The city coat of arms on the yellow stripe is left out.' }),
  flag('us-city-phoenix', 'Phoenix', [2, 3], plain('#6F1D3B'), [charge('eagle', 0.5, 0.5, 0.72, W, { id: 'phoenix' })], {
    note: 'A plain white bird stands in for the stylized phoenix.',
  }),
  flag('us-city-pittsburgh', 'Pittsburgh', [2, 3], upright([K, '#FFB81C', K]), [], { note: 'The city coat of arms on the golden stripe is left out.' }),
  flag('us-city-portland', 'Portland, Oregon', [3, 5], plain('#00704A'), [
    { ...nordicCross(0.42, 0.28, W), id: 'white-lines' }, { ...nordicCross(0.42, 0.24, '#FFC72C'), id: 'yellow-lines' },
    { ...nordicCross(0.42, 0.16, W), id: 'inner-white-lines' }, { ...nordicCross(0.42, 0.12, '#5BA4D9'), id: 'blue-lines' },
    charge('diamond', 0.42, 0.5, 0.36, W, { id: 'star' }), charge('diamond', 0.42, 0.5, 0.36, W, { rotation: 90, id: 'part-star' }),
  ], { note: 'The star is drawn heavier than it is, and the yellow lines run on where the real ones break at the center.' }),
  flag('us-city-salt-lake-city', 'Salt Lake City', [3, 5], level(['#003DA5', W]), [
    charge('diamond', 0.2, 0.27, 0.24, W, { id: 'petals', ...ring(3, 0.11, 0, 'outward') }), disc(0.2, 0.27, 0.07, '#FFC72C'),
  ], { note: 'Three plain petals stand in for the sego lily.', versionNote: 'The flag adopted in 2020.' }),
  flag('us-city-san-diego', 'San Diego', [2, 3], upright(['#C8102E', W, '#FFC72C']), [], { note: 'The city seal and the date below it are left out.' }),
  flag('us-city-san-francisco', 'San Francisco', [3, 5], plain(W), [border(0.06, '#E0A526'), charge('eagle', 0.5, 0.42, 0.5, '#3B2A1A', { id: 'phoenix' })], {
    note: 'A plain spread bird stands in for the phoenix rising from flames, and the ribbon with the motto and the name of the city are left out.',
  }),
  flag('us-city-st-louis', 'St. Louis', [2, 3], plain('#E4002B'), [
    pall(0.44, 0.1, '#0057B8', [W, 0.045]), disc(0.44, 0.5, 0.46, '#FFC72C'), charge('fleur-de-lis', 0.44, 0.5, 0.36, '#0057B8'),
  ], { note: 'The rivers have straight edges here instead of wavy ones.' }),
  flag('us-city-tulsa', 'Tulsa', [2, 3], level(['#00263E', '#C69214', '#F1E6C8'], [9, 2, 9]), [disc(0.33, 0.5, 0.5, '#C8102E'), star(0.33, 0.5, 0.36, '#F1E6C8')], {
    note: 'A plain star stands in for the one on the red shield.', versionNote: 'The flag adopted in 2018.',
  }),
];

export const REGIONAL_US: readonly SubnationalFlag[] = [...STATES.map(state), ...REGIONS.map(state), ...CITIES.map(town)];

const DETAIL = 'The design rests on an emblem and lettering, and the layout behind them is not remembered well enough.';
const ORDER = 'The colors are remembered, but not their order or direction.';
const LAYOUT = 'The layout is not remembered well enough.';

/** Flags that were considered and left out, rather than guessed at. */
export const SKIPPED_US: ReadonlyArray<{ name: string; reason: string }> = [
  { name: 'Albuquerque', reason: LAYOUT },
  { name: 'Austin', reason: DETAIL },
  { name: 'Birmingham, Alabama', reason: ORDER },
  { name: 'Burlington, Vermont', reason: 'The order of its zigzag bands is not remembered.' },
  { name: 'Charlotte', reason: DETAIL },
  { name: 'Colorado Springs', reason: LAYOUT },
  { name: 'Columbus', reason: ORDER },
  { name: 'Des Moines', reason: 'The placing of the red and blue parts around the white bridges is not remembered.' },
  { name: 'Duluth', reason: 'The order of its wavy bands is not remembered.' },
  { name: 'Durham', reason: LAYOUT },
  { name: 'Fort Worth', reason: DETAIL },
  { name: 'Jacksonville', reason: DETAIL },
  { name: 'Kansas City', reason: ORDER },
  { name: 'Las Vegas', reason: 'The direction of the gray diagonal stripe and the place of the seal are not certain.' },
  { name: 'Memphis', reason: 'The shape of the white part beside the red and blue ones is not certain.' },
  { name: 'Miami', reason: ORDER },
  { name: 'Oakland', reason: DETAIL },
  { name: 'Oklahoma City', reason: DETAIL },
  { name: 'Pocatello', reason: 'The three mountains and the compass rose are remembered, but not all of the colors.' },
  { name: 'Richmond, Virginia', reason: LAYOUT },
  { name: 'Sacramento', reason: LAYOUT },
  { name: 'San Antonio', reason: 'The star with the Alamo is remembered, but not the colored fields behind it.' },
  { name: 'San Jose', reason: ORDER },
  { name: 'Seattle', reason: 'The course of the wavy lines around the portrait is not remembered.' },
  { name: 'Sioux Falls', reason: LAYOUT },
  { name: 'Spokane', reason: LAYOUT },
  { name: 'Tampa', reason: 'It has an unusual outline and many parts that are not remembered in detail.' },
  { name: 'Wichita', reason: 'The blue sun is remembered, but not the directions and order of the red and white rays.' },
];
