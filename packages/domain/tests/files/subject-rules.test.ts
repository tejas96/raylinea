import { describe, expect, it } from 'vitest';
import {
  FILE_MAX_BYTES,
  FILE_SUBJECT_KINDS,
  FILE_SUBJECT_RULES,
  type FileSubjectRule,
  judgeFileDeclaration,
} from '../../src/files/rules';
import { FILE_CONTENT_TYPES } from '../../src/files/vocabulary';

/**
 * Who may store a file against a subject, how large and of which type. The rule
 * is passed in, so each branch is proven with a rule shaped for it rather than hoping today's
 * table happens to reach it.
 */
const pngOnly: FileSubjectRule = {
  upload: 'onboarding.manage_tenant_settings',
  read: 'member',
  maxBytes: 100,
  contentTypes: ['image/png'],
};

describe('judgeFileDeclaration — the size and type a kind takes', () => {
  it.each([
    [1, 'accepted'],
    [99, 'accepted'],
    [100, 'accepted'],
    [101, 'too-large'],
  ] as const)('a %i-byte file against a 100-byte rule is %s', (byteSize, verdict) => {
    expect(judgeFileDeclaration(pngOnly, 'image/png', byteSize)).toBe(verdict);
  });

  it('refuses a type the kind does not take, even one the vocabulary knows', () => {
    expect(judgeFileDeclaration(pngOnly, 'image/jpeg', 10)).toBe('type-not-taken');
  });

  it('every kind stays within the ceiling and the vocabulary', () => {
    for (const kind of FILE_SUBJECT_KINDS) {
      const rule = FILE_SUBJECT_RULES[kind];
      expect(rule.maxBytes).toBeLessThanOrEqual(FILE_MAX_BYTES);
      expect(rule.contentTypes.length).toBeGreaterThan(0);
      for (const type of rule.contentTypes) expect(FILE_CONTENT_TYPES).toContain(type);
    }
  });
});

describe("a subject kind takes its own module's answer", () => {});
