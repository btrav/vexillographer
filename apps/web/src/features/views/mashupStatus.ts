export interface MashupSources {
  /** Name of the flag the layout came from. Absent when it is the user's own. */
  layoutFrom?: string;
  /** Name of the flag the colors came from. Absent when they are the user's own. */
  colorsFrom?: string;
}

/** Status line after a mashup: the plain fact, then the joke if the voice is dry. */
export function mashupStatus({ layoutFrom, colorsFrom }: MashupSources, dry: boolean): string {
  const facts = [
    ...(layoutFrom ? [`Layout borrowed from ${layoutFrom}.`] : []),
    ...(colorsFrom ? [`Colors borrowed from ${colorsFrom}.`] : []),
  ];
  if (facts.length === 0) return '';
  return facts.join(' ') + (dry ? ' They still have theirs.' : '');
}
