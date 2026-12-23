import { describe, expect, it } from 'vitest';
import {
  CAD_PLAN_MAX_BYTES,
  FILE_MAX_BYTES,
  FILE_SUBJECT_KINDS,
  FILE_SUBJECT_RULES,
  type FileSubjectRule,
  judgeFileDeclaration,
  mayReadFile,
  mayUploadFile,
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

  it('the logo takes up to 2 MB', () => {
    const logo = FILE_SUBJECT_RULES.tenant;
    expect(judgeFileDeclaration(logo, 'image/png', 2_000_000)).toBe('accepted');
    expect(judgeFileDeclaration(logo, 'image/jpeg', 2_000_000)).toBe('accepted');
    expect(judgeFileDeclaration(logo, 'image/png', 2_000_001)).toBe('too-large');
  });

  it.each([
    ['image/vnd.dwg', 20_000_000, 'accepted'],
    ['image/vnd.dwg', 20_000_001, 'too-large'],
    ['image/vnd.dxf', 20_000_000, 'accepted'],
    ['image/vnd.dxf', 20_000_001, 'too-large'],
    ['image/jpeg', 2_000_000, 'accepted'],
    ['image/jpeg', 2_000_001, 'too-large'],
    ['application/json', 2_000_000, 'accepted'],
    ['application/json', 2_000_001, 'too-large'],
    ['application/pdf', 10, 'type-not-taken'],
  ] as const)('a design takes a %s of %i bytes: %s', (type, byteSize, verdict) => {
    expect(judgeFileDeclaration(FILE_SUBJECT_RULES.design, type, byteSize)).toBe(verdict);
  });

  it('a CAD plan is the one type past the ceiling, and only up to its own', () => {
    expect(CAD_PLAN_MAX_BYTES).toBe(20_000_000);
    expect(judgeFileDeclaration(pngOnly, 'image/png', 101)).toBe('too-large');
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

const NO_SUBJECT = { isCaller: false, allows: false } as const;

describe('mayUploadFile / mayReadFile — the kind names the capability', () => {
  it.each([
    [['epc_owner'], true],
    [['sales_executive'], false],
    [['sales_executive', 'epc_owner'], true],
    [[], false],
  ] as const)('%j may upload the logo: %s', (roles, allowed) => {
    expect(
      mayUploadFile(roles, FILE_SUBJECT_RULES.tenant, { isCaller: false, allows: false }),
    ).toBe(allowed);
  });

  it.each([
    [['epc_owner'], true, true],
    [['operations'], true, true],
    [['finance'], false, true],
    [['finance', 'operations'], true, true],
    [['sales_executive'], false, false],
    [[], false, false],
  ] as const)('%j may upload a price list: %s, and read one: %s', (roles, upload, read) => {
    expect(
      mayUploadFile(roles, FILE_SUBJECT_RULES.catalog, { isCaller: false, allows: false }),
    ).toBe(upload);
    expect(mayReadFile(roles, FILE_SUBJECT_RULES.catalog, NO_SUBJECT)).toBe(read);
  });

  it.each([
    [['field_technician'], true, true],
    [['epc_owner'], true, true],
    [[], true, true],
    [['epc_owner'], false, false],
    [['field_technician'], false, false],
    [[], false, false],
  ] as const)(
    "a user_account file is stored only against the caller's own id: %j, theirs %s → %s",
    (roles, own, allowed) => {
      expect(
        mayUploadFile(roles, FILE_SUBJECT_RULES.user_account, { isCaller: own, allows: false }),
      ).toBe(allowed);
    },
  );

  it('a capability kind ignores whose subject it is', () => {
    expect(
      mayUploadFile(['sales_executive'], FILE_SUBJECT_RULES.tenant, {
        isCaller: true,
        allows: false,
      }),
    ).toBe(false);
    expect(
      mayUploadFile(['epc_owner'], FILE_SUBJECT_RULES.tenant, { isCaller: true, allows: false }),
    ).toBe(true);
  });

  it('a profile photo is read by any member and takes a 2 MB png or jpeg', () => {
    const photo = FILE_SUBJECT_RULES.user_account;
    expect(mayReadFile(['field_technician'], photo, NO_SUBJECT)).toBe(true);
    expect(judgeFileDeclaration(photo, 'image/jpeg', 2_000_000)).toBe('accepted');
    expect(judgeFileDeclaration(photo, 'image/png', 2_000_001)).toBe('too-large');
    expect(judgeFileDeclaration(photo, 'text/csv', 10)).toBe('type-not-taken');
  });

  it('a member-readable kind is readable by any role and by none', () => {
    expect(mayReadFile(['field_technician'], pngOnly, NO_SUBJECT)).toBe(true);
    expect(mayReadFile([], pngOnly, NO_SUBJECT)).toBe(true);
  });

  it('a capability-readable kind is readable only with that capability', () => {
    const restricted: FileSubjectRule = { ...pngOnly, read: 'onboarding.manage_tenant_settings' };
    expect(mayReadFile(['epc_owner'], restricted, NO_SUBJECT)).toBe(true);
    expect(mayReadFile(['sales_executive'], restricted, NO_SUBJECT)).toBe(false);
  });
});

describe("a subject kind takes its own module's answer", () => {
  it.each([
    ['lead', true, true],
    ['lead', false, false],
    ['project', true, true],
    ['project', false, false],
  ] as const)('%s: the module allows %s → upload and read %s', (kind, allows, expected) => {
    const subject = { isCaller: false, allows };
    expect(mayUploadFile(['epc_owner'], FILE_SUBJECT_RULES[kind], subject)).toBe(expected);
    expect(mayReadFile(['epc_owner'], FILE_SUBJECT_RULES[kind], subject)).toBe(expected);
  });

  it('a project takes a photo or a PDF, never a spreadsheet', () => {
    const rule = FILE_SUBJECT_RULES.project;
    expect(judgeFileDeclaration(rule, 'image/jpeg', 2_000_000)).toBe('accepted');
    expect(judgeFileDeclaration(rule, 'application/pdf', 1)).toBe('accepted');
    expect(judgeFileDeclaration(rule, 'text/csv', 1)).toBe('type-not-taken');
  });
});
