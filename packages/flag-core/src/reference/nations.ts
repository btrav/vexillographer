import {
  arc, bend, border, canton, charge, crescent, cross, diagonal, disc, doubleStar, fess, flag, ground, halfDisc, hoistBand,
  level, lozenge, pale, pall, perSaltire, pile, plain, quartered, repeating, ring, row, saltire, star, triangle, unionCanton,
  upright, type ChargeInput,
} from './encode';
import type { ReferenceFlag } from './types';

const W = '#FFFFFF';
const K = '#000000';

const ARMS = 'The coat of arms is left out.';
const SUN_OF_MAY = 'The Sun of May is drawn as a plain sun, without its face.';
const UNION = 'The red diagonals of the Union Jack are centered here; on the real flag they are offset.';

/** Four small stars that each point one corner at the large one. */
const chinaStars = (): ChargeInput[] =>
  ([[10, 2], [12, 4], [12, 7], [10, 9]] as const).map(([x, y]) =>
    star(x / 30, y / 20, 0.1, '#FFFF00', { rotation: (Math.atan2(y - 5, x - 5) * 180) / Math.PI - 90 }));

/** Three parallel bars, each one a row of small squares. `x` is in flag heights. */
const trigram = (x: number, y: number, tilt: number): ChargeInput[] =>
  [-1, 0, 1].map((k) => {
    const t = (tilt * Math.PI) / 180;
    return charge('square', (x - Math.sin(t) * k * 0.0625) / 1.5, y + Math.cos(t) * k * 0.0625, 0.0525, K, {
      id: 'part-bar', rotation: tilt, ...row(6, 0.041, tilt),
    });
  });

