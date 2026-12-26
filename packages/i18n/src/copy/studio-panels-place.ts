import type { TranslatedText } from '@raylinea/contracts';
import type { EmptyReason, MoreRoom, ObjectKind, RoofName } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { nameInLine } from './in-line';
import { roofNameWord } from './studio-roof-kinds';

type T = Translator['t'];
type Word = { readonly id: string };

/** Why a place is empty, More room and the way: each line long, and short for a phone. */
const WHY = {
  engineer: [
    /*i18n*/ {
      id: 'Empty, because no frame of ours suits this roof: an engineer draws its frame.',
    },
    /*i18n*/ { id: 'An engineer draws this roof’s frame.' },
  ],
  material: [
    /*i18n*/ { id: 'Empty, because this roof’s material holds no panels.' },
    /*i18n*/ { id: 'This roof’s material holds no panels.' },
  ],
  shape: [
    /*i18n*/ { id: 'Empty, because no panel lies flat on this shape.' },
    /*i18n*/ { id: 'No panel lies flat on this shape.' },
  ],
  no_wall: [
    /*i18n*/ { id: 'Empty, because no wall stops a fall from here.' },
    /*i18n*/ { id: 'No wall stops a fall from here.' },
  ],
  side_off: [
    /*i18n*/ { id: 'This side is off. It gets {percent}\u00a0% of the sun of the best side.' },
    /*i18n*/ { id: 'Off: {percent}\u00a0% of the best side’s sun.' },
  ],
  edge: [
    /*i18n*/ { id: 'Empty, because panels keep {gap} from the edge.' },
    /*i18n*/ { id: 'Panels keep {gap} from the edge.' },
  ],
  fold: [
    /*i18n*/ { id: 'Empty, because panels keep {gap} from where two sides meet.' },
    /*i18n*/ { id: 'Panels keep {gap} from where two sides meet.' },
  ],
  photo: [
    /*i18n*/ {
      id: 'Empty, because this side is traced from a photo. Measure it to use {gap} more.',
    },
    /*i18n*/ { id: 'This side is from a photo.' },
  ],
  wall: [
    /*i18n*/ { id: 'Empty, because panels keep {gap} from its walls: {roof}.' },
    /*i18n*/ { id: 'Panels keep {gap} from its walls: {roof}.' },
  ],
  thing: [
    /*i18n*/ { id: 'Empty, because panels keep {gap} from the {thing}.' },
    /*i18n*/ { id: 'Panels keep {gap} from the {thing}.' },
  ],
  thing_here: [
    /*i18n*/ { id: 'Empty, because the {thing} stands here.' },
    /*i18n*/ { id: 'The {thing} stands here.' },
  ],
  sun_side: [
    /*i18n*/ {
      id: 'Empty, because no row may shade the {thing} in winter: {gap} on its sun side.',
    },
    /*i18n*/ { id: 'No row may shade the {thing}: {gap} on its sun side.' },
  ],
  opening: [
    /*i18n*/ { id: 'Empty, because this must open to the sky: {thing}.' },
    /*i18n*/ { id: 'This must open to the sky: {thing}.' },
  ],
  stairs: [
    /*i18n*/ { id: 'Empty, because this is the way from the stairs.' },
    /*i18n*/ { id: 'This is the way from the stairs.' },
  ],
  way_up: [
    /*i18n*/ { id: 'Empty, because people come up here.' },
    /*i18n*/ { id: 'People come up here.' },
  ],
  shed: [
    /*i18n*/ { id: 'Empty, because a roof stands over it: {roof}. Panels go on top of that one.' },
    /*i18n*/ { id: 'Panels go on the roof over it: {roof}.' },
  ],
  free: [
    /*i18n*/ { id: 'Empty, because you keep this place free.' },
    /*i18n*/ { id: 'You keep this place free.' },
  ],
  rod: [
    /*i18n*/ { id: 'Empty, because an LA stands here.' },
    /*i18n*/ { id: 'An LA stands here.' },
  ],
  box: [
    /*i18n*/ { id: 'Empty, because the inverter stands here.' },
    /*i18n*/ { id: 'The inverter stands here.' },
  ],
  battery: [
    /*i18n*/ { id: 'Empty, because the battery stands here.' },
    /*i18n*/ { id: 'The battery stands here.' },
  ],
  walk: [
    /*i18n*/ { id: 'Empty, because a person walks here.' },
    /*i18n*/ { id: 'A person walks here.' },
  ],
  winter: [
    /*i18n*/ { id: 'Empty, because the row in front shades it in winter.' },
    /*i18n*/ { id: 'The row in front shades it in winter.' },
  ],
  shade: [
    /*i18n*/ { id: 'Empty, because this place gets only {percent}\u00a0% of its sun.' },
    /*i18n*/ { id: 'Shady: {percent}\u00a0% of its sun.' },
  ],
  counting: [
    /*i18n*/ { id: 'Nothing is in the way here. Counting how many more fit…' },
    /*i18n*/ { id: 'Counting how many more fit…' },
  ],
  room: [
    /*i18n*/ {
      id: '{count, plural, one {This roof has room for # more panel.} other {This roof has room for # more panels.}}',
    },
    /*i18n*/ { id: 'Room for {count, number} more on this roof.' },
  ],
  one: [
    /*i18n*/ { id: 'Nothing is in the way here. One panel fits.' },
    /*i18n*/ { id: 'One panel fits here.' },
  ],
  row: [
    /*i18n*/ { id: 'Nothing is in the way here. A row of {count, number} panels fits.' },
    /*i18n*/ { id: 'A row of {count, number} panels fits here.' },
  ],
  row_sideways: [
    /*i18n*/ { id: 'Nothing is in the way here. A row of {count, number} panels fits, sideways.' },
    /*i18n*/ { id: 'A row of {count, number} panels fits here, sideways.' },
  ],
  small: [
    /*i18n*/ { id: 'Empty, because it is too small for a panel.' },
    /*i18n*/ { id: 'Too small for a panel.' },
  ],
} as const satisfies Record<string, readonly [Word, Word]>;

