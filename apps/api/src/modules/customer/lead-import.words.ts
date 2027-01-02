import {
  COMMON_SOURCES,
  CUSTOMER_TYPES,
  type ImportColumn,
  LOST_REASONS,
  type MarketPack,
  plainName,
  ROOF_TYPES,
  UI_LANGUAGES,
} from '@raylinea/domain';
import {
  createTranslator,
  customerTypeText,
  financingText,
  lostReasonText,
  roofTypeText,
  sourceText,
  stageText,
  type Translator,
} from '@raylinea/i18n';
import type { ChoiceRow, StageRow } from './lead-set-up.repository';

type Known = ReadonlyMap<string, string>;
/** What a word of the sheet can mean: a name, and what is stored for it. */
type Names = readonly (readonly [name: string, means: string])[];

/** Languages whose words a sheet may hold: all of ours, whatever the reader speaks. */
export async function allReaders({ formats }: MarketPack): Promise<readonly Translator[]> {
  return Promise.all(UI_LANGUAGES.map((language) => createTranslator(language, formats)));
}

/** The first who says a name has it: the company's own words stand before ours. */
function known(names: Names): Known {
  const found = new Map<string, string>();
  for (const [name, means] of names) {
    const plain = plainName(name);
    if (plain !== '' && !found.has(plain)) found.set(plain, means);
  }
  return found;
}

/** Column names that a person may have written, each written with `|` between the ways to say it. */
const SAID_AS = {
  name: 'importName.name',
  phone: 'importName.phone',
  phone2: 'importName.phone2',
  email: 'importName.email',
  type: 'importName.type',
  language: 'importName.language',
  stage: 'importName.stage',
  source: 'importName.source',
  owner: 'importName.owner',
  partner: 'importName.partner',
  arrivedOn: 'importName.arrivedOn',
  followUpOn: 'importName.followUpOn',
  closedOn: 'importName.closedOn',
  value: 'importName.value',
  sizeKwp: 'importName.sizeKwp',
  lostReason: 'importName.lostReason',
  pays: 'importName.pays',
  lender: 'importName.lender',
  roofType: 'importName.roofType',
  notes: 'importName.notes',
  gridCompany: 'importName.gridCompany',
  accountNumber: 'importName.accountNumber',
  meterNumber: 'importName.meterNumber',
  tariff: 'importName.tariff',
  phases: 'importName.phases',
  load: 'importName.load',
  monthlyUse: 'importName.monthlyUse',
  yearlyUse: 'importName.yearlyUse',
  bill: 'importName.bill',
  'address.street': 'importName.street',
  'address.area': 'importName.area',
  'address.city': 'importName.city',
  'address.district': 'importName.district',
  'address.region': 'importName.region',
  'address.postCode': 'importName.postCode',
} as const;
const STAGE_WORDS = {
  new: 'importName.new',
  contacted: 'importName.contacted',
  surveyPlanned: 'importName.surveyPlanned',
  surveyDone: 'importName.surveyDone',
  proposalSent: 'importName.proposalSent',
  negotiation: 'importName.negotiation',
  won: 'importName.won',
  lost: 'importName.lost',
} as const;
/** What people call a source of ours in their own sheets. */
const SOURCE_WORDS = {
  existingCustomer: 'importName.existingCustomer',
  website: 'importName.website',
  referral: 'importName.referral',
  channelPartner: 'importName.channelPartner',
  call: 'importName.call',
  walkIn: 'importName.walkIn',
  fair: 'importName.fair',
  coldCall: 'importName.coldCall',
  googleAds: 'importName.googleAds',
  metaAds: 'importName.metaAds',
  social: 'importName.social',
} as const;
const TYPE_WORDS = {
  home: 'importName.home',
  ownersGroup: 'importName.ownersGroup',
  business: 'importName.business',
  industry: 'importName.industry',
  institution: 'importName.institution',
} as const;
type WordsOf<Words> = Words[keyof Words];
type Word =
  | WordsOf<typeof SAID_AS>
  | WordsOf<typeof STAGE_WORDS>
  | WordsOf<typeof SOURCE_WORDS>
  | WordsOf<typeof TYPE_WORDS>;

const ways = ({ t }: Translator, word: Word) => String(t(word)).split('|');
const isKey = <Words extends object>(
  words: Words,
  key: string | null,
): key is keyof Words & string => key !== null && key in words;

