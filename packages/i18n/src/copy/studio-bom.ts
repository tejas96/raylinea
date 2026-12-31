import type { TranslatedText } from '@raylinea/contracts';
import type {
  BomGroupName,
  BomLeft,
  BomLeftKind,
  BomOption,
  BomPartName,
  ShownLine,
} from '@raylinea/domain';
import { walkPartOf } from '@raylinea/domain';
import type { MessageRef, Translator } from '../runtime';
import { assembled, shownAsSent } from './assembled';
import { studioBomChangeWords } from './studio-bom-card';
import { bomOptionSaid, bomUnitSaid } from './studio-bom-items';
import { studioBomMoneyWords } from './studio-bom-money';
import { studioBomPapersWords } from './studio-bom-papers';
import { type BomFigures, bomSpecSaid } from './studio-bom-spec';
import type { StudioSteelWords } from './studio-steel';

type T = Translator['t'];

/**
 * The BOM in the Result step: its ten groups, the trade's own name of each thing, and the facts under it.
 * A size, a section, a unit of electricity and a trade mark on a paper (MCB, SPD, 4P, HDG) are never
 * translated. A steel part and a walkway part keep the name they have in Parts.
 */

const HEAD = {
  title: /*i18n*/ { id: 'BOM' },
  items: /*i18n*/ { id: '{count, plural, one {# item} other {# items}}' },
  item: /*i18n*/ { id: 'Item' },
  qty: /*i18n*/ { id: 'Qty' },
  wastage: /*i18n*/ { id: 'Wastage' },
  order: /*i18n*/ { id: 'Order qty' },
  /** What a line is ordered in, and how much one of it holds: "rolls (100 m each)". */
  pack: /*i18n*/ { id: '{unit} ({amount} each)' },
  unit: /*i18n*/ { id: 'Unit' },
  make: /*i18n*/ { id: 'Make' },
  note: /*i18n*/ { id: 'Note' },
  counting: /*i18n*/ { id: 'Counting…' },
  walkway: /*i18n*/ { id: 'Walkway: {part}' },
  none: /*i18n*/ { id: 'None' },
} as const;

const GROUP: Readonly<Record<BomGroupName, MessageRef>> = {
  panels: /*i18n*/ { id: 'Solar panels' },
  inverters: /*i18n*/ { id: 'Inverters' },
  mms: /*i18n*/ { id: 'Mounting structure (MMS)' },
  dc: /*i18n*/ { id: 'DC side' },
  ac: /*i18n*/ { id: 'AC side' },
  protection: /*i18n*/ { id: 'Protection and safety' },
  civil: /*i18n*/ { id: 'Civil and site work' },
  monitoring: /*i18n*/ { id: 'Monitoring and SCADA' },
  consumables: /*i18n*/ { id: 'Miscellaneous and consumables' },
  services: /*i18n*/ { id: 'Services' },
};

/** Each part by its trade name, with its size where it has one. A bar is its section alone, and the market names the two boxes. */
const PART: Readonly<
  Record<Exclude<BomPartName, 'bar' | 'bar_long' | 'dcdb' | 'acdb'>, MessageRef>
> = {
  safety_rail: /*i18n*/ { id: 'Safety rail' },
  lifeline: /*i18n*/ { id: 'Lifeline' },
  dc_red: /*i18n*/ { id: 'DC cable {size}, red' },
  dc_black: /*i18n*/ { id: 'DC cable {size}, black' },
  mc4: /*i18n*/ { id: 'MC4 connector' },
  dc_spd: /*i18n*/ { id: 'DC SPD' },
  dc_isolator: /*i18n*/ { id: 'DC isolator' },
  dc_gland: /*i18n*/ { id: 'DC cable gland' },
  dc_lug: /*i18n*/ { id: 'DC lug {size}' },
  conduit: /*i18n*/ { id: 'Conduit {size}' },
  saddle: /*i18n*/ { id: 'Conduit saddle {size}' },
  tray: /*i18n*/ { id: 'Cable tray with cover' },
  combiner: /*i18n*/ { id: 'Combiner box (SCB)' },
  combiner_red: /*i18n*/ { id: 'Combiner box cable {size}, red' },
  combiner_black: /*i18n*/ { id: 'Combiner box cable {size}, black' },
  battery_red: /*i18n*/ { id: 'Battery cable {size}, red' },
  battery_black: /*i18n*/ { id: 'Battery cable {size}, black' },
  battery_fuse: /*i18n*/ { id: 'Battery fuse {size}' },
  ac_cable: /*i18n*/ { id: 'AC cable, {cores}-core {size}' },
  main_acdb: /*i18n*/ { id: 'Main {acBox}' },
  ac_spd: /*i18n*/ { id: 'AC SPD' },
  ac_isolator: /*i18n*/ { id: 'AC isolator' },
  lock_isolator: /*i18n*/ { id: 'AC isolator (lockable)' },
  generation_meter: /*i18n*/ { id: 'Generation meter' },
  changeover: /*i18n*/ { id: 'Changeover switch' },
  export_device: /*i18n*/ { id: 'Zero-export device' },
  net_meter: /*i18n*/ { id: 'Net meter' },
  ac_gland: /*i18n*/ { id: 'AC cable gland' },
  ac_lug: /*i18n*/ { id: 'AC lug {size}' },
  earthing_kit: /*i18n*/ { id: 'Earthing kit' },
  earthing_cable: /*i18n*/ { id: 'Earthing cable {size}' },
  earthing_lug: /*i18n*/ { id: 'Earthing lug {size}' },
  jumper: /*i18n*/ { id: 'Panel earthing jumper' },
  arrestor: /*i18n*/ { id: 'Lightning arrestor (LA)' },
  gi_strip: /*i18n*/ { id: 'GI strip {size}' },
  strip_conduit: /*i18n*/ { id: 'Conduit {size}' },
  test_link: /*i18n*/ { id: 'Test link' },
  labels: /*i18n*/ { id: 'Warning labels' },
  danger_plate: /*i18n*/ { id: 'Danger plate' },
  bonding_grout: /*i18n*/ { id: 'Bonding grout' },
  plate_grout: /*i18n*/ { id: 'Non-shrink grout' },
  data_logger: /*i18n*/ { id: 'Wi-Fi data logger' },
  small_things: /*i18n*/ { id: 'Cable ties, ferrules, cable tags' },
  installation: /*i18n*/ { id: 'Installation and commissioning' },
};