const ACT = {
  measure: /*i18n*/ { id: 'Measure this side' },
  turn_on: /*i18n*/ { id: 'Turn it on' },
  lift: /*i18n*/ { id: 'Lift a row over it, +{count, number}' },
  use_shady: /*i18n*/ { id: 'Use it anyway, +{count, number}' },
  place_more: /*i18n*/ { id: 'Place more' },
  add_more: /*i18n*/ { id: 'Place {count, number} more' },
  add_one: /*i18n*/ { id: 'Add one panel' },
  closer: /*i18n*/ { id: 'Move the rows closer, +{count, number}' },
  show_way: /*i18n*/ { id: 'Show the way' },
  way_up: /*i18n*/ { id: 'Move this place' },
  rail_top: /*i18n*/ { id: 'Put {count, number} on top, with a rail' },
  free_area: /*i18n*/ { id: 'Remove the area' },
  try_again: /*i18n*/ { id: 'Try again' },
} as const;

const WAY = {
  closerGives: /*i18n*/ { id: 'Closer rows give about {kwh}\u00a0kWh more a year.' },
  closerGivesShort: /*i18n*/ { id: 'Closer rows give {kwh}\u00a0kWh more a year' },
  title: /*i18n*/ { id: 'The way to each panel' },
  whyTitle: /*i18n*/ { id: 'Why this place is empty' },
  reached: /*i18n*/ { id: 'A person can walk to every panel, tank and AC unit.' },
  reachedShort: /*i18n*/ { id: 'Every panel can be reached.' },
  tooClose: /*i18n*/ { id: 'The rows stand too close for a person.' },
  thing: /*i18n*/ { id: 'A person cannot get to this: {thing}.' },
  thingShort: /*i18n*/ { id: 'Cannot be reached: {thing}' },
  things: /*i18n*/ {
    id: '{count, plural, one {# thing cannot be reached} other {# things cannot be reached}}',
  },
  change: /*i18n*/ { id: 'Change the way' },
  apart: /*i18n*/ { id: 'Move the rows apart' },
  takeOut: /*i18n*/ {
    id: '{count, plural, one {Take out # panel} other {Take out # panels}}',
  },
} as const;

const MORE = {
  open: /*i18n*/ { id: 'More room' },
  title: /*i18n*/ { id: 'Make more room?' },
  now: /*i18n*/ { id: '{count, plural, one {# panel fits now.} other {# panels fit now.}}' },
  adds: /*i18n*/ { id: '{count, plural, one {+# panel} other {+# panels}}' },
  addsUpTo: /*i18n*/ { id: '{count, plural, one {Up to +# panel} other {Up to +# panels}}' },
  free: /*i18n*/ { id: 'No taller frame' },
  size: /*i18n*/ {
    id: '{count, plural, one {# panel, {kwp}\u00a0kWp} other {# panels, {kwp}\u00a0kWp}}',
  },
  measure: /*i18n*/ { id: 'Measure the roof' },
  shady: /*i18n*/ { id: 'Use shady places' },
  shadyShort: /*i18n*/ { id: 'Shady places' },
  overTanks: /*i18n*/ { id: 'Lift rows over the tanks' },
  overTanksShort: /*i18n*/ { id: 'Over the tanks' },
  over: /*i18n*/ { id: 'Lift rows over what stands there' },
  overShort: /*i18n*/ { id: 'Over what stands there' },
  level: /*i18n*/ { id: 'Lift the lower roof’s panels' },
  levelShort: /*i18n*/ { id: 'Lift the lower panels' },
  measureWhy: /*i18n*/ { id: 'The outline is from a photo, so {gap} stays spare.' },
  shadyWhy: /*i18n*/ { id: 'These get {from} to {to}\u00a0% of their sun.' },
  overWhy: /*i18n*/ { id: 'Tall frame. An engineer signs.' },
  levelWhy: /*i18n*/ { id: 'Out of the wall’s shade. An engineer signs.' },
} as const;

