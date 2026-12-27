import { NATIONAL_FLAGS } from '@vexillographer/flag-core';
import { MashupDialog, type MashupDialogProps } from '../views/MashupDialog';

/** The mashup dialog with the flags of countries and territories to choose from. Loaded when it is first opened. */
export const MashupWithRealFlags = (props: Omit<MashupDialogProps, 'candidates'>) => <MashupDialog {...props} candidates={NATIONAL_FLAGS} />;
