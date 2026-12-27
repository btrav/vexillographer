// @vitest-environment jsdom
import { createFromLayout, REFERENCE_COUNTS, UNMATCHABLE_COUNTS } from '@vexillographer/flag-core';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { SimilarPanel, VerdictStrip } from '.';
import { countsText } from './SimilarPanel';
import { currentVerdict } from './compare';
import { getComparison, KINDS, setComparison, setFilter } from './state';

beforeEach(() => {
  setFilter('all');
  localStorage.clear();
});
afterEach(cleanup);
const chadLike = createFromLayout('vertical-triband', ['#0039A6', '#FCD116', '#CE1126']);

it('names the twins, and adds the remark only in the dry voice', async () => {
  const seeWhy = vi.fn();
  const { rerender } = render(<VerdictStrip doc={chadLike} dry onSeeWhy={seeWhy} />);
  await screen.findByText('Very close to Romania and Chad.');
  screen.getByText('They have already discussed this.');
  screen.getByRole('img', { name: 'Flag of Romania' });
  screen.getByRole('img', { name: 'Flag of Chad' });
  fireEvent.click(screen.getByRole('button', { name: 'See why' }));
  expect(seeWhy).toHaveBeenCalledOnce();

  rerender(<VerdictStrip doc={chadLike} dry={false} />);
  expect(screen.queryByText('They have already discussed this.')).toBeNull();
  expect(screen.queryByRole('button')).toBeNull();
});

it('follows an edit after a short pause', async () => {
  const { rerender } = render(<VerdictStrip doc={chadLike} dry={false} />);
  await screen.findByText('Very close to Romania and Chad.');
  rerender(<VerdictStrip doc={createFromLayout('gyronny', ['#6B2C91', '#F77F00'])} dry={false} />);
  screen.getByText('Very close to Romania and Chad.');
  await screen.findByText('No close match in our set.');
});

it('lists relatives with their band and reasons, and says how far to trust them', async () => {
  render(<SimilarPanel doc={chadLike} dry />);
  await screen.findByText('Romania and Chad');
  screen.getByText('Twin');
  // Both are named and there is no more to say about either, so there is nothing to open.
  expect(document.querySelector('ul > li:first-child details')).toBeNull();
  expect(document.querySelectorAll('ul:not(details ul) > li')).toHaveLength(6);
  screen.getByText(/none has been reviewed yet/);
});

const LATER = { timeout: 8000 };

it('starts from countries and adds regions and cities when they arrive', async () => {
  render(<SimilarPanel doc={createFromLayout('bicolor', ['#CE1126', '#FFFFFF'])} dry={false} />);
  await screen.findByText(countsText(KINDS.all), { exact: false }, LATER);
  await screen.findByText(/^Indonesia, Monaco and \d+ others$/);
  fireEvent.click(screen.getAllByText(/^About all \d+ flags$/)[0]!);
  screen.getAllByText(/^Hesse \(Germany\)/);
}, 10_000);

it('compares with one kind of flag when asked, remembers it, and tells both panels', async () => {
  const doc = createFromLayout('bicolor', ['#CE1126', '#FFFFFF']);
  render(
    <>
      <VerdictStrip doc={doc} dry={false} />
      <SimilarPanel doc={doc} dry={false} />
    </>,
  );
  const filter = screen.getByLabelText('Compare with');
  fireEvent.change(filter, { target: { value: 'national' } });
  await screen.findByText('Very close to Indonesia and Monaco.');
  screen.getByText(countsText(KINDS.national), { exact: false });
  expect(localStorage.getItem('vexillographer:compare-with')).toBe('national');
  fireEvent.change(filter, { target: { value: 'city' } });
  await screen.findByText(/^Very close to .* \(Germany\)/, {}, LATER);
  expect(screen.getAllByText('City').length).toBeGreaterThan(0);
  expect(screen.queryByText('Regional')).toBeNull();
  expect(localStorage.getItem('vexillographer:compare-with')).toBe('city');
}, 10_000);

it('keeps the first verdict when the larger set brings nothing closer', async () => {
  const doc = createFromLayout('bicolor', ['#CE1126', '#FFFFFF']);
  render(<VerdictStrip doc={doc} dry={false} />);
  await vi.waitFor(() => expect(getComparison().regional).toBe('ready'), LATER);
  setComparison({ held: doc });
  expect(currentVerdict(doc).fact).toBe('Very close to Indonesia and Monaco.');
  // The next flag gets the full answer, and so does one that a region matches better than any country.
  expect(currentVerdict({ ...doc }).fact).toMatch(/others\.$/);
  const redGold = createFromLayout('bicolor', ['#CE1126', '#FCD116']);
  setComparison({ held: redGold });
  expect(currentVerdict(redGold).fact).toMatch(/^Very close to Burgenland \(Austria\)/);
}, 10_000);

it('counts what it compares with', () => {
  const national = REFERENCE_COUNTS.national + REFERENCE_COUNTS.territory - UNMATCHABLE_COUNTS.national;
  expect(countsText(KINDS.national)).toBe(`Compared with ${national} national and territorial flags. 1 more is left out, because without its emblem it is only a plain field.`);
  expect(countsText(KINDS.city)).toMatch(/^Compared with \d+ city flags\. 3 more are left out, because without their emblems they are only a plain field\.$/);
  expect(countsText(KINDS.all)).toMatch(/^Compared with \d+ national and territorial, \d+ regional and \d+ city flags\. 27 more /);
});
