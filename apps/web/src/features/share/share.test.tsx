// @vitest-environment jsdom
import { createFromLayout, encodeShare, getFixture, type FlagDoc } from '@vexillographer/flag-core';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ExportMenu, readDocFromLocation, shareUrl, writeDocToLocation } from '.';
import { exportSvg, fileName } from './exportFlag';
import { ShareDialog } from './ShareDialog';

const doc = getFixture('romania')!.doc;

beforeEach(() => {
  // Not every jsdom version has modal dialogs.
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute('open');
  };
  vi.stubGlobal('fetch', () => Promise.reject(new Error('offline')));
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  window.history.replaceState(null, '', '/');
});

describe('location', () => {
  it('reads a share link, and tells it from no link and from a broken one', async () => {
    expect(await readDocFromLocation()).toBeNull();
    window.history.replaceState(null, '', '/#about');
    expect(await readDocFromLocation()).toBeNull();
    window.history.replaceState(null, '', `/#${encodeShare(doc)}`);
    expect(await readDocFromLocation()).toEqual({ ok: true, doc, shared: true });
    window.history.replaceState(null, '', `/#${encodeShare(doc).slice(0, 12)}`);
    expect(await readDocFromLocation()).toMatchObject({ ok: false });
  });

  it('writes only the last of a burst, and knows the result as its own', async () => {
    vi.useFakeTimers();
    const replace = vi.spyOn(window.history, 'replaceState');
    writeDocToLocation(createFromLayout('saltire'));
    writeDocToLocation(doc);
    expect(replace).not.toHaveBeenCalled();
    vi.runAllTimers();
    expect(replace).toHaveBeenCalledTimes(1);
    expect(await readDocFromLocation()).toEqual({ ok: true, doc, shared: false });
    expect(shareUrl(doc)).toBe(window.location.href);
  });
});

describe('export', () => {
  it('names files after the flag', () => {
    expect(fileName('Côte d’Ivoire')).toBe('cote-divoire');
    expect(fileName('  My / flag: 2 ')).toBe('my-flag-2');
    expect(fileName('../..')).toBe('flag');
    expect(fileName('')).toBe('flag');
  });

  it('makes an SVG with a title', () => {
    expect(exportSvg(doc)).toContain('<title>Romania</title>');
    expect(exportSvg({ ...doc, name: '' })).toContain('<title>Flag</title>');
  });

  it('opens the menu, and closes it on Escape with focus back on the button', () => {
    render(<ExportMenu doc={doc} />);
    const button = screen.getByRole('button', { name: 'Export' });
    fireEvent.click(button);
    expect(screen.getAllByRole('listitem')).toHaveLength(4);
    expect(screen.getByText('1800 × 1200 px')).toBeTruthy();
    fireEvent.keyDown(screen.getByText('SVG'), { key: 'Escape' });
    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
    expect(document.activeElement).toBe(button);
  });
});

describe('ShareDialog', () => {
  const open = (over: Partial<Parameters<typeof ShareDialog>[0]> = {}) =>
    render(<ShareDialog doc={doc} onClose={() => {}} verdict="Very close to Chad." dryLine="They have already discussed this." {...over} />);

  it('lets the dry line be edited and removed', () => {
    open();
    const alt = () => screen.getByRole('img').getAttribute('alt');
    expect(alt()).toContain('already discussed');
    fireEvent.change(screen.getByLabelText('Dry line'), { target: { value: 'Three stripes, no waiting.' } });
    expect(alt()).toContain('no waiting');
    fireEvent.change(screen.getByLabelText('Dry line'), { target: { value: 'white power' } });
    expect(alt()).not.toContain('power');
    fireEvent.click(screen.getByLabelText('Include a dry line'));
    expect(screen.queryByLabelText('Dry line')).toBeNull();
  });

  it('withholds the picture when blocked, by the prop or by its own check', () => {
    open({ blocked: true });
    expect(screen.queryByRole('img')).toBeNull();
    expect(screen.queryByLabelText('Include a dry line')).toBeNull();
    expect(screen.getByText(/no share picture for this design/)).toBeTruthy();
    cleanup();
    const symbol = (id: string, charge: string, size: number, color: number) =>
      ({ id, charge, x: 0.5, y: 0.5, size, rotation: 45, arrangement: { type: 'single' as const }, colors: [color] });
    const bad: FlagDoc = {
      ...doc, palette: ['#CE1126', '#FFFFFF', '#000000'], field: { type: 'plain', colors: [0] },
      charges: [symbol('a', 'disc', 0.7, 1), symbol('b', 'cross', 0.5, 2)],
    };
    open({ doc: bad });
    expect(screen.queryByRole('img')).toBeNull();
  });

  it('leaves an unfit name off the picture', () => {
    open({ doc: { ...doc, name: 'sh1t' } });
    expect(screen.getByRole('img').getAttribute('alt')).toMatch(/^Untitled flag/);
  });

  it('asks to close on Escape and returns focus when it goes', () => {
    const opener = document.body.appendChild(document.createElement('button'));
    opener.focus();
    const onClose = vi.fn();
    const { unmount } = open({ onClose });
    fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }));
    expect(onClose).toHaveBeenCalledTimes(1);
    unmount();
    expect(document.activeElement).toBe(opener);
    opener.remove();
  });
});
