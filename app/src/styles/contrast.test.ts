import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Review finding #4: --color-danger (#e01b14, aka --color-brand) on the shared .badge
 * background (--color-surface-raised, #f3eeee) measures 4.21:1 — below the 4.5:1 WCAG AA
 * threshold for small/bold text. Fixed by giving .badge-danger its own white
 * (--color-surface) background instead, which measures 4.85:1 — see global.css's
 * .badge-danger rule and ASSUMPTIONS.md's "App shell restyle" section for the recorded
 * ratios. These tests compute the ratio from the real token values (not a hard-coded
 * number) so a future token change that silently reintroduces the failure is caught.
 */
function relLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  const channels = [0, 2, 4].map((i) => parseInt(clean.slice(i, i + 2), 16) / 255);
  const lin = (v: number) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const [r, g, b] = channels.map(lin);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(hexA: string, hexB: string): number {
  const [lighter, darker] = [relLuminance(hexA), relLuminance(hexB)].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
}

function readHexToken(css: string, tokenName: string): string {
  const match = css.match(new RegExp(`${tokenName}:\\s*(#[0-9a-fA-F]{6})`));
  if (!match) throw new Error(`Token ${tokenName} not found as a literal hex value in tokens.css`);
  return match[1];
}

const tokensCss = readFileSync(join(__dirname, 'tokens.css'), 'utf-8');
const globalCss = readFileSync(join(__dirname, 'global.css'), 'utf-8');

describe('badge-danger contrast (review finding #4)', () => {
  it('documents the failing ratio that motivated the fix: danger-red on the shared chip background is 4.21:1', () => {
    const danger = readHexToken(tokensCss, '--color-brand'); // --color-danger: var(--color-brand)
    const surfaceRaised = readHexToken(tokensCss, '--color-surface-raised');
    expect(Math.round(contrastRatio(danger, surfaceRaised) * 100) / 100).toBeCloseTo(4.21, 1);
  });

  it('danger-red on white (--color-surface) meets WCAG AA (>= 4.5:1)', () => {
    const danger = readHexToken(tokensCss, '--color-brand');
    const surface = readHexToken(tokensCss, '--color-surface');
    expect(contrastRatio(danger, surface)).toBeGreaterThanOrEqual(4.5);
  });

  it('.badge-danger sets its own --color-surface background, not the shared .badge --color-surface-raised one', () => {
    const match = globalCss.match(/\.badge-danger\s*\{([^}]*)\}/);
    expect(match).not.toBeNull();
    expect(match![1]).toMatch(/background:\s*var\(--color-surface\)\s*;/);
  });
});
