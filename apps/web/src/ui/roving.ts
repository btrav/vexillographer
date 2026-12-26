import type { KeyboardEvent } from 'react';

/**
 * Arrow keys for a group of buttons that is a single tab stop. Put this on the container's
 * onKeyDown, and give the current button tabIndex 0 and the others -1. Up and down go to the
 * nearest button in the next row, wherever the layout happens to wrap.
 */
export function onRovingKeys(e: KeyboardEvent<HTMLElement>): void {
  const items = [...e.currentTarget.querySelectorAll<HTMLElement>('button[tabindex]:not(:disabled)')];
  const at = items.indexOf(e.target as HTMLElement);
  if (at < 0) return;
  let to: HTMLElement | undefined;
  if (e.key === 'ArrowRight') to = items[at + 1];
  else if (e.key === 'ArrowLeft') to = items[at - 1];
  else if (e.key === 'Home') to = items[0];
  else if (e.key === 'End') to = items.at(-1);
  else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    const from = items[at]!.getBoundingClientRect();
    const sign = e.key === 'ArrowDown' ? 1 : -1;
    const distance = (el: HTMLElement) => {
      const r = el.getBoundingClientRect();
      const dy = (r.top - from.top) * sign;
      return dy < 4 ? Infinity : dy * 1000 + Math.abs(r.left - from.left);
    };
    for (const el of items) if (distance(el) < (to ? distance(to) : Infinity)) to = el;
  } else return;
  e.preventDefault();
  to?.focus();
}