/** What a part is for, or is made of, where no fact of the design says it. */
const LINE: Readonly<Partial<Record<BomPartName, MessageRef>>> = {
  bar_long: /*i18n*/ { id: 'Longer than a bar: bought at its own length' },
  mc4: /*i18n*/ { id: 'Same make as on the panel' },
  dc_isolator: /*i18n*/ { id: 'Where the cable enters the house' },
  conduit: /*i18n*/ { id: 'Does not break in the sun (UV-proof)' },
  net_meter: /*i18n*/ { id: 'From the {powerCompany}' },
  earthing_kit: /*i18n*/ { id: 'Electrode, backfill, pit cover' },
  earthing_cable: /*i18n*/ { id: 'Copper, green' },
  jumper: /*i18n*/ { id: 'One for each panel' },
  gi_strip: /*i18n*/ { id: 'Down conductor of the LA, with saddles' },
  strip_conduit: /*i18n*/ { id: 'For the GI strip of the LA' },
  test_link: /*i18n*/ { id: 'On the GI strip of the LA' },
  labels: /*i18n*/ { id: 'DC live, {acBox}, two supplies, fire crew' },
  plate_grout: /*i18n*/ { id: 'Under the base plates' },
  small_things: /*i18n*/ { id: 'One lot for the site' },
  installation: /*i18n*/ { id: 'Labour, for the whole job' },
};

/** What a step holds and no line counts; each says what is missing, and that it is not in the list. */
const LEFT: Readonly<Record<BomLeftKind, MessageRef>> = {
  no_steel: /*i18n*/ {
    id: '{count, plural, one {Not counted: # row with no steel} other {Not counted: # rows with no steel}}',
  },
  by_engineer: /*i18n*/ {
    id: '{count, plural, one {Not counted: # table that your engineer draws} other {Not counted: # tables that your engineer draws}}',
  },
  no_weight: /*i18n*/ {
    id: '{count, plural, one {Not counted: # block with no weight in its table} other {Not counted: # blocks with no weight in their table}}',
  },
  no_fixing: /*i18n*/ {
    id: '{count, plural, one {Not counted: the screws of # roof foot, we do not know what they go into} other {Not counted: the screws of # roof feet, we do not know what they go into}}',
  },
  rain_sheet: /*i18n*/ {
    id: '{count, plural, one {Not counted: the rain sheet of # table, your engineer gives it} other {Not counted: the rain sheets of # tables, your engineer gives them}}',
  },
  no_sea: /*i18n*/ {
    id: '{count, plural, one {Not counted: nylon washer for # clamp, the distance to the sea is not known} other {Not counted: nylon washers for # clamps, the distance to the sea is not known}}',
  },
  no_size: /*i18n*/ {
    id: '{count, plural, one {Not counted: # cable with no size, the datasheet does not say its current} other {Not counted: # cables with no size, the datasheet does not say their current}}',
  },
  no_way: /*i18n*/ {
    id: '{count, plural, one {Not counted: # cable that has no way} other {Not counted: # cables that have no way}}',
  },
  no_earth: /*i18n*/ {
    id: '{count, plural, one {Not counted: # earthing cable that has no way} other {Not counted: # earthing cables that have no way}}',
  },
  no_breaker: /*i18n*/ {
    id: '{count, plural, one {Not counted: # breaker or fuse that your engineer must choose} other {Not counted: # breakers or fuses that your engineer must choose}}',
  },
  in_room: /*i18n*/ {
    id: '{count, plural, one {Not counted: the cable inside # room} other {Not counted: the cable inside # rooms}}',
  },
};

