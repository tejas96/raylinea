import type { Address } from '../address/rules';
import type { PackLabel } from '../format/languages';
import {
  checkOfficialNumber,
  isRegistrationOver,
  type OfficialNumber,
  type Registration,
} from '../identity';
import type { MarketPack } from '../market/pack';

/** One number as a paper prints it: `GSTIN 27…`, `Contractor license CA 1012345`. */
export interface PaperLine {
  readonly type: string;
  readonly label: PackLabel;
  /** Whether `label` is a word (`market.<type>.name`) and not a name of the law. */
  readonly isWord: boolean;
  readonly isText: boolean;
  readonly region: string | null;
  readonly value: string;
}

export interface CompanyPaper {
  readonly head: readonly PaperLine[];
  readonly foot: readonly PaperLine[];
  /** What an invoice has besides. */
  readonly invoice: readonly PaperLine[];
}

interface CompanyOnPaper {
  readonly address: Address;
  readonly taxRegistrations: Readonly<Record<string, string>>;
  readonly companyNumbers: Readonly<Record<string, string>>;
  readonly registrations: readonly Registration[];
}

/** Which numbers of a company stand where on its papers, by the law and the use of its market. */
export function companyPaper(
  { tax, identity }: Pick<MarketPack, 'tax' | 'identity'>,
  company: CompanyOnPaper,
  today: string,
): CompanyPaper {
  const values = { ...company.taxRegistrations, ...company.companyNumbers };
  const typed = (type: string) => values[type]?.trim() ?? '';
  const valueOn = (spec: OfficialNumber) => {
    const { type, orPart, printedWith } = spec;
    if (printedWith !== null && typed(printedWith) === '') return '';
    if (typed(type) === '') return orPart === null ? '' : (company.address[orPart]?.trim() ?? '');
    // While it is being typed it stands here as soon as it is right: a wrong one is on no paper.
    const checked = checkOfficialNumber(spec, typed(type));
    return checked.ok ? checked.value : '';
  };
  const numbers = [...tax.registrationTypes, ...identity.companyNumbers].map((spec) => ({
    spec,
    line: {
      type: spec.type,
      label: spec.name,
      isWord: spec.isWord,
      isText: spec.isText,
      region: null,
      value: valueOn(spec),
    },
  }));
  const registrations = identity.registrations.flatMap((spec) =>
    company.registrations
      .filter((each) => each.type === spec.type && !isRegistrationOver(each, today))
      .map(({ type, number: value, region }) => ({
        spec,
        line: { type, label: spec.name, isWord: true, isText: false, region, value },
      })),
  );
  const on = (place: OfficialNumber['printedOn']): readonly PaperLine[] =>
    [...numbers, ...registrations].flatMap(({ spec, line }) =>
      spec.printedOn === place && line.value !== '' ? [line] : [],
    );
  return { head: on('head'), foot: on('foot'), invoice: on('invoice') };
}
