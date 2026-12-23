import { describe, expect, it } from 'vitest';
import {
  inLanguage,
  packLabel,
  uiLanguageOfTag,
  uiLanguageOrSource,
} from '../../src/format/languages';
import { formatMoney } from '../../src/format/money';
import { IN_FORMATS } from '../../src/format/pack';

describe('packLabel — the one fallback', () => {
  it('reads the reader’s language where the pack authored it', () => {
    expect(packLabel({ en: 'Subsidy claimed', mr: 'अनुदान' }, 'mr')).toBe('अनुदान');
  });

  it('falls back to English where it did not — never a bare key, never a blank', () => {
    const label = packLabel({ en: 'Subsidy claimed' }, 'hi');
    expect(label).toBe('Subsidy claimed');
    expect(label).not.toBe('');
  });

  it('is the same fallback for any per-language value, a document body included', () => {
    const body = { en: { blocks: 1 }, mr: { blocks: 2 } };
    expect(inLanguage(body, 'mr')).toEqual({ blocks: 2 });
    expect(inLanguage(body, 'hi')).toEqual({ blocks: 1 });
  });
});

describe('uiLanguageOrSource — a language this build does not know', () => {
  it('keeps a language in the set', () => {
    expect(uiLanguageOrSource('mr')).toBe('mr');
    expect(uiLanguageOrSource('en')).toBe('en');
  });

  it('reads a language a newer server added as the source language, never a crash', () => {
    expect(uiLanguageOrSource('ta')).toBe('en');
  });

  it('reads an empty or oddly cased value as the source language — the set is exact', () => {
    expect(uiLanguageOrSource('')).toBe('en');
    expect(uiLanguageOrSource('HI')).toBe('en');
  });
});

describe('uiLanguageOfTag — a device, browser or header tag read as a language of the set', () => {
  it.each([
    ['hi', 'hi'],
    ['hi-IN', 'hi'],
    ['hi_IN', 'hi'],
    ['HI-in', 'hi'],
    [' mr-IN', 'mr'],
    ['en-GB', 'en'],
  ] as const)('reads %j as %s, by its primary subtag', (tag, language) => {
    expect(uiLanguageOfTag(tag)).toBe(language);
  });

  it.each([['ta'], ['ta-IN'], ['hindi'], [''], [undefined]] as const)(
    'answers null for %j — not offered is never English',
    (tag) => {
      expect(uiLanguageOfTag(tag)).toBeNull();
    },
  );
});

describe('money renders identically in every IN language', () => {
  it('uses ₹ with lakh/crore grouping', () => {
    expect(formatMoney(IN_FORMATS, 452471)).toBe('₹4,52,471');
  });

  it('takes no language argument at all — that is what makes the rule hold by construction', () => {
    expect(formatMoney.length).toBe(3);
    expect(formatMoney(IN_FORMATS, 452471, { digits: 0 })).toBe('₹4,52,471');
  });

  it('renders Latin digits, never Devanagari numerals, in any locale', () => {
    expect(formatMoney(IN_FORMATS, 452471)).toMatch(/^₹[0-9,]+$/);
  });
});
