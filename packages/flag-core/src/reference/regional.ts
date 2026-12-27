import { byId, complete } from './complete';
import { REGIONAL_AMERICAS_OCEANIA } from './regional-americas-oceania';
import { REGIONAL_ASIA_AFRICA_EEUROPE } from './regional-asia-africa-east-europe';
import { REGIONAL_CENTRAL_EUROPE } from './regional-central-europe';
import { REGIONAL_US } from './regional-us';
import { REGIONAL_WSN_EUROPE } from './regional-west-south-north-europe';
import type { SubnationalFlag } from './subnational';
import type { ReferenceFlag } from './types';

const completed = ({ flag, kind, country }: SubnationalFlag): ReferenceFlag => complete(flag, kind, country);

/** Flags of regions and cities, in order of id. A page can load them on their own, after the national ones. */
export const SUBNATIONAL_FLAGS: readonly ReferenceFlag[] = [
  ...[...REGIONAL_US, ...REGIONAL_AMERICAS_OCEANIA, ...REGIONAL_WSN_EUROPE, ...REGIONAL_ASIA_AFRICA_EEUROPE].map(completed),
  // Some of these designs were settled with the summaries a web search gives, never with a source page.
  ...REGIONAL_CENTRAL_EUROPE.map((f) => ({ ...completed(f), source: 'encoded from memory and search summaries; unverified' })),
].sort(byId);
