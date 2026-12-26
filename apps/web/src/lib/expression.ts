/**
 * Evaluate what people type into a numeric field: "0.2", "1/3", "(2 + 1) / 8", "25%".
 * Returns null for anything that is not a finite number.
 */
export function parseExpression(text: string): number | null {
  const s = text.replace(/\s+/g, '').replace(/[×x]/g, '*').replace(/÷/g, '/').replace(/[−–]/g, '-');
  let i = 0;

  const sum = (): number => {
    let v = product();
    while (s[i] === '+' || s[i] === '-') v = s[i++] === '+' ? v + product() : v - product();
    return v;
  };
  const product = (): number => {
    let v = factor();
    while (s[i] === '*' || s[i] === '/') v = s[i++] === '*' ? v * factor() : v / factor();
    return v;
  };
  const factor = (): number => {
    if (s[i] === '-') {
      i++;
      return -factor();
    }
    let v: number;
    if (s[i] === '(') {
      i++;
      v = sum();
      if (s[i++] !== ')') return NaN;
    } else {
      const digits = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(i))?.[0];
      if (!digits) return NaN;
      i += digits.length;
      v = Number(digits);
    }
    if (s[i] === '%') {
      i++;
      v /= 100;
    }
    return v;
  };

  if (/\d\s+[\d.]/.test(text) || s.length > 60) return null;
  const value = sum();
  return i === s.length && Number.isFinite(value) ? value : null;
}

/** Shortest honest way to show a stored number: 0.2 as "0.2", 0.33333 as "1/3". */
export function formatNumber(value: number): string {
  const decimal = String(Math.round(value * 1000) / 1000);
  if (Math.abs(Number(decimal) - value) < 1e-9) return decimal;
  for (let d = 3; d <= 24; d++) {
    const n = Math.round(value * d);
    if (n !== 0 && Math.abs(n / d - value) < 1e-6) return `${n}/${d}`;
  }
  return decimal;
}