/** Every heading that stands for a column, in all our languages. */
export function headingsKnown(
  readers: readonly Translator[],
  pack: MarketPack,
  columns: readonly (ImportColumn & { readonly name: string | null })[],
): Known {
  // The first line of an address, when the sheet has the whole house in one column.
  const [first] = pack.address.parts;
  const house = first === undefined ? [] : [`address.${first.name}`];
  return known([
    ...columns.flatMap(({ key, name }) => (name === null ? [] : [[name, key] as const])),
    ...readers.flatMap((reader) => [
      ...columns.flatMap(({ key }) =>
        isKey(SAID_AS, key) ? ways(reader, SAID_AS[key]).map((way) => [way, key] as const) : [],
      ),
      ...pack.address.parts.map(
        ({ name, label }) =>
          [
            reader.marketWords(label, `market.${pack.market}.address.${name}`),
            `address.${name}`,
          ] as const,
      ),
      ...house.flatMap((key) =>
        String(reader.t('importName.address'))
          .split('|')
          .map((way) => [way, key] as const),
      ),
    ]),
  ]);
}

/** What the words in a column of a list stand for. */
export interface ListGround {
  readonly stages: readonly StageRow[];
  readonly choices: readonly ChoiceRow[];
  readonly people: readonly { readonly id: string; readonly name: string }[];
  readonly partners: readonly { readonly id: string; readonly name: string }[];
  readonly options: ReadonlyMap<string, readonly string[]>;
}

export function valuesKnown(
  readers: readonly Translator[],
  pack: MarketPack,
  { key }: Pick<ImportColumn, 'key'>,
  ground: ListGround,
): Known {
  const inAll = (say: (reader: Translator) => Names) => readers.flatMap(say);
  const own = (list: ChoiceRow['list']): Names =>
    ground.choices.flatMap((each) =>
      each.list === list && each.name !== null ? [[each.name, each.key]] : [],
    );
  // A sheet often has the first name alone; it means somebody when nobody else here has it.
  const first = (name: string) => plainName(name).split(' ', 1)[0] ?? '';
  const named = (people: ListGround['people']): Names =>
    people.flatMap(({ id, name }): Names => {
      const isAlone = people.filter((each) => first(each.name) === first(name)).length === 1;
      return isAlone
        ? [
            [name, id],
            [first(name), id],
          ]
        : [[name, id]];
    });
  const dealt = (reader: Translator) => ({ ...reader, pack });
  switch (key) {
    case 'stage':
      return known([
        ...ground.stages.flatMap(({ id, name }): Names => (name === null ? [] : [[name, id]])),
        ...inAll((reader) => ground.stages.map((stage) => [stageText(reader, stage), stage.id])),
        ...inAll((reader) =>
          ground.stages.flatMap(({ id, meaning }) =>
            isKey(STAGE_WORDS, meaning)
              ? ways(reader, STAGE_WORDS[meaning]).map((way) => [way, id] as const)
              : [],
          ),
        ),
      ]);
    case 'source':
      return known([
        ...own('source'),
        ...inAll((reader) =>
          [...COMMON_SOURCES, ...pack.channels.leadSources.map(({ id }) => id)].map((id) => [
            sourceText(dealt(reader), { name: null, key: id }),
            id,
          ]),
        ),
        ...inAll((reader) =>
          COMMON_SOURCES.flatMap((id) =>
            isKey(SOURCE_WORDS, id)
              ? ways(reader, SOURCE_WORDS[id]).map((way) => [way, id] as const)
              : [],
          ),
        ),
      ]);
    case 'lostReason':
      return known([
        ...own('lostReason'),
        ...inAll((reader) =>
          LOST_REASONS.map((reason) => [
            lostReasonText(reader, { name: null, key: reason }),
            reason,
          ]),
        ),
      ]);
    case 'owner':
      return known(named(ground.people));
    case 'partner':
      return known(named(ground.partners));
    case 'type':
      return known([
        ...inAll((reader) => CUSTOMER_TYPES.map((type) => [customerTypeText(reader, type), type])),
        ...inAll((reader) =>
          CUSTOMER_TYPES.flatMap((type) =>
            ways(reader, TYPE_WORDS[type]).map((way) => [way, type] as const),
          ),
        ),
      ]);
    case 'roofType':
      return known(inAll((reader) => ROOF_TYPES.map((type) => [roofTypeText(reader, type), type])));
    case 'pays':
      return known(
        inAll((reader) =>
          pack.payments.financing.map(({ id }) => [financingText(dealt(reader), id), id]),
        ),
      );
    case 'language':
      return known([
        ...UI_LANGUAGES.map((language) => [language, language] as const),
        ...inAll(({ language: said }) =>
          UI_LANGUAGES.map((language) => [
            new Intl.DisplayNames([said], { type: 'language' }).of(language) ?? language,
            language,
          ]),
        ),
      ]);
    default:
      return known([
        ...(ground.options.get(key) ?? []).map((option) => [option, option] as const),
        ...(ground.options.has(key)
          ? []
          : inAll(({ t }) => [
              [t('ownField.yes'), 'yes'],
              [t('ownField.no'), 'no'],
            ])),
      ]);
  }
}
