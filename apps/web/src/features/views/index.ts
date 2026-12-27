import { later } from '../../ui/later';

export { mashupStatus, type MashupSources } from './mashupStatus';

const waiting = 'Loading this view.';
export const MeasurementsView = later(() => import('./MeasurementsView').then((m) => m.MeasurementsView), { waiting });
export const NoWindView = later(() => import('./NoWindView').then((m) => m.NoWindView), { waiting });
export const WavingView = later(() => import('./WavingView').then((m) => m.WavingView), { waiting });
export { FIRST_WAVE, type Backdrop, type Wave } from './wave';
