/** The choice of background behind the flag, made in the Flat view. Gray is the mat of the page. */
export type Backdrop = 'white' | 'gray' | 'black';

/** How the Waving view is set. Kept by the page, so that it survives a look at another view. */
export interface Wave {
  /** 1 to 10 on the Beaufort scale. */
  readonly force: number;
  readonly reverse: boolean;
  readonly paused: boolean;
}

export const FIRST_WAVE: Wave = { force: 4, reverse: false, paused: false };