/** Each way's name, long, and short for a phone. */
const MORE_NAME: Readonly<Record<MoreRoom | 'tanks', readonly [Word, Word]>> = {
  measure: [MORE.measure, MORE.measure],
  shady: [MORE.shady, MORE.shadyShort],
  over: [MORE.over, MORE.overShort],
  tanks: [MORE.overTanks, MORE.overTanksShort],
  level: [MORE.level, MORE.levelShort],
};

const THING_KEY = { on: 'thing_here', gap: 'thing', sun_side: 'sun_side' } as const;

/** The words a reason is said with; an open place by how many more fit. */
function whyKeyOf(reason: EmptyReason, more: number | null): keyof typeof WHY {
  if (reason.kind === 'none') return reason.why;
  if (reason.kind === 'edge' && reason.fixed) return 'fold';
  if (reason.kind === 'thing') return THING_KEY[reason.where];
  if (reason.kind !== 'open') return reason.kind;
  if (more === null) return 'counting';
  if (more > 0) return 'room';
  if (reason.row === null) return 'small';
  if (reason.row.across === 1) return 'one';
  return reason.row.way === 'sideways' ? 'row_sideways' : 'row';
}

/** The panels a reason counts: all that the roof takes, else those of the one row that fits there. */
const countOf = (reason: EmptyReason, more: number | null): number =>
  more === 0 && reason.kind === 'open' ? (reason.row?.across ?? 0) : (more ?? 0);

export function studioPanelsPlaceWords(t: T, kindName: (kind: ObjectKind) => TranslatedText) {
  const inLine = (kind: ObjectKind) => nameInLine(kindName(kind));
  return {
    whyTitle: t(WAY.whyTitle),
    /** One line: why the place is empty. `gap`: the reason's own length, as the screen prints it. */
    why: (
      reason: EmptyReason,
      said: {
        readonly thing: ObjectKind | null;
        readonly roof: RoofName | null;
        readonly more: number | null;
        readonly gap: string;
      },
      short: boolean,
    ): TranslatedText =>
      t(WHY[whyKeyOf(reason, said.more)][short ? 1 : 0], {
        gap: said.gap,
        count: countOf(reason, said.more),
        percent: 'percent' in reason ? reason.percent : 0,
        thing: said.thing === null ? '' : inLine(said.thing),
        roof: said.roof === null ? '' : roofNameWord(t, said.roof),
      }),
    whyAct: (act: keyof typeof ACT, count: number): TranslatedText => t(ACT[act], { count }),
    closerGives: (kwh: string, short: boolean) =>
      t(short ? WAY.closerGivesShort : WAY.closerGives, { kwh }),
    wayTitle: t(WAY.title),
    wayReached: (short: boolean) => t(short ? WAY.reachedShort : WAY.reached),
    wayTooClose: t(WAY.tooClose),
    wayThing: (thing: ObjectKind, short: boolean) =>
      t(short ? WAY.thingShort : WAY.thing, { thing: inLine(thing) }),
    wayThings: (count: number) => t(WAY.things, { count }),
    wayChange: t(WAY.change),
    wayApart: t(WAY.apart),
    wayTakeOut: (count: number) => t(WAY.takeOut, { count }),
    moreRoom: t(MORE.open),
    moreTitle: t(MORE.title),
    moreNow: (count: number) => t(MORE.now, { count }),
    /** The sides drawn on a photo are not measured yet, so what that brings is the most it can be. */
    moreAdds: (key: MoreRoom, count: number) =>
      t(key === 'measure' ? MORE.addsUpTo : MORE.adds, { count }),
    moreFree: t(MORE.free),
    moreSize: (count: number, kwp: string) => t(MORE.size, { count, kwp }),
    measureRoof: t(MORE.measure),
    /** `tanks`: nothing but tanks stands under the raised rows. */
    moreName: (key: MoreRoom, tanks: boolean, short: boolean): TranslatedText => {
      const of = key === 'over' && tanks ? MORE_NAME.tanks : MORE_NAME[key];
      return t(of[short ? 1 : 0]);
    },
    moreWhy: (
      key: MoreRoom,
      said: { readonly gap: string; readonly from: number; readonly to: number },
    ): TranslatedText => {
      if (key === 'measure') return t(MORE.measureWhy, { gap: said.gap });
      if (key === 'shady') return t(MORE.shadyWhy, { from: said.from, to: said.to });
      return t(key === 'over' ? MORE.overWhy : MORE.levelWhy);
    },
  };
}
