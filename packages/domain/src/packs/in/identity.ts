import { type IdentityPack, PLAIN_NUMBER } from '../../identity/pack';

/** People write these with spaces. */
const PLAIN = { ...PLAIN_NUMBER, ignores: ' ' } as const;

/** The offices write these numbers in their own ways. */
const PAPER = {
  ...PLAIN_NUMBER,
  pattern: '^(?=.*[A-Z0-9]).{2,40}$',
  keepsMarks: true,
  isByRegion: true,
  ends: true,
  issuer: null,
} as const;

const KEPT = { keptNumber: 'whole', keptCopy: 'yes', pattern: null, check: 'none' } as const;

export const IN_IDENTITY: IdentityPack = {
  companyNumbers: [
    {
      ...PLAIN,
      type: 'IN_PAN',
      signs: 10,
      name: { en: 'PAN' },
      pattern: '^[A-Z]{3}[PCHFATBLJG][A-Z][0-9]{4}[A-Z]$',
      format: { en: 'Ten characters, as in ABCCE1234F' },
      /* A firm of one person uses the person's own. */
      secretWhen: '^[A-Z]{3}P',
      printedOn: 'invoice',
      holders: {
        at: 3,
        kinds: {
          P: { en: 'One person' },
          C: { en: 'A company' },
          F: { en: 'A firm or an LLP' },
          H: { en: 'A Hindu undivided family' },
          A: { en: 'An association of persons' },
          B: { en: 'A body of individuals' },
          T: { en: 'A trust' },
          L: { en: 'A local authority' },
          J: { en: 'An artificial juridical person' },
          G: { en: 'The government' },
        },
      },
    },
    {
      ...PLAIN,
      type: 'IN_TAN',
      signs: 10,
      name: { en: 'TAN' },
      pattern: '^[A-Z]{4}[0-9]{5}[A-Z]$',
      format: { en: 'Four letters, five digits and a letter, as in PNEA12345B' },
    },
    {
      ...PLAIN,
      type: 'IN_CIN',
      signs: 21,
      name: { en: 'CIN' },
      pattern: '^[LU][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$',
      format: { en: '21 characters, as in U40106MH2015PTC123456' },
      printedOn: 'foot',
    },
    {
      ...PLAIN,
      type: 'IN_UDYAM',
      name: { en: 'Udyam' },
      pattern: '^UDYAM-[A-Z]{2}-[0-9]{2}-[0-9]{7}$',
      format: { en: 'As in UDYAM-MH-26-0123456' },
      printedOn: 'invoice',
    },
  ],
  registrations: [
    {
      ...PAPER,
      type: 'IN_SOLAR_VENDOR',
      name: { en: 'Vendor registration for home solar' },
      format: { en: 'As on the national portal for rooftop solar' },
    },
    {
      ...PAPER,
      type: 'IN_ELECTRICAL',
      name: { en: 'Electrical contractor licence' },
      format: { en: 'As on the licence of your state' },
      printedOn: 'foot',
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
  /* The national help for homes is paid only when the same person stands on all of them. */
  incentiveChecks: {
    samePapers: ['electricityBill', 'aadhaar', 'bankProof', 'ownershipProof'],
    asksAccountLink: true,
  },
};
