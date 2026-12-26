import { LIMITS } from '../limits';
import type { FlagDoc } from '../schema';

export interface ChargeCheck {
  ok: boolean;
  /** Symbols on the whole flag, counting every copy in a group. */
  symbols: number;
  groups: number;
  /** How many more symbols and groups fit. Never negative. */
  symbolsLeft: number;
  groupsLeft: number;
}

/** The charge cap, for the editor to consult before adding one. `migrate` enforces the same limits. */
export function checkCharges(doc: Pick<FlagDoc, 'charges'>): ChargeCheck {
  const counts = doc.charges.map((c) => (c.arrangement.type === 'single' ? 1 : c.arrangement.count));
  const symbols = counts.reduce((a, b) => a + b, 0);
  const groups = counts.length;
  return {
    ok: symbols <= LIMITS.chargeTotal && groups <= LIMITS.chargeGroups && counts.every((n) => n <= LIMITS.chargeCount),
    symbols,
    groups,
    symbolsLeft: Math.max(0, LIMITS.chargeTotal - symbols),
    groupsLeft: Math.max(0, LIMITS.chargeGroups - groups),
  };
}
