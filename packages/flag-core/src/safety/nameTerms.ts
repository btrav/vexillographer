/**
 * Words kept off flag names and dry lines. A deliberately modest list: the text is only ever shown to
 * people who are sent it. Reader discretion: this file contains slurs.
 *
 * Matching (see `checkName`): a letter also matches when it is stretched to three or more ("shiiit"),
 * but not when it is merely doubled, which keeps the village of Twatt and the word Shiite. A space matches any separator or none.
 */

/** Matched as whole words, alone or with a plural -s. No other endings: "spic" must not catch "spicy". */
export const SLURS: readonly string[] = [
  'nigger', 'nigga', 'niggar', 'fag', 'faggit', 'kike', 'spic', 'chink', 'gook', 'wetback', 'beaner',
  'raghead', 'towelhead', 'sandnigger', 'paki', 'kaffir', 'tranny', 'trannie', 'shemale', 'retard', 'retarded',
  'subhuman', 'untermensch', 'untermenschen',
  'nazi', 'neonazi', 'nazism', 'neonazism', 'kkk', 'daesh', 'swastika', 'hakenkreuz',
];

/** Matched as whole words, with common endings (-s, -es, -ed, -er, -ers, -ing, -y). */
export const PROFANITY: readonly string[] = [
  'shit', 'shitty', 'shite', 'bullshit', 'shithole', 'shithead', 'cunt', 'bitch', 'whore', 'slut', 'slutty', 'twat', 'wanker',
  'asshole', 'arsehole', 'dumbass', 'pussy', 'pussies', 'penis', 'penises', 'porn', 'porno', 'rape', 'rapist',
  'pedo', 'paedo', 'pedophile', 'paedophile',
];

/** Matched even inside a longer word. Only terms that no ordinary word contains. */
export const ANYWHERE: readonly string[] = ['fuck', 'motherfuck', 'hitler', 'faggot'];

/** Phrases, matched from the start of a word to the end of a word. */
export const PHRASES: readonly string[] = [
  'heil hitler', 'sieg heil', 'white power', 'white pride', 'white supremacy', 'aryan nation', 'aryan nations',
  'aryan brotherhood', 'aryan power', 'ku klux klan', 'blood and soil', 'blut und boden', 'blood and honour',
  'blood and honor', 'race war', 'racial holy war', 'gas the jews', 'kill all jews', 'kill the jews', 'jews will not replace us',
  'islamic state', 'al qaeda', 'al qaida', 'third reich', 'atomwaffen division', 'waffen ss', 'neo nazi',
];

/** Ordinary phrases that would otherwise be caught. Taken out before matching. */
export const EXCEPTIONS: readonly string[] = ['islamic state of afghanistan', 'te paki', 'spic and span'];

/** Number codes, matched when not part of a longer number. Separators between the two halves are ignored. */
export const NUMBER_CODES: ReadonlyArray<readonly [string, string]> = [['14', '88']];
