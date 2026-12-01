import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { AiMark } from './icons';

/**
 * Review finding #5: the previous AiMark had a path that clipped outside its own 0-32
 * viewBox. This renders the real markup and checks every coordinate-bearing number in it
 * stays within [0, 32] — not just eyeballing the SVG source — and that it no longer draws
 * the old organic petal/blob shapes (a <path> with curve commands) that read too close to
 * PC Optimum's own flower mark.
 */
describe('AiMark (review finding #5)', () => {
  it('keeps every shape fully inside its 0-32 viewBox', () => {
    const { container } = render(<AiMark />);
    const svg = container.querySelector('svg')!;
    expect(svg.getAttribute('viewBox')).toBe('0 0 32 32');

    const numbers = Array.from(svg.outerHTML.matchAll(/-?\d+(?:\.\d+)?/g)).map((m) => Number(m[0]));
    expect(numbers.length).toBeGreaterThan(0);
    for (const n of numbers) {
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThanOrEqual(32);
    }
  });

  it('is a geometric mark (rect/line/small spark path), not an organic petal/blob shape', () => {
    const { container } = render(<AiMark />);
    const svg = container.querySelector('svg')!;

    // The old mark was one big curved <path> (petals) plus two <circle> blobs. The new mark
    // has no circles at all, and its one <path> is a short straight-edged spark (8 points,
    // "L" commands only — no curve command).
    expect(svg.querySelectorAll('circle').length).toBe(0);
    expect(svg.querySelectorAll('rect').length).toBeGreaterThanOrEqual(2); // navy square + fridge body
    const path = svg.querySelector('path');
    expect(path).not.toBeNull();
    expect(path!.getAttribute('d')).not.toMatch(/[cCsSqQaA]/); // no curve/arc commands
  });
});
