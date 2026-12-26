export type Vision = 'full' | 'protanopia' | 'deuteranopia' | 'tritanopia';

/**
 * Matrices for linear RGB from Machado, Oliveira and Fernandes (2009), at full severity. An
 * approximation: it shows which colors run together, not exactly what anyone sees.
 */
export const VISIONS: ReadonlyArray<{ id: Vision; name: string; matrix?: string }> = [
  { id: 'full', name: 'Full color vision' },
  {
    id: 'protanopia',
    name: 'Red-blind (protanopia)',
    matrix: '0.152286 1.052583 -0.204868 0 0  0.114503 0.786281 0.099216 0 0  -0.003882 -0.048116 1.051998 0 0  0 0 0 1 0',
  },
  {
    id: 'deuteranopia',
    name: 'Green-blind (deuteranopia)',
    matrix: '0.367322 0.860646 -0.227968 0 0  0.280085 0.672501 0.047413 0 0  -0.011820 0.042940 0.968881 0 0  0 0 0 1 0',
  },
  {
    id: 'tritanopia',
    name: 'Blue-blind (tritanopia)',
    matrix: '1.255528 -0.076749 -0.178779 0 0  -0.078411 0.930809 0.147602 0 0  0.004733 0.691367 0.303900 0 0  0 0 0 1 0',
  },
];
