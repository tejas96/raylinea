import { describe, expect, it } from 'vitest';
import { IN_CERTIFICATION_SCHEMES } from '../../src/certification/pack';
import { badgedSchemesOf, declaredSchemesOf } from '../../src/certification/pack-schema';
import { badgedSchemes, undeclaredSchemes } from '../../src/certification/schemes';
import { IN_PACK } from '../../src/market/pack';
import { requiredSubsidySchemes } from '../../src/subsidy/path';

describe('IN_CERTIFICATION_SCHEMES — the two IN schemes', () => {
  it('declares exactly ALMM and DCR, in that order', () => {
    expect(badgedSchemes(IN_CERTIFICATION_SCHEMES)).toEqual(['ALMM', 'DCR']);
  });

  /** An ALMM entry references the MNRE list; a DCR entry is the flag the subsidy path gates on. */
  it.each([
    ['ALMM', 'list_reference'],
    ['DCR', 'flag'],
  ] as const)('collects %s evidence as a %s', (scheme, evidence) => {
    expect(IN_CERTIFICATION_SCHEMES.schemes.find((s) => s.scheme === scheme)?.evidence).toBe(
      evidence,
    );
  });
});

describe('the IN standards labels', () => {
  it('names the IS/IEC family on every electrical document, with CEA where drawings demand it', () => {
    expect(IN_CERTIFICATION_SCHEMES.standards).toEqual({
      family: 'IS/IEC',
      additional: ['CEA'],
    });
  });
});

/**
 * The tie between the two keys. A subsidy rule naming a scheme the market never declared gates
 * on nothing and passes every non-conforming component silently — the one outcome the rule
 * forbids, and the failure mode a rename would produce. No type can hold an open set,
 * so this test is the mechanism.
 */
describe('every scheme the IN subsidy path requires is a scheme IN declares', () => {
  it('leaves no required scheme undeclared', () => {
    expect(
      undeclaredSchemes(IN_PACK.certificationSchemes, requiredSubsidySchemes(IN_PACK.subsidy)),
    ).toEqual([]);
  });
});

describe('badgedSchemesOf — the schemes a list badges, off the wire', () => {
  it.each<[string, unknown, readonly string[] | null]>([
    ['the IN pack', IN_CERTIFICATION_SCHEMES, ['ALMM', 'DCR']],
    ['a pack declaring none', { ...IN_CERTIFICATION_SCHEMES, schemes: [] }, []],
    ['a value that is not the key', { schemes: 'ALMM' }, null],
    ['nothing', undefined, null],
  ])('reads %s', (_case, value, schemes) => {
    expect(badgedSchemesOf(value)).toEqual(schemes);
  });
});

describe('declaredSchemesOf — the schemes a form collects, with their evidence', () => {
  it.each<[string, unknown, unknown]>([
    ['the IN pack', IN_CERTIFICATION_SCHEMES, IN_CERTIFICATION_SCHEMES.schemes],
    ['a pack declaring none', { ...IN_CERTIFICATION_SCHEMES, schemes: [] }, []],
    ['a value that is not the key', { schemes: 'ALMM' }, null],
  ])('reads %s', (_case, value, schemes) => {
    expect(declaredSchemesOf(value)).toEqual(schemes);
  });
});
