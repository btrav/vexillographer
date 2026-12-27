import { useEffect, useSyncExternalStore, type DependencyList, type RefObject } from 'react';

const QUERY = '(prefers-color-scheme: dark)';
const subscribe = (onChange: () => void) => {
  const media = window.matchMedia(QUERY);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
};

/** Changes when the colors of the page do. */
export const useDark = (): boolean => useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches, () => false);

/** A length from the style sheet, so that drawings and styles agree on it. 0 if it is not set. */
export const pixels = (element: Element, property: string): number => parseFloat(getComputedStyle(element).getPropertyValue(property)) || 0;

/** Draw to the canvas now, and again when its size, the colors of the page or `inputs` change. */
export function useStill(ref: RefObject<HTMLCanvasElement | null>, draw: (canvas: HTMLCanvasElement) => void, inputs: DependencyList): void {
  const dark = useDark();
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    // The first report comes at once, with the size the canvas has now.
    const observer = new ResizeObserver(() => draw(canvas));
    observer.observe(canvas);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dark, ...inputs]);
}
