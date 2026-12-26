import '@fontsource-variable/newsreader/index.css';
import '@fontsource/ibm-plex-mono/latin-400.css';
import '@fontsource/ibm-plex-sans-condensed/latin-600.css';
import '@fontsource/ibm-plex-sans/latin-400.css';
import '@fontsource/ibm-plex-sans/latin-500.css';
import '@fontsource/ibm-plex-sans/latin-600.css';
import '@fontsource/ibm-plex-sans/latin-ext-400.css';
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
