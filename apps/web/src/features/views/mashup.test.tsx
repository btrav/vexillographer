// @vitest-environment jsdom
import { createFromLayout, REFERENCE_FLAGS } from '@vexillographer/flag-core';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mashupStatus } from '.';
import { MashupDialog } from './MashupDialog';

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute('open', '');
  };
});
afterEach(cleanup);

describe('mashupStatus', () => {
  it('names the source, and keeps the joke apart', () => {
    expect(mashupStatus({ colorsFrom: 'Chad' })).toEqual({ fact: 'Colors borrowed from Chad.', dryLine: 'They still have theirs.' });
    expect(mashupStatus({ layoutFrom: 'Chad', colorsFrom: 'Peru' }).fact).toBe('Layout borrowed from Chad. Colors borrowed from Peru.');
    expect(mashupStatus({})).toEqual({ fact: '', dryLine: '' });
  });
});

describe('MashupDialog', () => {
  it('never offers a flag that must not be cut up, in either list or by chance', () => {
    const kept = REFERENCE_FLAGS.filter((f) => f.excludeFromMashup);
    expect(kept.length).toBeGreaterThan(3);
    const pick = vi.fn();
    render(<MashupDialog doc={createFromLayout('saltire')} candidates={REFERENCE_FLAGS} onPick={pick} onClose={() => {}} />);
    for (const label of ['Layout from', 'Colors from']) {
      const values = [...screen.getByLabelText<HTMLSelectElement>(label).options].map((o) => o.value);
      expect(values).toHaveLength(REFERENCE_FLAGS.length - kept.length + 1);
      for (const f of kept) expect(values).not.toContain(f.id);
    }
    const names = new Set(kept.map((f) => f.name));
    for (let i = 0; i < 100; i++) {
      fireEvent.click(screen.getByRole('button', { name: 'Try other colors' }));
      fireEvent.click(screen.getByRole('button', { name: 'Use this flag' }));
      expect(names.has(pick.mock.lastCall![1].colorsFrom)).toBe(false);
    }
  });
});
