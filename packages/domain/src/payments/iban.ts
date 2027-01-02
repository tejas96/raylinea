/**
 * The account part of an IBAN in each country: how many signs of which sort, in their order (`n` a digit,
 * `a` a letter, `c` either). The whole number has four signs more: the country and two check digits.
 * Source: the IBAN registry of SWIFT, the registration office of ISO 13616, edition 99 (December 2024), as
 * two public lists made from it give it; where they agree and where not is in the notes of the market pack.
 */
const PARTS: Readonly<Record<string, string>> = {
  ...{ AD: '8n12c', AE: '19n', AL: '8n16c', AT: '16n', AZ: '4a20c', BA: '16n', BE: '12n' },
  ...{ BG: '4a6n8c', BH: '4a14c', BI: '23n', BR: '23n1a1c', BY: '4c4n16c', CH: '5n12c' },
  ...{ CR: '18n', CY: '8n16c', CZ: '20n', DE: '18n', DJ: '23n', DK: '14n', DO: '4c20n' },
  ...{ EE: '16n', EG: '25n', ES: '20n', FI: '14n', FK: '2a12n', FO: '14n', FR: '10n11c2n' },
  ...{ GB: '4a14n', GE: '2a16n', GI: '4a15c', GL: '14n', GR: '7n16c', GT: '24c', HN: '4a20n' },
  ...{ HR: '17n', HU: '24n', IE: '4a14n', IL: '19n', IQ: '4a15n', IS: '22n', IT: '1a10n12c' },
  ...{ JO: '4a4n18c', KW: '4a22c', KZ: '3n13c', LB: '4n20c', LC: '4a24c', LI: '5n12c' },
  ...{ LT: '16n', LU: '3n13c', LV: '4a13c', LY: '21n', MC: '10n11c2n', MD: '20c', ME: '18n' },
  ...{ MK: '3n10c2n', MN: '16n', MR: '23n', MT: '4a5n18c', MU: '4a19n3a', NI: '4a20n' },
  ...{ NL: '4a10n', NO: '11n', OM: '3n16c', PK: '4a16c', PL: '24n', PS: '4a21c', PT: '21n' },
  ...{ QA: '4a21c', RO: '4a16c', RS: '18n', RU: '14n15c', SA: '2n18c', SC: '4a20n3a' },
  ...{ SD: '14n', SE: '20n', SI: '15n', SK: '20n', SM: '1a10n12c', SO: '19n', ST: '21n' },
  ...{ SV: '4a20n', TL: '19n', TN: '20n', TR: '6n16c', UA: '6n19c', VA: '18n', VG: '4a16n' },
  ...{ XK: '16n', YE: '4a4n18c' },
};

const SORTS: Readonly<Record<string, string>> = { n: '[0-9]', a: '[A-Z]', c: '[A-Z0-9]' };
const HEAD_SIGNS = 4;
const COUNTRY_SIGNS = 2;

const runsOf = (part: string) =>
  [...part.matchAll(/(\d+)([nac])/g)].map(([, count = '', sort = '']) => ({
    count: Number(count),
    sort: SORTS[sort] ?? '',
  }));

export type IbanProblem =
  | { readonly kind: 'country' }
  /** Too many signs or too few for its country, or a letter where a digit stands. */
  | {
      readonly kind: 'form';
      readonly country: string;
      readonly signs: number;
      readonly typedSigns: number;
    };

/** What is wrong with the form of an IBAN in capitals and without spaces. Its sum is `passesCheck`. */
export function ibanProblem(value: string): IbanProblem | null {
  const country = value.slice(0, COUNTRY_SIGNS);
  const part = Object.hasOwn(PARTS, country) ? PARTS[country] : undefined;
  if (part === undefined) return { kind: 'country' };
  const runs = runsOf(part);
  const pattern = runs.map(({ count, sort }) => `${sort}{${count}}`).join('');
  if (new RegExp(`^${country}[0-9]{2}${pattern}$`).test(value)) return null;
  const signs = runs.reduce((sum, { count }) => sum + count, HEAD_SIGNS);
  return { kind: 'form', country, signs, typedSigns: value.length };
}
