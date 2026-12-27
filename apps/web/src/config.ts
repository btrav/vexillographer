/** The two things to settle before launch. Also read by vite.config.ts, which fills them into the HTML pages. */

// TODO: choose the real name.
export const SITE_NAME = 'Vexillographer';

// TODO: replace with a real address. ".invalid" can never receive mail.
export const FEEDBACK_EMAIL = 'feedback@example.invalid';

export const PITCH = 'Make a flag. See which real flags it resembles.';

export const feedbackLink = (subject: string): string => `mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent(`${SITE_NAME}: ${subject}`)}`;
