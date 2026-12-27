import './fonts.css';
import './tokens.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App, preloadRest } from './App';
import { InWordsPanel } from './features/heraldry';
import { LearnCard } from './features/learn';
import { startSession } from './session';
import { watchDesign } from './store';

watchDesign();
// On the page from the start, so fetched alongside it.
InWordsPanel.preload();
LearnCard.preload();
// A linked flag is read first, so that no other flag shows for a moment.
void startSession().ready.then(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
  preloadRest();
});
