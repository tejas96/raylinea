import { type IdentityPack, NO_INCENTIVE_CHECKS, PLAIN_NUMBER } from '../../identity/pack';

/** The states write their own numbers in their own ways, so any text with a letter or a digit is taken. */
const ANY = {
  ...PLAIN_NUMBER,
  pattern: '^(?=.*[A-Z0-9]).{2,40}$',
  keepsMarks: true,
  isByRegion: true,
  issuer: null,
} as const;

const KEPT = { keptNumber: 'whole', keptCopy: 'yes', pattern: null, check: 'none' } as const;

export const US_IDENTITY: IdentityPack = {
  companyNumbers: [],
  registrations: [
    {
      ...ANY,
      type: 'US_LICENSE',
      name: { en: 'Contractor license' },
      format: { en: 'As on the license of the state' },
      ends: true,
      printedOn: 'foot',
    },
    {
      ...ANY,
      type: 'US_ELECTRICAL',
      name: { en: 'Electrical license' },
      format: { en: 'As on the license of the state' },
      ends: true,
      printedOn: 'foot',
    },
    {
      ...ANY,
      type: 'US_SELLER_PERMIT',
      name: { en: "Seller's permit" },
      format: { en: 'As on the permit of the state' },
      ends: false,
    },
  ],
  /* A social security number is the lender's to ask for. We keep none. */
  personalPapers: [
    { ...KEPT, type: 'electricityBill', name: { en: 'Utility bill' }, isUsual: true },
    { ...KEPT, type: 'ownershipProof', name: { en: 'Proof of ownership' }, isUsual: false },
    { ...KEPT, type: 'ownersGroupLetter', name: { en: 'HOA approval letter' }, isUsual: false },
  ],
  incentiveChecks: NO_INCENTIVE_CHECKS,
};
