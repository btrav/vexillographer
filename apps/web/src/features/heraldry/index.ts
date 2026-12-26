import { later } from '../../ui/later';

export { useWords } from './useWords';

const waiting = 'Loading.';
export const InWordsPanel = later(() => import('./InWordsPanel').then((m) => m.InWordsPanel), { waiting });
export const AboutPanel = later(() => import('./AboutPanel').then((m) => m.AboutPanel), { waiting });
export const TipsPanel = later(() => import('./TipsPanel').then((m) => m.TipsPanel), { waiting });
