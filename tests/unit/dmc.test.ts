import { describe, expect, it } from 'vitest';
import { DMC, DMC_SOURCE, dmcByCode } from '../../src/data/dmc';
import bracelet from '../../src/data/bracelet-pattern.json';

describe('DMC list', () => {
  it('has no duplicate codes', () => {
    const codes = DMC.map((colour) => colour.code.toUpperCase());
    expect(new Set(codes).size).toBe(codes.length);
  });

  it('gives every shade a code, an English name and an Arabic name', () => {
    for (const colour of DMC) {
      expect(colour.code.trim()).not.toBe('');
      expect(colour.name.trim()).not.toBe('');
      expect(/[\u0600-\u06FF]/.test(colour.nameAr)).toBe(true);
    }
  });

  it('uses a six-digit hex value for every shade', () => {
    for (const colour of DMC) expect(colour.hex).toMatch(/^#[0-9A-F]{6}$/);
  });

  it('records where the list came from and how it was verified', () => {
    expect(DMC_SOURCE.sourceA).toMatch(/^https:/);
    expect(DMC_SOURCE.sourceB).toMatch(/^https:/);
    expect(DMC_SOURCE.retrieved).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(DMC_SOURCE.rule.length).toBeGreaterThan(20);
  });

  it('looks a shade up by code, ignoring case and spaces', () => {
    expect(dmcByCode(' 347 ')?.name).toBe('Salmon Very Dark');
    expect(dmcByCode('b5200')?.nameAr).toBe('أبيض ثلجي');
    expect(dmcByCode('9999')).toBeUndefined();
  });

  it('matches the codes the shipped bracelet demo actually uses', () => {
    for (const entry of bracelet.palette) {
      const verified = dmcByCode(entry.code);
      expect(verified, `demo palette code ${entry.code} must be verified`).toBeDefined();
      expect(entry.hex.toUpperCase()).toBe(verified!.hex);
      expect(entry.name).toBe(verified!.nameAr);
    }
  });
});
