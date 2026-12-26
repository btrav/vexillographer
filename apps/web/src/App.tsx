import { createFromLayout, render } from '@flag-maker/flag-core';

const svg = render(createFromLayout('vertical-triband'), { width: 480, title: 'Vertical triband' });

/** Placeholder page: proves the app consumes flag-core from source. The editor replaces it. */
export function App() {
  return (
    <main>
      <h1>Flag maker</h1>
      <div dangerouslySetInnerHTML={{ __html: svg }} />
    </main>
  );
}
