// Apart from the comparison, so that a page can write names without loading the flags.

interface Named {
  name: string;
  country?: string;
}

/** "a, b and c" */
export const listed = (items: string[]) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`);

/** A name with its country, for a first mention: "Hesse (Germany)". Nations and territories stand alone. */
export function nameInFull({ name, country }: Named): string {
  const place = country?.replace(/^the /, '');
  return !place || name.endsWith(')') || name.endsWith(` ${place}`) ? name : `${name} (${place})`;
}

/** Names in full, `most` of them and then a number: "Monaco, Indonesia and 4 others". */
export function nameSeveral(flags: readonly Named[], most = 2): string {
  // "and 1 other" takes as much room as the name.
  const names = flags.slice(0, flags.length === most + 1 ? most + 1 : most).map(nameInFull);
  const rest = flags.length - names.length;
  return listed(rest ? [...names, `${rest} others`] : names);
}
