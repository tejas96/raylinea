import { type IdentityPack, NO_INCENTIVE_CHECKS, PLAIN_NUMBER } from '../../identity/pack';

/** A number whose form nobody told us: any short text, in any script, kept as it was typed. */
export const ANY_NUMBER = {
  ...PLAIN_NUMBER,
  isWord: true,
  pattern: '^\\S.{0,38}\\S$',
  format: { en: 'As it stands on your papers' },
  keepsMarks: true,
} as const;

export const ZZ_IDENTITY: IdentityPack = {
  companyNumbers: [
    {
      ...ANY_NUMBER,
      type: 'ZZ_COMPANY_NUMBER',
      name: { en: 'Company number' },
      printedOn: 'foot',
    },
  ],
  registrations: [
    {
      ...ANY_NUMBER,
      type: 'ZZ_LICENSE',
      name: { en: 'Licence' },
      isByRegion: false,
      ends: true,
      issuer: null,
      printedOn: 'foot',
    },
  ],
  /* Which papers a customer has to show is a rule of the country and its network companies. */
  personalPapers: [],
  incentiveChecks: NO_INCENTIVE_CHECKS,
};
