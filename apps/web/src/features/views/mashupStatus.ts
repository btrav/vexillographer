export interface MashupSources {
  /** Name of the flag the layout came from. Absent when it is the user's own. */
  layoutFrom?: string;
  /** Name of the flag the colors came from. Absent when they are the user's own. */
  colorsFrom?: string;
}

/** Status line after a mashup. The joke is for the dry voice only. */
export function mashupStatus({ layoutFrom, colorsFrom }: MashupSources): { fact: string; dryLine: string } {
  const facts = [
    ...(layoutFrom ? [`Layout borrowed from ${layoutFrom}.`] : []),
    ...(colorsFrom ? [`Colors borrowed from ${colorsFrom}.`] : []),
  ];
  return { fact: facts.join(' '), dryLine: facts.length ? 'They still have theirs.' : '' };
}
