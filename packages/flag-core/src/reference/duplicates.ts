/**
 * Flags with exactly the same document, by id. Some pairs really are alike (Ajman and Dubai); others only lose
 * their difference with the emblem that is left out (Aragon and Catalonia). A test fails on a pair that is not
 * listed here, so that a flag entered twice does not slip in.
 */
export const DUPLICATE_DESIGNS: ReadonlyArray<readonly string[]> = [
  ['iraq', 'yemen'],
  ['us-montana', 'us-new-hampshire'],
  ['de-baden-wurttemberg', 'de-city-munich'],
  ['at-city-innsbruck', 'fr-alsace'],
  ['ch-obwalden', 'ch-solothurn'],
  ['es-aragon', 'es-catalonia'],
  ['es-ceuta', 'pt-city-lisbon'],
  ['ae-ajman', 'ae-dubai'],
  ['ae-ras-al-khaimah', 'ae-sharjah'],
];
