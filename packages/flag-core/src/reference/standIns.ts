/**
 * Flags whose emblem is drawn as a plain shape: a disc for a seal, a block for a coat of arms, a ring for a
 * monogram. Chosen by hand from the simplification notes. A plain disc on a field looks like many flags, so the
 * comparison never calls one of these more than a distant relative. A drawing that keeps the idea of the emblem
 * (a plain bird for a pelican, a generic tower for a castle) is not on the list.
 */
export const STAND_INS: ReadonlySet<string> = new Set([
  // Nations and territories
  'anguilla', 'bermuda', 'british-virgin-islands', 'cayman-islands', 'cyprus', 'falkland-islands', 'fiji', 'isle-of-man',
  'kosovo', 'montserrat', 'northern-mariana-islands', 'pitcairn-islands', 'saint-helena', 'south-georgia', 'tokelau',
  'turks-and-caicos-islands',
  // The Americas and Oceania
  'us-connecticut', 'us-florida', 'us-kansas', 'us-massachusetts', 'us-missouri', 'us-oklahoma', 'us-south-dakota',
  'us-utah', 'us-virginia', 'us-washington', 'us-city-baltimore', 'us-city-buffalo', 'us-city-detroit',
  'us-city-nashville', 'ca-vancouver-island', 'ca-city-edmonton', 'ca-city-toronto', 'ca-city-vancouver', 'br-alagoas',
  'br-ceara', 'br-federal-district', 'br-rio-de-janeiro', 'br-rio-grande-do-norte', 'br-rio-grande-do-sul',
  'br-city-rio-de-janeiro', 'br-city-sao-paulo', 'ar-mendoza', 'cl-easter-island', 'co-city-medellin',
  'pe-city-arequipa', 'pe-city-lima', 'mx-jalisco', 'au-australian-capital-territory', 'au-tasmania',
  'au-torres-strait-islands', 'pg-bougainville', 'fm-pohnpei', 'pf-marquesas-islands',
  // Europe
  'de-lower-saxony', 'de-rhineland-palatinate', 'de-saarland', 'es-melilla', 'es-navarre', 'es-city-madrid',
  'it-emilia-romagna', 'it-sardinia', 'it-sicily', 'it-umbria', 'it-lombardy', 'it-city-venice', 'fr-corsica', 'fr-normandy',
  'fr-franche-comte', 'gb-kent', 'ie-leinster', 'ie-city-dublin', 'se-city-stockholm',
  // Asia
  'jp-aomori', 'jp-iwate', 'jp-miyagi', 'jp-akita', 'jp-yamagata', 'jp-fukushima', 'jp-ibaraki', 'jp-tochigi', 'jp-gunma',
  'jp-saitama', 'jp-tokyo', 'jp-kanagawa', 'jp-niigata', 'jp-ishikawa', 'jp-fukui', 'jp-yamanashi', 'jp-nagano', 'jp-gifu',
  'jp-shizuoka', 'jp-aichi', 'jp-mie', 'jp-shiga', 'jp-kyoto', 'jp-osaka', 'jp-hyogo', 'jp-wakayama', 'jp-tottori',
  'jp-shimane', 'jp-hiroshima', 'jp-yamaguchi', 'jp-tokushima', 'jp-kagawa', 'jp-kochi', 'jp-fukuoka', 'jp-saga', 'jp-oita',
  'jp-kagoshima', 'jp-city-yokohama', 'jp-city-nagoya', 'jp-city-osaka', 'jp-city-kobe', 'am-city-yerevan',
  'th-city-bangkok',
]);
