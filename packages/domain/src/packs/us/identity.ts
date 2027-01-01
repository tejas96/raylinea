import type { IdentityPack } from '../../identity/pack';

/** The states write their own numbers in their own ways, so any text with a letter or a digit is taken. */
const ANY = {
  pattern: '^(?=.*[A-Z0-9]).{2,40}$',
  ignores: '',
  check: 'none',
  usual: null,
  shape: null,
  keepsMarks: true,
  secretWhen: null,
} as const;

const KEPT = { keptNumber: 'whole', keptCopy: 'yes', pattern: null, check: 'none' } as const;

export const US_IDENTITY: IdentityPack = {
  companyNumbers: [
    {
      ...ANY,
      type: 'US_SELLER_PERMIT',
      name: { en: "Seller's permit" },
      format: { en: 'As on the permit of your state' },
    },
    {
      ...ANY,
      type: 'US_LICENSE',
      name: { en: 'Contractor license' },
      format: { en: 'As on the license of your state' },
    },
  ],
  /* A social security number is the lender's to ask for. We keep none. */
  personalPapers: [
    { ...KEPT, type: 'electricityBill', name: { en: 'Utility bill' }, isUsual: true },
    { ...KEPT, type: 'ownershipProof', name: { en: 'Proof of ownership' }, isUsual: false },
    { ...KEPT, type: 'ownersGroupLetter', name: { en: 'HOA approval letter' }, isUsual: false },
  ],
};
