import type { IdentityPack } from '../../identity/pack';

const PLAIN = {
  ignores: '',
  check: 'none',
  usual: null,
  shape: null,
  keepsMarks: false,
  secretWhen: null,
} as const;

const KEPT = { keptNumber: 'whole', keptCopy: 'yes', pattern: null, check: 'none' } as const;

export const DE_IDENTITY: IdentityPack = {
  companyNumbers: [
    {
      ...PLAIN,
      type: 'DE_REGISTER',
      name: { en: 'Handelsregister' },
      pattern: '^.*HR[AB][0-9]{1,6}[A-Z]{0,3}$',
      format: { en: 'The court and the number, as in Köln HRB 12345' },
      keepsMarks: true,
    },
    {
      ...PLAIN,
      type: 'DE_WID',
      name: { en: 'W-IdNr.' },
      pattern: '^DE[0-9]{14}$',
      format: { en: 'DE, nine digits, a hyphen and five digits, as in DE123456788-00001' },
      ignores: '-',
      shape: '###########-#####',
      check: 'mod11And10Head',
    },
  ],
  /* No paper of a person is needed to put a system on a home. */
  personalPapers: [
    { ...KEPT, type: 'electricityBill', name: { en: 'Electricity bill' }, isUsual: true },
    { ...KEPT, type: 'authority', name: { en: 'Letter of authority' }, isUsual: true },
    {
      ...KEPT,
      type: 'ownershipProof',
      name: { en: 'Land register page or consent of the owner' },
      isUsual: false,
    },
  ],
};
