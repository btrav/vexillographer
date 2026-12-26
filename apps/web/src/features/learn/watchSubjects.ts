import { useEditor } from '../../store';
import { subjectsOf } from './cards';
import { useLearn } from './learn';

/** Watch the editor for subjects. Undo, redo and opening a link are not the visitor using something new. */
export function watchSubjects(): () => void {
  return useEditor.subscribe((s, before) => {
    const edited = s.doc !== before.doc;
    if (edited ? s.past.length === 0 || s.past === before.past || s.future.length > 0 : s.selectedLayerId === before.selectedLayerId) return;
    useLearn.getState().offer(subjectsOf(before, s));
  });
}
