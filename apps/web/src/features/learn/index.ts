import { later } from '../../ui/later';

export { useLearn } from './learn';

/** The cards bring in the glossary. If they do not arrive, nothing is said: nobody asked for them. */
export const LearnCard = later(() => import('./LearnCard').then((m) => m.LearnCard), { onFail: () => {} });