/** What the design holds and no line counts. */
export const bomLeftSaid = (t: T, { kind, count }: BomLeft): TranslatedText =>
  t(LEFT[kind], { count });

type PartName = Extract<NonNullable<ShownLine['name']>, { readonly of: 'part' }>;
/** A part that no other step has a name for, by its trade name. */
export function bomPartSaid(t: T, name: PartName, names: BomFigures['names']): TranslatedText {
  if (name.part === 'bar' || name.part === 'bar_long') return assembled(name.size);
  if (name.part === 'dcdb') return assembled(names.dcBox);
  if (name.part === 'acdb') return assembled(names.acBox);
  return t(PART[name.part], { ...names, ...name });
}

type SpecLine = Pick<ShownLine, 'name' | 'words' | 'spec' | 'own'>;

/** The words of the BOM, a group of the studio canvas's; `steel`: the names its parts have in Parts. */
export function studioBomWords(t: T, steel: StudioSteelWords) {
  const nameSaid = (
    name: NonNullable<ShownLine['name']>,
    { names }: BomFigures,
  ): TranslatedText => {
    if (name.of === 'model') return shownAsSent(name.name);
    if (name.of === 'option') return bomOptionSaid(t, name.option, names);
    if (name.of === 'steel') return steel.parts.part(name.part);
    if (name.of === 'walkway')
      return t(HEAD.walkway, { part: steel.parts.walkPart(walkPartOf(name.part)) });
    return bomPartSaid(t, name, names);
  };
  const nameOf = ({ name, words }: Pick<ShownLine, 'name' | 'words'>, say: BomFigures) => {
    if (words.name !== undefined) return shownAsSent(words.name);
    return name === null ? t(HEAD.item) : nameSaid(name, say);
  };
  /** The facts of a line, by the design. */
  const specSaid = ({ name, spec, own }: SpecLine, say: BomFigures): TranslatedText | null => {
    if (spec !== null) return bomSpecSaid(t, spec, say, steel);
    // A spare panel is called by its model: the line under it says what it is for.
    if (own?.option !== undefined && name !== null && name.of !== 'option') {
      return bomOptionSaid(t, own.option, say.names);
    }
    const line = name?.of === 'part' && own === null ? LINE[name.part] : undefined;
    return line === undefined ? null : t(line, { ...say.names });
  };
  const specOf = (line: SpecLine, say: BomFigures): TranslatedText | null => {
    const said = [
      // Under a typed name the real one starts the line, so an old word never hides a new size.
      line.words.name === undefined || line.name === null ? null : nameSaid(line.name, say),
      line.words.spec ?? specSaid(line, say),
    ].filter((each) => each !== null);
    return said.length === 0 ? null : assembled(said.join(', '));
  };
  const change = studioBomChangeWords(t);
  return {
    title: t(HEAD.title),
    items: (count: number) => t(HEAD.items, { count }),
    head: {
      item: t(HEAD.item),
      qty: t(HEAD.qty),
      wastage: t(HEAD.wastage),
      order: t(HEAD.order),
      unit: t(HEAD.unit),
      make: t(HEAD.make),
      note: t(HEAD.note),
    },
    counting: t(HEAD.counting),
    /** What a screen reader says for the dash of a line with no wastage. */
    none: t(HEAD.none),
    group: (group: BomGroupName) => t(GROUP[group]),
    /** "rolls (100 m each)": what a line is ordered in, with how much of its own unit one holds. */
    unitOf: ({ unit, order, holds, ownUnit }: ShownLine, say: BomFigures): TranslatedText => {
      const said = bomUnitSaid(t, unit, order);
      if (holds === null) return said;
      return t(HEAD.pack, { unit: said, amount: change.amount(holds, ownUnit, say) });
    },
    unit: (unit: string, count: number) => bomUnitSaid(t, unit, count),
    option: (option: BomOption, { names }: BomFigures) => bomOptionSaid(t, option, names),
    /** A line by the name a person typed, else by the one the design gives it in the size that is bought. */
    name: (line: Pick<ShownLine, 'name' | 'words'>, say: BomFigures) => nameOf(line, say),
    /** "Bolts, M10 × 30": the name with what tells it from another of that name, for a list that does not show both. */
    called: (line: SpecLine, say: BomFigures): TranslatedText => {
      const spec = specOf(line, say);
      return spec === null ? nameOf(line, say) : assembled(`${nameOf(line, say)}, ${spec}`);
    },
    /** The name and the facts of the design itself, whatever was typed over them. */
    drawnName: ({ name }: Pick<ShownLine, 'name'>, say: BomFigures) =>
      name === null ? null : nameSaid(name, say),
    drawnSpec: (line: SpecLine, say: BomFigures) => specSaid(line, say),
    /** The grey line under a name; `null` with nothing to say. */
    spec: specOf,
    change,
    money: studioBomMoneyWords(t),
    papers: studioBomPapersWords(t),
    left: (left: BomLeft) => bomLeftSaid(t, left),
  };
}

export type StudioBomWords = ReturnType<typeof studioBomWords>;
