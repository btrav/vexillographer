// @vitest-environment jsdom
import { createFromLayout, LAYOUTS, type FlagDoc } from '@vexillographer/flag-core';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { AboutPanel } from './AboutPanel';
import { InWordsPanel } from './InWordsPanel';
import { TipsPanel } from './TipsPanel';

afterEach(cleanup);
const word = (name: string) => screen.getByRole('button', { name });

it('defines a tapped word and selects its part', () => {
  const select = vi.fn();
  const doc = createFromLayout('saltire');
  const { rerender } = render(<InWordsPanel doc={doc} selectedLayerId="field.0" onSelectLayer={select} />);
  screen.getByText('A white saltire (a diagonal cross) on a blue background.');
  screen.getByText('How a herald would say it (blazon)');
  expect(word('Azure').getAttribute('aria-pressed')).toBe('true');
  fireEvent.click(word('saltire'));
  expect(select).toHaveBeenCalledWith('saltire');
  screen.getByText('A diagonal cross, shaped like an X.');

  rerender(<InWordsPanel doc={doc} selectedLayerId="saltire" onSelectLayer={select} />);
  expect(word('Argent').getAttribute('aria-pressed')).toBe('true');
  fireEvent.click(word('saltire'));
  expect(screen.queryByText('A diagonal cross, shaped like an X.')).toBeNull();
});

it('labels an approximate blazon and says why', () => {
  render(<InWordsPanel doc={createFromLayout('nordic-cross')} selectedLayerId="field.0" onSelectLayer={() => {}} />);
  screen.getByText('Roughly how a herald would say it (approximate blazon)');
  screen.getByText(/no single term/);
});

it('shows the dry line only in the dry voice, and applies a fix', () => {
  const doc = createFromLayout('saltire', ['#0039A6', '#CE1126']);
  let next: FlagDoc = doc;
  const apply = (d: FlagDoc) => (next = d);
  const { rerender } = render(<TipsPanel doc={doc} dry onApply={apply} />);
  screen.getByText('Flags are rarely inspected up close.');
  rerender(<TipsPanel doc={doc} dry={false} onApply={apply} />);
  expect(screen.queryByText('Flags are rarely inspected up close.')).toBeNull();
  fireEvent.click(word('Add fimbriation (a white outline)'));
  expect(next.overlays[0]!.fimbriation).toBeDefined();
});

it('has something to say about every layout', () => {
  for (const layout of LAYOUTS) {
    render(<AboutPanel doc={layout.create()} />);
    expect(screen.getByRole('heading').textContent).toBe(layout.term);
    screen.getByText('Sample text. It has not been fact-checked yet.');
    cleanup();
  }
});
