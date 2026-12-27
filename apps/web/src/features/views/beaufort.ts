export interface Force {
  readonly name: string;
  /** What the wind does to everything else. */
  readonly fact: string;
  readonly dry: string;
}

/** Forces 1 to 10 of the Beaufort scale. */
export const BEAUFORT: readonly Force[] = [
  { name: 'Light air', fact: 'Smoke drifts. A flag mostly hangs.', dry: 'This one is trying.' },
  { name: 'Light breeze', fact: 'Leaves rustle. The flag stirs and sinks again.', dry: 'It has considered waving.' },
  { name: 'Gentle breeze', fact: 'Twigs keep moving. A light flag flies.', dry: 'The minimum for a photograph.' },
  { name: 'Moderate breeze', fact: 'Dust and loose paper lift. A flag flies clear of its pole.', dry: 'Every flag was designed with this in mind.' },
  { name: 'Fresh breeze', fact: 'Small trees sway.', dry: 'The flag has stopped posing.' },
  { name: 'Strong breeze', fact: 'Large branches move. Umbrellas are hard to use.', dry: 'The flag does not need one.' },
  { name: 'Near gale', fact: 'Whole trees move. Walking is an effort.', dry: 'Admiring flags is optional.' },
  { name: 'Gale', fact: 'Twigs break off trees. The fly end takes the wear.', dry: 'That is why old flags are shorter.' },
  { name: 'Strong gale', fact: 'Roof tiles may come loose.', dry: 'The design is now the smaller concern.' },
  { name: 'Storm', fact: 'Trees can come down. Take the flag in.', dry: 'It has made its point.' },
];

/** "a moderate breeze", for use in a sentence. Air takes no article. */
export const inWords = (force: number): string => (force === 1 ? 'light air' : `a ${BEAUFORT[force - 1]!.name.toLowerCase()}`);
