import { describe, expect, it } from 'vitest';
import type { Certification, CertificationSchemesPack } from '../../src/certification/pack';
import { IN_CERTIFICATION_SCHEMES } from '../../src/certification/pack';
import {
  badgedSchemes,
  certificationScheme,
  certificationVerdict,
  holdsScheme,
  schemeBinds,
  undeclaredSchemes,
} from '../../src/certification/schemes';

/** A market that requires no scheme — permitted content, never a missing key. */
const NO_SCHEMES: CertificationSchemesPack = {
  schemes: [],
  standards: { family: 'EN', additional: [] },
};

const ALMM_LISTED: Certification = { scheme: 'ALMM', reference: 'MNRE/ALMM/I/2026/0412' };
const DCR_COMPLIANT: Certification = { scheme: 'DCR', reference: null };

describe('certificationScheme — the open-set validation', () => {
  it('reads back a scheme the market declares', () => {
    expect(certificationScheme(IN_CERTIFICATION_SCHEMES, 'ALMM')?.scheme).toBe('ALMM');
  });

  it('refuses a scheme the market does not declare', () => {
    expect(certificationScheme(IN_CERTIFICATION_SCHEMES, 'MCS')).toBeNull();
    expect(certificationScheme(NO_SCHEMES, 'DCR')).toBeNull();
  });
});

describe('badgedSchemes — what a picker badges', () => {
  it('badges both IN schemes', () => {
    expect(badgedSchemes(IN_CERTIFICATION_SCHEMES)).toEqual(['ALMM', 'DCR']);
  });

  it('badges nothing where the market declares no scheme — no chrome, never an error', () => {
    expect(badgedSchemes(NO_SCHEMES)).toEqual([]);
  });
});

describe('holdsScheme — presence is the claim, absence fails closed', () => {
  it('reads an item certified under the scheme', () => {
    expect(holdsScheme([ALMM_LISTED, DCR_COMPLIANT], 'DCR')).toBe(true);
  });

  it('fails an item whose evidence nobody recorded, rather than passing it', () => {
    expect(holdsScheme([ALMM_LISTED], 'DCR')).toBe(false);
    expect(holdsScheme([], 'DCR')).toBe(false);
  });
});

describe('undeclaredSchemes — the guard against a rule that gates on nothing', () => {
  it('passes a rule naming only declared schemes', () => {
    expect(undeclaredSchemes(IN_CERTIFICATION_SCHEMES, ['DCR', 'ALMM'])).toEqual([]);
  });

  it('names every required scheme the market never declared', () => {
    expect(undeclaredSchemes(IN_CERTIFICATION_SCHEMES, ['DCR', 'dcr', 'MCS'])).toEqual([
      'dcr',
      'MCS',
    ]);
  });

  it('names them all where the market declares no scheme at all', () => {
    expect(undeclaredSchemes(NO_SCHEMES, ['DCR'])).toEqual(['DCR']);
  });

  it('requires nothing of a rule that requires nothing', () => {
    expect(undeclaredSchemes(NO_SCHEMES, [])).toEqual([]);
  });
});

describe('certificationVerdict — whether one claim may be held under a market', () => {
  it.each([
    ['a listed ALMM entry', { scheme: 'ALMM', reference: 'MNRE/ALMM/I/2026/0412' }, 'held'],
    ['a DCR flag', { scheme: 'DCR', reference: null }, 'held'],
    ['ALMM with no list reference', { scheme: 'ALMM', reference: null }, 'reference_missing'],
    [
      'DCR carrying a reference it has no list for',
      { scheme: 'DCR', reference: 'x' },
      'reference_unexpected',
    ],
    ['a scheme no market declares', { scheme: 'UL', reference: null }, 'undeclared'],
    ['a scheme spelled in another case', { scheme: 'almm', reference: 'x' }, 'undeclared'],
  ] as const)('%s → %s', (_what, claim, expected) => {
    expect(certificationVerdict(IN_CERTIFICATION_SCHEMES, claim)).toBe(expected);
  });

  it('a market declaring no scheme holds no claim', () => {
    const none = { schemes: [], standards: IN_CERTIFICATION_SCHEMES.standards };
    expect(certificationVerdict(none, { scheme: 'DCR', reference: null })).toBe('undeclared');
  });
});

describe('schemeBinds — which component categories a scheme applies to', () => {
  it.each([
    ['DCR', 'panel', true],
    ['DCR', 'inverter', false],
    ['DCR', 'cable', false],
    ['DCR', 'electrical', false],
    ['DCR', 'structure', false],
    ['DCR', 'battery', false],
    ['ALMM', 'panel', true],
    ['ALMM', 'inverter', false],
  ] as const)('%s on a %s line: %s', (scheme, category, binds) => {
    expect(schemeBinds(IN_CERTIFICATION_SCHEMES, scheme, category)).toBe(binds);
  });

  it('a scheme the market never declared binds nothing', () => {
    expect(schemeBinds(IN_CERTIFICATION_SCHEMES, 'UL', 'panel')).toBe(false);
  });

  it('a scheme stored before bindings existed binds every category: the gate fails closed', () => {
    const unbound: CertificationSchemesPack = {
      ...IN_CERTIFICATION_SCHEMES,
      schemes: [{ scheme: 'DCR', evidence: 'flag', binds: null }],
    };
    expect(schemeBinds(unbound, 'DCR', 'inverter')).toBe(true);
  });
});