/** United Nations members and observers that are not already in the fixtures. */
export const NATIONS: readonly ReferenceFlag[] = [
  flag('afghanistan', 'Afghanistan', [2, 3], upright([K, '#D32011', '#007A36']), [], {
    note: 'The white emblem with its inscription is left out.',
    versionNote: 'The tricolor of 2013, still flown at the United Nations. The authorities in Kabul fly a white flag with script.',
    excludeFromMashup: true,
  }),
  flag('albania', 'Albania', [5, 7], plain('#E41E20'), [charge('eagle', 0.5, 0.5, 0.8, K)], {
    note: 'A one-headed eagle stands in for the double-headed one.',
  }),
  flag('algeria', 'Algeria', [2, 3], upright(['#006233', W]), [crescent(0.5, 0.5, 0.5, '#D21034'), star(0.55, 0.5, 0.25, '#D21034', { rotation: -90 })]),
  flag('andorra', 'Andorra', [7, 10], upright(['#10069F', '#FEDD00', '#D50032'], [8, 9, 8]), [], { note: ARMS }),
  flag('angola', 'Angola', [2, 3], level(['#CC092F', K]), [star(0.53, 0.43, 0.16, '#FFCB00'), crescent(0.52, 0.5, 0.42, '#FFCB00', { rotation: -160 })], {
    note: 'A crescent stands in for the half cogwheel, and the machete is left out.',
  }),
  flag('antigua-and-barbuda', 'Antigua and Barbuda', [2, 3], level([K, '#0072C6', W], [2, 1, 2]), [
    charge('sun', 0.5, 0.4, 0.39, '#FCD116'),
    charge('square', 0.5, 0.5, 0.25, '#0072C6', { id: 'part-sea', ...row(4, 0.195) }),
    ground(1.5, [0, 0], [0.75, 1], 0.61, '#CE1126'),
    ground(1.5, [0.75, 1], [1.5, 0], 0.61, '#CE1126'),
  ]),
  flag('argentina', 'Argentina', [5, 8], level(['#74ACDF', W, '#74ACDF']), [charge('sun', 0.5, 0.5, 0.28, '#F6B40E')], { note: SUN_OF_MAY }),
  flag('armenia', 'Armenia', [1, 2], level(['#D90012', '#0033A0', '#F2A800'])),
  flag('australia', 'Australia', [1, 2], plain('#012169'), [
    unionCanton(),
    charge('star-7', 0.25, 0.75, 0.3, W),
    charge('star-7', 0.75, 5 / 6, 1 / 7, W),
    charge('star-7', 0.625, 7 / 16, 1 / 7, W),
    charge('star-7', 0.75, 1 / 6, 1 / 7, W),
    charge('star-7', 0.861, 89 / 240, 1 / 7, W),
    star(0.8, 21 / 40, 1 / 12, W),
  ], { note: UNION }),
  flag('azerbaijan', 'Azerbaijan', [1, 2], level(['#00B5E2', '#EF3340', '#509E2F']), [
    crescent(0.485, 0.5, 0.3, W), charge('star-8', 0.54, 0.5, 1 / 6, W),
  ]),
  flag('bahamas', 'the Bahamas', [1, 2], level(['#00778B', '#FFC72C', '#00778B']), [triangle(0.433, K)]),
  flag('barbados', 'Barbados', [2, 3], upright(['#00267F', '#FFC726', '#00267F']), [], { note: 'The black trident head is left out.' }),
  flag('belarus', 'Belarus', [1, 2], level(['#CE1720', '#007C30'], [2, 1]), [hoistBand(1 / 9, W)], {
    note: 'The red woven pattern on the white hoist band is left out.',
  }),
  flag('belgium', 'Belgium', [13, 15], upright([K, '#FDDA24', '#EF3340'])),
  flag('belize', 'Belize', [2, 3], level(['#CE1126', '#003F87', '#CE1126'], [1, 8, 1]), [disc(0.5, 0.5, 0.66, W)], {
    note: 'The coat of arms and its wreath are left out of the white disc.',
  }),
  flag('benin', 'Benin', [2, 3], level(['#FCD116', '#E8112D']), [hoistBand(0.4, '#008751')]),
  flag('bhutan', 'Bhutan', [2, 3], diagonal('bend-sinister', '#FFCC33', '#FF4E12'), [], { note: 'The white dragon along the diagonal is left out.' }),
  flag('bolivia', 'Bolivia', [15, 22], level(['#D52B1E', '#F9E300', '#007934']), [], { versionNote: 'The civil flag. The state flag adds the coat of arms.' }),
  flag('bosnia-and-herzegovina', 'Bosnia and Herzegovina', [1, 2], plain('#002395'), [
    charge('square', 0.515, 0.5, 1.25, '#FECB00', { id: 'part-triangle' }),
    ground(2, [0.53, 0], [1.53, 1], 0.73, '#002395'),
    star(0.44, 0.5, 0.15, W, row(9, Math.SQRT2 / 8, 45)),
  ]),
  flag('botswana', 'Botswana', [2, 3], level(['#75AADB', W, K, W, '#75AADB'], [9, 1, 4, 1, 9])),
  flag('brazil', 'Brazil', [7, 10], plain('#009C3B'), [lozenge(0.83, 0.757, '#FFDF00'), disc(0.5, 0.5, 0.5, '#002776')], {
    note: 'The stars and the white band with the motto are left out.',
  }),
  flag('brunei', 'Brunei', [1, 2], plain('#F7E017'), [
    ground(2, [0, 0], [2, 0.46], 0.29, W), ground(2, [0, 0.29], [2, 0.75], 0.25, K),
  ], { note: 'The red crest is left out, and the bands are only roughly placed.' }),
  flag('bulgaria', 'Bulgaria', [3, 5], level([W, '#00966E', '#D62612'])),
  flag('burkina-faso', 'Burkina Faso', [2, 3], level(['#EF2B2D', '#009E49']), [star(0.5, 0.5, 0.38, '#FCD116')]),
  flag('burundi', 'Burundi', [3, 5], perSaltire('#CE1126', '#1EB53A', '#CE1126', '#1EB53A'), [
    saltire(0.17, W), disc(0.5, 0.5, 0.57, W),
    charge('star-6', 0.5, 0.52, 0.17, '#1EB53A', { ...ring(3, 0.14), id: 'part-star-edging' }),
    charge('star-6', 0.5, 0.52, 0.13, '#CE1126', ring(3, 0.14)),
  ]),
  flag('cabo-verde', 'Cabo Verde', [10, 17], level(['#003893', W, '#CF2027', W, '#003893'], [6, 1, 1, 1, 3]), [
    star(0.375, 0.625, 0.11, '#F7D116', ring(10, 0.25, 18)),
  ]),
  flag('cambodia', 'Cambodia', [2, 3], level(['#032EA1', '#E00025', '#032EA1'], [1, 2, 1]), [], { note: 'The white outline of Angkor Wat is left out.' }),
  flag('cameroon', 'Cameroon', [2, 3], upright(['#007A5E', '#CE1126', '#FCD116']), [star(0.5, 0.5, 0.29, '#FCD116')]),
  flag('canada', 'Canada', [1, 2], upright(['#D80621', W, '#D80621'], [1, 2, 1]), [charge('maple-leaf', 0.5, 0.5, 0.84, '#D80621')]),
  flag('central-african-republic', 'the Central African Republic', [2, 3], level(['#003082', W, '#289728', '#FFCE00']), [
    pale(0.5, 1 / 6, '#D21034'), star(0.14, 0.125, 0.2, '#FFCE00'),
  ]),
  flag('chile', 'Chile', [2, 3], level([W, '#D52B1E']), [canton(1 / 3, 0.5, '#0039A6'), star(1 / 6, 0.25, 0.25, W)]),
  flag('china', 'China', [2, 3], plain('#EE1C25'), [star(1 / 6, 0.25, 0.3, '#FFFF00'), chinaStars()]),
  flag('colombia', 'Colombia', [2, 3], level(['#FCD116', '#003893', '#CE1126'], [2, 1, 1])),
  flag('comoros', 'the Comoros', [3, 5], level(['#FFC61E', W, '#CE1126', '#3A75C4']), [
    triangle(0.5, '#3D8E33'), crescent(0.17, 0.5, 0.5, W), star(0.22, 0.5, 0.09, W, row(4, 0.115, 90)),
  ]),
  flag('republic-of-the-congo', 'the Republic of the Congo', [2, 3], diagonal('bend-sinister', '#009543', '#DC241F'), [
    bend('bend-sinister', 0.4, '#FBDE4A'),
  ]),
  flag('democratic-republic-of-the-congo', 'the Democratic Republic of the Congo', [3, 4], plain('#007FFF'), [
    bend('bend-sinister', 0.19, '#CE1021', ['#F7D618', 0.04]), star(0.17, 0.22, 0.33, '#F7D618'),
  ]),
  flag('costa-rica', 'Costa Rica', [3, 5], level(['#002B7F', W, '#CE1126', W, '#002B7F'], [1, 1, 2, 1, 1]), [], {
    versionNote: 'The civil flag. The state flag adds the coat of arms.',
  }),
  flag('croatia', 'Croatia', [1, 2], level(['#FF0000', W, '#171796']), [], { note: ARMS }),
  flag('cuba', 'Cuba', [1, 2], repeating(5, ['#002A8F', W]), [triangle(0.433, '#CB1515'), star(0.144, 0.5, 0.33, W)]),
  flag('cyprus', 'Cyprus', [2, 3], plain(W), [
    charge('diamond', 0.5, 0.42, 0.72, '#D57800', { rotation: 72, id: 'island' }), charge('crescent', 0.5, 0.66, 0.4, '#4E5B31', { rotation: -90, id: 'branches' }),
  ], { note: 'Plain shapes stand in for the copper map and the two olive branches.' }),
  flag('djibouti', 'Djibouti', [2, 3], level(['#6AB2E7', '#12AD2B']), [triangle(0.577, W), star(0.192, 0.5, 0.26, '#D7141A')]),
  flag('dominica', 'Dominica', [1, 2], plain('#006B3F'), [
    { ...fess(0.42, 0.08, '#FCD116'), id: 'yellow-bar' }, { ...fess(0.5, 0.08, K), id: 'black-bar' }, { ...fess(0.58, 0.08, W), id: 'white-bar' },
    { ...pale(0.46, 0.04, '#FCD116'), id: 'yellow-upright' }, { ...pale(0.5, 0.04, K), id: 'black-upright' }, { ...pale(0.54, 0.04, W), id: 'white-upright' },
    disc(0.5, 0.5, 0.6, '#D41C30'), star(0.5, 0.5, 0.09, '#5BBF21', ring(10, 0.235)),
  ], { note: 'The sisserou parrot is left out of the red disc.' }),
  flag('dominican-republic', 'the Dominican Republic', [2, 3], quartered('#002D62', '#CE1126', '#CE1126', '#002D62'), [cross(0.2, W)], { note: ARMS }),
  flag('ecuador', 'Ecuador', [2, 3], level(['#FFDD00', '#034EA2', '#ED1C24'], [2, 1, 1]), [], { note: ARMS }),
  flag('egypt', 'Egypt', [2, 3], level(['#CE1126', W, K]), [charge('eagle', 0.5, 0.5, 0.3, '#C09300')], { note: 'A plain spread eagle stands in for the Eagle of Saladin.' }),
  flag('el-salvador', 'El Salvador', [189, 335], level(['#0F47AF', W, '#0F47AF']), [], { note: ARMS }),
  flag('equatorial-guinea', 'Equatorial Guinea', [2, 3], level(['#3E9A00', W, '#E32118']), [triangle(0.25, '#0073CE')], { note: ARMS }),
  flag('eritrea', 'Eritrea', [1, 2], level(['#43B02A', '#418FDE']), [triangle(1, '#E4002B')], { note: 'The golden olive wreath is left out.' }),
  flag('estonia', 'Estonia', [7, 11], level(['#0072CE', K, W])),
  flag('eswatini', 'Eswatini', [2, 3], level(['#3E5EB9', '#FFD900', '#B10C0C', '#FFD900', '#3E5EB9'], [3, 1, 8, 1, 3]), [], {
    note: 'The shield and spears are left out.',
  }),
  flag('ethiopia', 'Ethiopia', [1, 2], level(['#078930', '#FCDD09', '#DA121A']), [disc(0.5, 0.5, 0.64, '#0F47AF'), star(0.5, 0.5, 0.48, '#FCDD09')], {
    note: 'The star is drawn solid, without its interlaced lines and rays.',
  }),
  flag('fiji', 'Fiji', [1, 2], plain('#62B5E5'), [unionCanton(), charge('square', 0.75, 0.5, 0.45, W, { id: 'shield' }), fijiCross()], {
    note: 'The shield is reduced to a plain block with a red cross.',
  }),
  flag('gabon', 'Gabon', [3, 4], level(['#009E60', '#FCD116', '#3A75C4'])),
  flag('gambia', 'the Gambia', [2, 3], level(['#CE1126', W, '#0C1C8C', W, '#3A7728'], [6, 1, 4, 1, 6])),
  flag('georgia', 'Georgia', [2, 3], plain(W), [
    cross(0.2, '#DA291C'),
    ...[[0.215, 0.2], [0.785, 0.2], [0.215, 0.8], [0.785, 0.8]].map(([x, y]) => charge('cross', x!, y!, 0.2, '#DA291C')),
  ], { note: 'The four small crosses have straight arms here instead of flared ones.' }),
  flag('ghana', 'Ghana', [2, 3], level(['#CE1126', '#FCD116', '#006B3F']), [star(0.5, 0.5, 1 / 3, K)]),
  flag('grenada', 'Grenada', [3, 5], perSaltire('#FCD116', '#007A5E', '#FCD116', '#007A5E'), [
    border(0.12, '#CE1126'), disc(0.5, 0.5, 0.24, '#CE1126'), star(0.5, 0.5, 0.2, '#FCD116'),
    star(0.5, 0.06, 0.1, '#FCD116', row(3, 0.62)), star(0.5, 0.94, 0.1, '#FCD116', row(3, 0.62)),
  ], { note: 'The nutmeg near the hoist is left out.' }),
  flag('guatemala', 'Guatemala', [5, 8], upright(['#4997D0', W, '#4997D0']), [], { note: ARMS }),
  flag('guinea', 'Guinea', [2, 3], upright(['#CE1126', '#FCD116', '#009460'])),
  flag('guinea-bissau', 'Guinea-Bissau', [1, 2], level(['#FCD116', '#009E49']), [hoistBand(1 / 3, '#CE1126'), star(1 / 6, 0.5, 0.34, K)]),
  flag('haiti', 'Haiti', [3, 5], level(['#00209F', '#D21034']), [], {
    versionNote: 'The civil flag. The state flag adds the coat of arms on a white panel.',
  }),
  flag('honduras', 'Honduras', [1, 2], level(['#00BCE4', W, '#00BCE4']), [
    star(0.5, 0.5, 0.11, '#00BCE4'), star(0.5, 0.42, 0.11, '#00BCE4', row(2, 0.52)), star(0.5, 0.58, 0.11, '#00BCE4', row(2, 0.52)),
  ]),
  flag('hungary', 'Hungary', [1, 2], level(['#CE2939', W, '#477050'])),
  flag('india', 'India', [2, 3], level(['#FF9933', W, '#138808']), [charge('wheel', 0.5, 0.5, 0.3, '#000080')], {
    note: 'The blue wheel has eight spokes here instead of 24.',
  }),
  flag('iran', 'Iran', [4, 7], level(['#239F40', W, '#DA0000']), [], {
    note: 'The red emblem and the script along the stripe edges are left out.', excludeFromMashup: true,
  }),
  flag('iraq', 'Iraq', [2, 3], level(['#CE1126', W, K]), [], { note: 'The green script on the white stripe is left out.', excludeFromMashup: true }),
  flag('israel', 'Israel', [8, 11], level([W, '#0038B8', W, '#0038B8', W], [15, 25, 80, 25, 15]), [
    charge('star-6', 0.5, 0.5, 0.42, '#0038B8'), charge('star-6', 0.5, 0.5, 0.3, W, { id: 'part-star-center' }),
  ], { note: 'The Star of David is drawn in outline only, without its interlaced lines.' }),
  flag('jordan', 'Jordan', [1, 2], level([K, W, '#007A3D']), [triangle(0.5, '#CE1126'), charge('star-7', 1 / 6, 0.5, 0.15, W)]),
  flag('kazakhstan', 'Kazakhstan', [1, 2], plain('#00AFCA'), [charge('sun', 0.5, 0.42, 0.5, '#FEC50C')], {
    note: 'The eagle and the ornament along the hoist are left out.',
  }),
  flag('kenya', 'Kenya', [2, 3], level([K, W, '#BB0000', W, '#006600'], [6, 1, 6, 1, 6]), [], { note: 'The shield and spears are left out.' }),
  flag('kiribati', 'Kiribati', [1, 2], level(['#CE1126', W, '#003F87', W, '#003F87', W, '#003F87'], [6, 1, 1, 1, 1, 1, 1]), [
    charge('rising-sun', 0.5, 0.39, 0.46, '#FCD116'), charge('bird', 0.5, 0.14, 0.2, '#FCD116'),
  ], { note: 'The waves are drawn as straight stripes, and the frigatebird and the sun are simplified.' }),
  flag('north-korea', 'North Korea', [1, 2], level(['#024FA2', W, '#ED1C27', W, '#024FA2'], [6, 1, 22, 1, 6]), [
    disc(1 / 3, 0.5, 0.44, W), star(1 / 3, 0.5, 0.42, '#ED1C27'),
  ]),
  flag('south-korea', 'South Korea', [2, 3], plain(W), [
    disc(0.5, 0.5, 0.5, '#CD2E3A'),
    halfDisc(0.5, 0.5, 0.25, '#0047A0', 180 + 33.69, 25),
    disc(0.5 - (0.125 * 0.832) / 1.5, 0.5 - 0.125 * 0.5547, 0.25, '#CD2E3A', { id: 'part-upper' }),
    disc(0.5 + (0.125 * 0.832) / 1.5, 0.5 + 0.125 * 0.5547, 0.25, '#0047A0', { id: 'part-lower' }),
    trigram(0.334, 0.223, -56.31), trigram(1.166, 0.223, 56.31), trigram(0.334, 0.777, 56.31), trigram(1.166, 0.777, -56.31),
  ], { note: 'The bars of the four trigrams are drawn unbroken.' }),
  flag('kuwait', 'Kuwait', [1, 2], level(['#007A3D', W, '#CE1126']), [
    triangle(0.375, K), charge('square', 1 / 3, 0.5, 1 / 2.4, W, { id: 'part-cut' }),
  ]),
  flag('kyrgyzstan', 'Kyrgyzstan', [3, 5], plain('#E8112D'), [charge('sun', 0.5, 0.5, 0.6, '#FFEF00'), charge('ring', 0.5, 0.5, 0.24, '#E8112D')], {
    note: 'The sun has fewer rays here, and a plain ring stands in for the roof of the yurt.',
  }),
  flag('laos', 'Laos', [2, 3], level(['#CE1126', '#002868', '#CE1126'], [1, 2, 1]), [disc(0.5, 0.5, 0.4, W)]),
  flag('latvia', 'Latvia', [1, 2], level(['#9E3039', W, '#9E3039'], [2, 1, 2])),
  flag('lebanon', 'Lebanon', [2, 3], level(['#ED1C24', W, '#ED1C24'], [1, 2, 1]), [charge('conifer', 0.5, 0.5, 0.46, '#00A651')], { note: 'A plain fir tree stands in for the cedar.' }),
  flag('lesotho', 'Lesotho', [2, 3], level(['#00209F', W, '#009543'], [3, 4, 3]), [], { note: 'The black Basotho hat is left out.' }),
  flag('liberia', 'Liberia', [10, 19], repeating(11, ['#BF0A30', W]), [canton(50 / 209, 5 / 11, '#002868'), star(25 / 209, 5 / 22, 0.34, W)]),
  flag('libya', 'Libya', [1, 2], level(['#E70013', K, '#239E46'], [1, 2, 1]), [crescent(0.485, 0.5, 0.25, W), star(0.56, 0.5, 0.13, W, { rotation: -90 })]),
  flag('liechtenstein', 'Liechtenstein', [3, 5], level(['#002B7F', '#CE1126']), [charge('crown', 0.21, 0.25, 0.27, '#FFD83D')], { note: 'The golden crown is drawn plainer than it is.' }),
  flag('lithuania', 'Lithuania', [3, 5], level(['#FDB913', '#006A44', '#C1272D'])),
  flag('luxembourg', 'Luxembourg', [3, 5], level(['#EF3340', W, '#00A3E0'])),
  flag('madagascar', 'Madagascar', [2, 3], level(['#FC3D32', '#007E3A']), [hoistBand(1 / 3, W)]),
  flag('malawi', 'Malawi', [2, 3], level([K, '#CE1126', '#339E35']), [charge('rising-sun', 0.5, 0.21, 0.5, '#CE1126')], { note: 'The sun has fewer rays here.' }),
  flag('malaysia', 'Malaysia', [1, 2], repeating(14, ['#CC0001', W]), [
    canton(0.5, 8 / 14, '#010066'), crescent(0.2, 2 / 7, 0.42, '#FFCC00'), doubleStar('star-7', 0.31, 2 / 7, 0.32, '#FFCC00'),
  ]),
  flag('maldives', 'the Maldives', [2, 3], plain('#007E3A'), [border(0.25, '#D21034'), crescent(0.5, 0.5, 1 / 3, W, { rotation: 180 })]),
  flag('mali', 'Mali', [2, 3], upright(['#14B53A', '#FCD116', '#CE1126'])),
  flag('malta', 'Malta', [2, 3], upright([W, '#CF142B']), [charge('cross', 0.11, 0.17, 0.2, '#96877D')], {
    note: 'The George Cross is reduced to a plain gray cross.',
  }),
  flag('marshall-islands', 'the Marshall Islands', [10, 19], plain('#003893'), [
    ground(1.9, [0, 1], [1.9, 0.02], 0.3, '#DD7500'), ground(1.9, [0, 1], [1.9, 0.2], 0.4, W), ground(1.9, [0, 1], [1.9, 0.38], 0.62, '#003893'),
    charge('sun', 0.21, 0.3, 0.48, W),
  ], { note: 'The 24-pointed star is drawn as a sun with sixteen rays.' }),
  flag('mauritania', 'Mauritania', [2, 3], level(['#D01C1F', '#00A95C', '#D01C1F'], [3, 14, 3]), [
    crescent(0.5, 0.46, 0.56, '#FFD700', { rotation: -90 }), star(0.5, 0.36, 0.2, '#FFD700'),
  ]),
  flag('mauritius', 'Mauritius', [2, 3], level(['#EA2839', '#1A206D', '#FFD500', '#00A551'])),
  flag('mexico', 'Mexico', [4, 7], upright(['#006341', W, '#C8102E']), [], { note: ARMS }),
  flag('micronesia', 'Micronesia', [10, 19], plain('#75B2DD'), [star(0.5, 0.5, 0.2, W, ring(4, 0.3, 0, 'outward'))]),
  flag('moldova', 'Moldova', [1, 2], upright(['#003DA5', '#FFD100', '#C8102E']), [], { note: ARMS }),
  flag('mongolia', 'Mongolia', [1, 2], upright(['#DA2032', '#0066B3', '#DA2032']), [], { note: 'The golden Soyombo symbol is left out.' }),
  flag('montenegro', 'Montenegro', [1, 2], plain('#C40308'), [border(0.05, '#D3AE3B'), charge('eagle', 0.5, 0.5, 0.66, '#D3AE3B')], {
    note: 'A one-headed eagle stands in for the double-headed one, and its shield is left out.',
  }),
  flag('morocco', 'Morocco', [2, 3], plain('#C1272D'), [star(0.5, 0.5, 0.45, '#006233'), star(0.5, 0.5, 0.26, '#C1272D', { id: 'part-star-center' })], {
    note: 'The green star is drawn in outline only, without its interlaced lines.',
  }),
  flag('mozambique', 'Mozambique', [2, 3], level(['#007168', W, K, W, '#FCE100'], [10, 1, 10, 1, 10]), [
    triangle(0.42, '#D21034'), star(0.14, 0.5, 0.32, '#FCE100'),
  ], { note: 'The book, hoe and rifle on the star are left out.' }),
  flag('myanmar', 'Myanmar', [2, 3], level(['#FECB00', '#34B233', '#EA2839']), [star(0.5, 0.52, 0.75, W)]),
  flag('namibia', 'Namibia', [2, 3], diagonal('bend-sinister', '#003580', '#009543'), [
    bend('bend-sinister', 0.25, '#D21034', [W, 0.04]), charge('sun', 0.2, 0.28, 0.36, '#FFCE00'),
  ]),
  flag('nauru', 'Nauru', [1, 2], level(['#002B7F', '#FFC61E', '#002B7F'], [11, 1, 12]), [charge('star-12', 0.25, 0.74, 0.32, W)]),
  flag('new-zealand', 'New Zealand', [1, 2], plain('#012169'), [
    unionCanton(),
    ...([[0.75, 0.2, 0.12], [0.665, 0.42, 0.11], [0.835, 0.39, 0.1], [0.75, 0.8, 0.14]] as const).flatMap(([x, y, s]) => [
      star(x, y, s * 1.4, W, { id: 'part-star-edging' }), star(x, y, s, '#C8102E'),
    ]),
  ], { note: UNION }),
  flag('nicaragua', 'Nicaragua', [3, 5], level(['#0067C6', W, '#0067C6']), [], { note: ARMS }),
  flag('niger', 'Niger', [6, 7], level(['#E05206', W, '#0DB02B']), [disc(0.5, 0.5, 0.28, '#E05206')]),
  flag('north-macedonia', 'North Macedonia', [1, 2], plain('#D20000'), [
    { ...pile('top', 0.5, 0.1, '#FFE600'), id: 'ray' }, { ...pile('bottom', 0.5, 0.1, '#FFE600'), id: 'ray' },
    { ...pile('hoist', 0.5, 0.2, '#FFE600'), id: 'ray' }, { ...pile('fly', 0.5, 0.2, '#FFE600'), id: 'ray' },
    saltire(0.1, '#FFE600'), disc(0.5, 0.5, 0.36, '#D20000', { id: 'part-gap' }), disc(0.5, 0.5, 0.29, '#FFE600'),
  ], { note: 'The four diagonal rays keep an even width here instead of widening toward the corners.' }),
  flag('oman', 'Oman', [4, 7], level([W, '#C8102E', '#009639']), [hoistBand(0.25, '#C8102E')], { note: 'The white national emblem in the upper hoist corner is left out.' }),
  flag('pakistan', 'Pakistan', [2, 3], plain('#01411C'), [
    hoistBand(0.25, W), crescent(0.615, 0.51, 0.56, W, { rotation: -42 }), star(0.7, 0.35, 0.19, W, { rotation: 48 }),
  ]),
  flag('palau', 'Palau', [5, 8], plain('#0099FF'), [disc(0.45, 0.5, 0.6, '#FFFF00')]),
  flag('palestine', 'Palestine', [1, 2], level([K, W, '#149954']), [triangle(1 / 3, '#E4312B')]),
  flag('papua-new-guinea', 'Papua New Guinea', [3, 4], diagonal('bend', '#CE1126', K), [
    star(0.25, 0.5, 0.12, W), star(0.25, 0.89, 0.12, W), star(0.12, 0.66, 0.12, W), star(0.37, 0.63, 0.12, W), star(0.31, 0.74, 0.07, W),
    charge('bird', 0.68, 0.32, 0.42, '#FCD116'),
  ], { note: 'A plain bird stands in for the bird of paradise.' }),
  flag('paraguay', 'Paraguay', [11, 20], level(['#D52B1E', W, '#0038A8']), [], { note: 'The emblem, which differs on each side, is left out.' }),
  flag('peru', 'Peru', [2, 3], upright(['#D91023', W, '#D91023']), [], { versionNote: 'The civil flag. The state flag adds the coat of arms.' }),
  flag('philippines', 'the Philippines', [1, 2], level(['#0038A8', '#CE1126']), [
    triangle(0.433, W), charge('sun', 0.144, 0.5, 0.34, '#FCD116'),
    star(0.032, 0.11, 0.11, '#FCD116', { rotation: 20 }), star(0.032, 0.89, 0.11, '#FCD116', { rotation: -20 }), star(0.37, 0.5, 0.11, '#FCD116', { rotation: 90 }),
  ], { note: 'The sun has sixteen even rays here instead of eight groups of three.' }),
  flag('portugal', 'Portugal', [2, 3], upright(['#046A38', '#DA291C'], [2, 3]), [], { note: 'The armillary sphere and shield are left out.' }),
  flag('russia', 'Russia', [2, 3], level([W, '#0039A6', '#D52B1E'])),
  flag('rwanda', 'Rwanda', [2, 3], level(['#00A1DE', '#FAD201', '#20603D'], [2, 1, 1]), [charge('sun', 0.82, 0.25, 0.36, '#E5BE01')]),
  flag('saint-kitts-and-nevis', 'Saint Kitts and Nevis', [2, 3], diagonal('bend-sinister', '#009E49', '#CE1126'), [
    bend('bend-sinister', 0.33, K, ['#FCD116', 0.045]), star(0.5, 0.5, 0.24, W, { rotation: -20, ...row(2, 0.66, -33.69) }),
  ]),
  flag('saint-lucia', 'Saint Lucia', [1, 2], plain('#66CCFF'), [
    { ...pile('bottom', 0.84, 0.4, K, [W, 0.035]), id: 'black-triangle' }, { ...pile('bottom', 0.5, 0.42, '#FCD116'), id: 'yellow-triangle' },
    fess(0.94, 0.12, '#66CCFF'),
  ]),
  flag('saint-vincent-and-the-grenadines', 'Saint Vincent and the Grenadines', [2, 3], upright(['#0072C6', '#FCD116', '#009E60'], [1, 2, 1]), [
    charge('diamond', 0.5, 0.36, 0.36, '#009E60', row(2, 0.29)), charge('diamond', 0.5, 0.62, 0.36, '#009E60'),
  ]),
  flag('samoa', 'Samoa', [1, 2], plain('#CE1126'), [
    canton(0.5, 0.5, '#002B7F'),
    star(0.25, 0.09, 0.1, W), star(0.18, 0.21, 0.1, W), star(0.32, 0.19, 0.09, W), star(0.285, 0.28, 0.055, W), star(0.25, 0.41, 0.11, W),
  ]),
  flag('san-marino', 'San Marino', [3, 4], level([W, '#5EB6E4']), [], { note: ARMS }),
  flag('sao-tome-and-principe', 'São Tomé and Príncipe', [1, 2], level(['#12AD2B', '#FFCE00', '#12AD2B'], [2, 3, 2]), [
    triangle(0.25, '#D21034'), star(0.625, 0.5, 0.31, K, row(2, 0.5)),
  ]),
  flag('saudi-arabia', 'Saudi Arabia', [2, 3], plain('#006C35'), [], { note: 'The white script and sword are left out.', excludeFromMashup: true }),
  flag('senegal', 'Senegal', [2, 3], upright(['#00853F', '#FDEF42', '#E31B23']), [star(0.5, 0.5, 0.32, '#00853F')]),
  flag('serbia', 'Serbia', [2, 3], level(['#C7363D', '#0C4077', W]), [], { note: ARMS }),
  flag('seychelles', 'Seychelles', [1, 2], plain('#003D88'), [
    ground(2, [0, 1], [2 / 3, 0], 0.7, '#FCD955'), ground(2, [0, 1], [4 / 3, 0], 1.2, '#D92223'),
    ground(2, [0, 1], [2, 1 / 3], 0.66, W), ground(2, [0, 1], [2, 2 / 3], 0.33, '#007A39'),
  ]),
  flag('sierra-leone', 'Sierra Leone', [2, 3], level(['#1EB53A', W, '#0072C6'])),
  flag('singapore', 'Singapore', [2, 3], level(['#EE2536', W]), [
    crescent(0.16, 0.25, 0.38, W), star(0.265, 0.255, 0.085, W, ring(5, 0.1)),
  ]),
  flag('slovakia', 'Slovakia', [2, 3], level([W, '#0B4EA2', '#EE1C25']), [], { note: ARMS }),
  flag('slovenia', 'Slovenia', [1, 2], level([W, '#005DA4', '#ED1C24']), [], { note: ARMS }),
  flag('solomon-islands', 'the Solomon Islands', [1, 2], diagonal('bend-sinister', '#0051BA', '#215B33'), [
    bend('bend-sinister', 0.06, '#FCD116'),
    star(0.15, 0.11, 0.13, W, row(2, 0.4)), star(0.15, 0.25, 0.13, W), star(0.15, 0.39, 0.13, W, row(2, 0.4)),
  ]),
  flag('somalia', 'Somalia', [2, 3], plain('#4189DD'), [star(0.5, 0.5, 0.5, W)]),
  flag('south-sudan', 'South Sudan', [1, 2], level([K, W, '#DA121A', W, '#078930'], [6, 1, 6, 1, 6]), [
    triangle(0.433, '#0F47AF'), star(0.144, 0.5, 0.36, '#FCDD09', { rotation: -18 }),
  ]),
  flag('sri-lanka', 'Sri Lanka', [1, 2], upright(['#FFBE29', '#00534E', '#EB7400', '#FFBE29', '#8D153A', '#FFBE29'], [2, 9, 9, 2, 36, 2]), [
    { ...fess(0.03, 0.06, '#FFBE29'), id: 'top-edge' }, { ...fess(0.97, 0.06, '#FFBE29'), id: 'bottom-edge' },
  ], { note: 'The golden lion and the four leaves are left out.' }),
  flag('sudan', 'Sudan', [1, 2], level(['#D21034', W, K]), [triangle(1 / 3, '#007229')]),
  flag('suriname', 'Suriname', [2, 3], level(['#377E3F', W, '#B40A2D', W, '#377E3F'], [2, 1, 4, 1, 2]), [star(0.5, 0.5, 0.38, '#ECC81D')]),
  flag('syria', 'Syria', [2, 3], level(['#007A3D', W, K]), [star(0.5, 0.5, 0.24, '#CE1126', row(3, 0.36))], {
    versionNote: 'The flag in use since 2025.',
  }),
  flag('tajikistan', 'Tajikistan', [1, 2], level(['#CC0000', W, '#006600'], [2, 3, 2]), [
    star(0.5, 0.52, 0.06, '#F8C300', arc(7, 0.14, -75, 75)), charge('crown', 0.5, 0.53, 0.15, '#F8C300'),
  ], {
    note: 'The golden crown is drawn plainer than it is.',
  }),
  flag('timor-leste', 'Timor-Leste', [1, 2], plain('#DC241F'), [
    { ...triangle(0.5, '#FFC726'), id: 'yellow-triangle' }, { ...triangle(1 / 3, K), id: 'black-triangle' }, star(0.115, 0.5, 0.32, W, { rotation: -22 }),
  ]),
  flag('togo', 'Togo', [500, 809], repeating(5, ['#006A4E', '#FFCE00']), [canton(0.371, 0.6, '#D21034'), star(0.1855, 0.3, 0.42, W)]),
  flag('tonga', 'Tonga', [1, 2], plain('#C10000'), [canton(5 / 12, 0.5, W), charge('cross', 5 / 24, 0.25, 0.38, '#C10000')]),
  flag('tunisia', 'Tunisia', [2, 3], plain('#E70013'), [
    disc(0.5, 0.5, 0.5, W), crescent(0.5, 0.5, 0.375, '#E70013'), star(0.53, 0.5, 0.2, '#E70013', { rotation: -90 }),
  ]),
  flag('turkey', 'Türkiye', [2, 3], plain('#E30A17'), [crescent(1 / 3, 0.5, 0.5, W), star(0.547, 0.5, 0.25, W, { rotation: -90 })]),
  flag('turkmenistan', 'Turkmenistan', [2, 3], plain('#00843D'), [
    pale(0.185, 0.17, '#D22630'), crescent(0.4, 0.19, 0.24, W, { rotation: -35 }),
    ...([[0.36, 0.1], [0.41, 0.07], [0.42, 0.15], [0.46, 0.1], [0.47, 0.17]] as const).map(([x, y]) => star(x, y, 0.045, W)),
  ], { note: 'The five carpet patterns and the olive branches on the red band are left out.' }),
  flag('tuvalu', 'Tuvalu', [1, 2], plain('#5B97B1'), [
    unionCanton(),
    ...([[0.56, 0.87], [0.63, 0.75], [0.69, 0.87], [0.75, 0.62], [0.72, 0.47], [0.81, 0.45], [0.86, 0.66], [0.87, 0.28], [0.93, 0.18]] as const)
      .map(([x, y]) => star(x, y, 0.14, '#FFCE00')),
  ], { note: 'The nine stars are only roughly placed.' }),
  flag('uganda', 'Uganda', [2, 3], repeating(6, [K, '#FCDC04', '#D90000']), [disc(0.5, 0.5, 0.32, W)], { note: 'The gray crowned crane is left out of the white disc.' }),
  flag('united-arab-emirates', 'the United Arab Emirates', [1, 2], level(['#00732F', W, K]), [hoistBand(0.25, '#FF0000')]),
  flag('uruguay', 'Uruguay', [2, 3], repeating(9, [W, '#0038A8']), [canton(10 / 27, 5 / 9, W), charge('sun', 5 / 27, 5 / 18, 0.45, '#FCD116')], { note: SUN_OF_MAY }),
  flag('uzbekistan', 'Uzbekistan', [1, 2], level(['#0099B5', '#CE1126', W, '#CE1126', '#1EB53A'], [15, 1, 15, 1, 15]), [
    crescent(0.11, 0.16, 0.24, W),
    star(0.3, 0.07, 0.055, W, row(3, 0.085)), star(0.279, 0.16, 0.055, W, row(4, 0.085)), star(0.258, 0.25, 0.055, W, row(5, 0.085)),
  ]),
  flag('vanuatu', 'Vanuatu', [11, 18], level(['#D21034', '#009543']), [
    triangle(0.4, K), pall(0.42, 0.075, '#FDCE12', [K, 0.05]),
  ], { note: 'The golden boar tusk and leaves are left out.' }),
  flag('vatican-city', 'Vatican City', [1, 1], upright(['#FFE000', W]), [
    charge('key', 0.75, 0.52, 0.36, '#A6A6A6', { rotation: 135 }), charge('key', 0.75, 0.52, 0.36, '#E0B000', { rotation: -135 }),
  ], { note: 'The tiara is left out, and the crossed keys are simplified.' }),
  flag('venezuela', 'Venezuela', [2, 3], level(['#FFCC00', '#00247D', '#CF142B']), [star(0.5, 0.69, 0.1, W, arc(8, 0.27, -70, 70, 'outward'))], {
    versionNote: 'The civil flag. The state flag adds the coat of arms.',
  }),
  flag('yemen', 'Yemen', [2, 3], level(['#CE1126', W, K])),
  flag('zambia', 'Zambia', [2, 3], plain('#198A00'), [
    { ...pale(0.713, 0.115, '#DE2010'), id: 'red-stripe' }, { ...pale(0.828, 0.115, K), id: 'black-stripe' }, { ...pale(0.943, 0.115, '#EF7D00'), id: 'orange-stripe' },
    fess(0.17, 0.34, '#198A00'), charge('eagle', 0.828, 0.19, 0.25, '#EF7D00'),
  ], { note: 'The orange fish eagle is drawn as a plain spread eagle.' }),
  flag('zimbabwe', 'Zimbabwe', [1, 2], level(['#006400', '#FFD200', '#D40000', K, '#D40000', '#FFD200', '#006400']), [
    triangle(0.42, W, [K, 0.02]), star(0.13, 0.5, 0.36, '#D40000'),
  ], { note: 'The golden Zimbabwe Bird on the star is left out.' }),
];

function fijiCross(): ChargeInput {
  return charge('cross', 0.75, 0.55, 0.26, '#CE1126', { id: 'shield-cross' });
}
