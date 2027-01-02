import { type IdentityPack, NO_INCENTIVE_CHECKS, PLAIN_NUMBER } from '../../identity/pack';

const KEPT = { keptNumber: 'whole', keptCopy: 'yes', pattern: null, check: 'none' } as const;

export const DE_IDENTITY: IdentityPack = {
  companyNumbers: [
    {
      ...PLAIN_NUMBER,
      type: 'DE_REGISTER',
      name: { en: 'Handelsregister' },
      /* Without its court a number says nothing: each court counts for itself. */
      pattern: '^\\D{3,}(?:HR[AB]|GNR)[0-9]{1,6}[A-Z]{0,3}$',
      format: { en: 'The court and the number, as in Köln HRB 12345' },
      keepsMarks: true,
      printedOn: 'foot',
    },
    {
      ...PLAIN_NUMBER,
      type: 'DE_DIRECTORS',
      name: { en: 'Geschäftsführung' },
      pattern: '^\\D{4,}$',
      format: { en: 'First and last name of each managing director, with commas between them' },
      keepsMarks: true,
      isText: true,
      printedOn: 'foot',
    },
    {
      ...PLAIN_NUMBER,
      type: 'DE_SEAT',
      name: { en: 'Sitz' },
      pattern: '^\\D{2,}$',
      format: { en: 'The town in the register, where it is not the one of the address' },
      keepsMarks: true,
      isText: true,
      printedOn: 'foot',
      orPart: 'city',
      printedWith: 'DE_REGISTER',
    },
    {
      ...PLAIN_NUMBER,
      type: 'DE_WID',
      signs: 16,
      name: { en: 'W-IdNr.' },
      pattern: '^DE[0-9]{14}$',
      format: { en: 'DE, nine digits, a hyphen and five digits, as in DE123456788-00001' },
      ignores: '-',
      shape: '###########-#####',
      check: 'mod11And10Head',
      mayFailCheck: true,
    },
  ],
  registrations: [
    {
      ...PLAIN_NUMBER,
      type: 'DE_INSTALLER',
      name: { en: 'Entry in the list of installers' },
      pattern: '^(?=.*[A-Z0-9]).{2,40}$',
      format: { en: 'The number on the card of the network company' },
      keepsMarks: true,
      isByRegion: false,
      ends: true,
      issuer: { en: 'Network company' },
    },
    {
      ...PLAIN_NUMBER,
      type: 'DE_CRAFT',
      name: { en: 'Entry in the register of crafts' },
      pattern: '^(?=.*[A-Z0-9]).{2,40}$',
      format: { en: 'The number on your craft card' },
      keepsMarks: true,
      isByRegion: false,
      ends: false,
      issuer: { en: 'Chamber of crafts' },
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
  incentiveChecks: NO_INCENTIVE_CHECKS,
};
