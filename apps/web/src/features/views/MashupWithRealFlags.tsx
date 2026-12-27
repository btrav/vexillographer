import { REFERENCE_FLAGS } from '@vexillographer/flag-core';
import { MashupDialog, type MashupDialogProps } from './MashupDialog';

/** The mashup dialog with the reference set to choose from. Loaded when it is first opened. */
export const MashupWithRealFlags = (props: Omit<MashupDialogProps, 'candidates'>) => <MashupDialog {...props} candidates={REFERENCE_FLAGS} />;
