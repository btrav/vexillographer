// @vitest-environment jsdom
import { createFromLayout, REFERENCE_FLAGS } from '@vexillographer/flag-core';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { SimilarPanel, VerdictStrip } from '.';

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
  await screen.findByText('Romania');
  expect(screen.getAllByText('Twin')).toHaveLength(2);
  expect(screen.getAllByRole('listitem')).toHaveLength(6);
  screen.getByText(`Compared with ${REFERENCE_FLAGS.length} national and territorial flags`, { exact: false });
});
