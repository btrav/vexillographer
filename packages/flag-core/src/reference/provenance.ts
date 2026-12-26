import type { ReferenceProvenance } from './types';

/**
 * Where each reference flag comes from, listed by hand on purpose: the test fails when a flag is added
 * without a line here. When a person has checked a flag, give it its own record with a source and a date.
 */
const record = (source: string) => (id: string): ReferenceProvenance => ({
  id,
  author: 'project',
  source,
  license: 'CC0-1.0 for the encoding; status of the flag design itself not yet checked',
  needsReview: true,
  reviewDate: null,
});

const SHARED_WITH_FIXTURES = [
  'france', 'germany', 'italy', 'ireland', 'cote-divoire', 'romania', 'chad', 'nigeria', 'netherlands', 'austria',
  'spain', 'thailand', 'indonesia', 'monaco', 'poland', 'ukraine', 'japan', 'bangladesh', 'vietnam', 'switzerland',
  'denmark', 'sweden', 'finland', 'norway', 'iceland', 'scotland', 'jamaica', 'czechia', 'tanzania',
  'trinidad-and-tobago', 'south-africa', 'guyana', 'bahrain', 'qatar', 'panama', 'greece', 'united-states',
  'united-kingdom',
];

const FROM_MEMORY = [
  'afghanistan', 'albania', 'algeria', 'andorra', 'angola', 'antigua-and-barbuda', 'argentina', 'armenia',
  'australia', 'azerbaijan', 'bahamas', 'barbados', 'belarus', 'belgium', 'belize', 'benin', 'bhutan', 'bolivia',
  'bosnia-and-herzegovina', 'botswana', 'brazil', 'brunei', 'bulgaria', 'burkina-faso', 'burundi', 'cabo-verde',
  'cambodia', 'cameroon', 'canada', 'central-african-republic', 'chile', 'china', 'colombia', 'comoros',
  'republic-of-the-congo', 'democratic-republic-of-the-congo', 'costa-rica', 'croatia', 'cuba', 'cyprus',
  'djibouti', 'dominica', 'dominican-republic', 'ecuador', 'egypt', 'el-salvador', 'equatorial-guinea', 'eritrea',
  'estonia', 'eswatini', 'ethiopia', 'fiji', 'gabon', 'gambia', 'georgia', 'ghana', 'grenada', 'guatemala',
  'guinea', 'guinea-bissau', 'haiti', 'honduras', 'hungary', 'india', 'iran', 'iraq', 'israel', 'jordan',
  'kazakhstan', 'kenya', 'kiribati', 'north-korea', 'south-korea', 'kuwait', 'kyrgyzstan', 'laos', 'latvia',
  'lebanon', 'lesotho', 'liberia', 'libya', 'liechtenstein', 'lithuania', 'luxembourg', 'madagascar', 'malawi',
  'malaysia', 'maldives', 'mali', 'malta', 'marshall-islands', 'mauritania', 'mauritius', 'mexico', 'micronesia',
  'moldova', 'mongolia', 'montenegro', 'morocco', 'mozambique', 'myanmar', 'namibia', 'nauru', 'new-zealand',
  'nicaragua', 'niger', 'north-macedonia', 'oman', 'pakistan', 'palau', 'palestine', 'papua-new-guinea', 'paraguay',
  'peru', 'philippines', 'portugal', 'russia', 'rwanda', 'saint-kitts-and-nevis', 'saint-lucia',
  'saint-vincent-and-the-grenadines', 'samoa', 'san-marino', 'sao-tome-and-principe', 'saudi-arabia', 'senegal',
  'serbia', 'seychelles', 'sierra-leone', 'singapore', 'slovakia', 'slovenia', 'solomon-islands', 'somalia',
  'south-sudan', 'sri-lanka', 'sudan', 'suriname', 'syria', 'tajikistan', 'timor-leste', 'togo', 'tonga', 'tunisia',
  'turkey', 'turkmenistan', 'tuvalu', 'uganda', 'united-arab-emirates', 'uruguay', 'uzbekistan', 'vanuatu',
  'vatican-city', 'venezuela', 'yemen', 'zambia', 'zimbabwe', 'aland', 'american-samoa', 'anguilla', 'aruba',
  'bermuda', 'bonaire', 'british-virgin-islands', 'cayman-islands', 'christmas-island', 'cocos-islands',
  'cook-islands', 'curacao', 'england', 'falkland-islands', 'faroe-islands', 'french-polynesia', 'gibraltar',
  'greenland', 'guam', 'guernsey', 'hong-kong', 'isle-of-man', 'jersey', 'kosovo', 'macau', 'martinique',
  'montserrat', 'new-caledonia', 'niue', 'norfolk-island', 'northern-mariana-islands', 'pitcairn-islands',
  'puerto-rico', 'saba', 'saint-helena', 'sint-maarten', 'south-georgia', 'taiwan', 'tokelau',
  'turks-and-caicos-islands', 'wales', 'western-sahara',
];

export const REFERENCE_PROVENANCE: readonly ReferenceProvenance[] = [
  ...SHARED_WITH_FIXTURES.map(record('core fixture, encoded from memory; unverified')),
  ...FROM_MEMORY.map(record('encoded from memory; unverified')),
];
