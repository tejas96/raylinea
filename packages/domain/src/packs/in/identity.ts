import type { IdentityPack } from '../../identity/pack';

const PLAIN = {
  ignores: ' ',
  check: 'none',
  usual: null,
  shape: null,
  keepsMarks: false,
  secretWhen: null,
} as const;

const KEPT = { keptNumber: 'whole', keptCopy: 'yes', pattern: null, check: 'none' } as const;

export const IN_IDENTITY: IdentityPack = {
  companyNumbers: [
    {
      ...PLAIN,
      type: 'IN_PAN',
      name: { en: 'PAN' },
      pattern: '^[A-Z]{3}[PCHFATBLJG][A-Z][0-9]{4}[A-Z]$',
      format: { en: 'Ten characters, as in ABCCE1234F' },
      /* A firm of one person uses the person's own. */
      secretWhen: '^[A-Z]{3}P',
    },
    {
      ...PLAIN,
      type: 'IN_TAN',
      name: { en: 'TAN' },
      pattern: '^[A-Z]{4}[0-9]{5}[A-Z]$',
      format: { en: 'Four letters, five digits and a letter, as in PNEA12345B' },
    },
    {
      ...PLAIN,
      type: 'IN_CIN',
      name: { en: 'CIN' },
      pattern: '^[LU][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$',
      format: { en: '21 characters, as in U40106MH2015PTC123456' },
    },
    {
      ...PLAIN,
      type: 'IN_UDYAM',
      name: { en: 'Udyam' },
      pattern: '^UDYAM-[A-Z]{2}-[0-9]{2}-[0-9]{7}$',
      format: { en: 'As in UDYAM-MH-26-0123456' },
    },
  ],
  personalPapers: [
    { ...KEPT, type: 'electricityBill', name: { en: 'Electricity bill' }, isUsual: true },
    { ...KEPT, type: 'ownershipProof', name: { en: 'Proof of ownership' }, isUsual: true },
    {
      ...KEPT,
      type: 'bankProof',
      name: { en: 'Cancelled cheque or passbook' },
      isUsual: true,
      keptNumber: 'hidden',
    },
    {
      type: 'aadhaar',
      name: { en: 'Aadhaar' },
      isUsual: true,
      keptNumber: 'lastFour',
      keptCopy: 'masked',
      pattern: '^[2-9][0-9]{11}$',
      check: 'verhoeff',
    },
    {
      type: 'panCard',
      name: { en: 'PAN card' },
      isUsual: false,
      keptNumber: 'hidden',
      keptCopy: 'yes',
      pattern: '^[A-Z]{3}[PCHFATBLJG][A-Z][0-9]{4}[A-Z]$',
      check: 'none',
    },
    {
      ...KEPT,
      type: 'otherPhotoId',
      name: { en: 'Voter card, driving licence or passport' },
      isUsual: false,
      keptNumber: 'hidden',
    },
  ],
};
