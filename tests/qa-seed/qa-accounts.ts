/**
 * The QA companies live QA signs in as, one per use: each owner owns exactly one company, so a
 * sign-in always lands in it, and every name is unique, so no two people read alike. Every number is
 * written out, so a reader copies it and never works it out. Each is in `DEV_OTP_PHONES`
 * (`.env.example`), so its code is `DEV_OTP_CODE`; a number left out fails the seed's sign-in.
 * `seed.setup.ts` makes them through the api — sign-up, invite, accept — and is safe to run
 * again.
 */
export interface QaPerson {
  readonly name: string;
  readonly phoneE164: string;
}

export interface QaCompany {
  readonly surface: 'web' | 'api' | 'api-second';
  readonly companyName: string;
  readonly owner: QaPerson;
  /** Joined by invite. */
  readonly members: readonly QaPerson[];
}

/** The owner first, then the three members. */
type FourPhones = readonly [string, string, string, string];

const company = (surface: QaCompany['surface'], label: string, phones: FourPhones): QaCompany => {
  const [owner, asha, vikram, isha] = phones;
  return {
    surface,
    companyName: `QA ${label}`,
    owner: { name: `Owner ${label}`, phoneE164: owner },
    members: [
      { name: `Asha ${label}`, phoneE164: asha },
      { name: `Vikram ${label}`, phoneE164: vikram },
      { name: `Isha ${label}`, phoneE164: isha },
    ],
  };
};

export const QA_COMPANIES: readonly QaCompany[] = [
  company('web', 'Web', ['+919999998801', '+919999998802', '+919999998803', '+919999998804']),
  company('api', 'API One', ['+919999998813', '+919999998814', '+919999998815', '+919999998816']),
  company('api-second', 'API Two', [
    '+919999998817',
    '+919999998818',
    '+919999998819',
    '+919999998820',
  ]),
];
