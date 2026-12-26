import { useEffect, useState, type ComponentType } from 'react';
import ui from './ui.module.css';

export type Later<P> = ComponentType<P> & {
  /** Fetch the code now, so that it is there when it is needed. */
  preload(): void;
};

export interface LaterOptions {
  /** Shown until the code is there. Nothing by default. */
  waiting?: string;
  /** Called when the code cannot be fetched. Without it, a sentence takes the component's place. */
  onFail?: () => void;
}

export const LOST = 'This part could not be loaded. Check your connection, then reload the page. Your flag is kept in the address.';

/**
 * A component whose code is fetched when it is first shown or preloaded. Unlike React.lazy it shows at once
 * when it is already here, and a failed download leaves the rest of the page standing.
 */
export function later<P extends object>(load: () => Promise<ComponentType<P>>, { waiting, onFail }: LaterOptions = {}): Later<P> {
  let ready: ComponentType<P> | undefined;
  let pending: Promise<void> | undefined;
  const start = () =>
    (pending ??= load().then(
      (component) => {
        ready = component;
      },
      (error: unknown) => {
        pending = undefined;
        throw error;
      },
    ));
  function Later(props: P) {
    const [state, setState] = useState<'waiting' | 'ready' | 'failed'>(ready ? 'ready' : 'waiting');
    useEffect(() => {
      if (state !== 'waiting') return;
      let current = true;
      start().then(
        () => current && setState('ready'),
        () => {
          if (!current) return;
          setState('failed');
          onFail?.();
        },
      );
      return () => {
        current = false;
      };
    }, [state]);
    const Component = ready;
    if (Component) return <Component {...props} />;
    if (state === 'failed') return onFail ? null : <p role="alert" className={ui.waiting}>{LOST}</p>;
    return waiting ? <p className={ui.waiting}>{waiting}</p> : null;
  }
  return Object.assign(Later, { preload: () => void start().catch(() => {}) });
}

/** Run once the browser has nothing better to do. */
export function whenIdle(then: () => void): void {
  if ('requestIdleCallback' in window) window.requestIdleCallback(then, { timeout: 5000 });
  else setTimeout(then, 1500);
}
