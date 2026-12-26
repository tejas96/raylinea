import type { TranslatedText } from '@raylinea/contracts';
import type { WiringCheck } from '@raylinea/domain';
import type { MessageRef, Translator } from '../runtime';
import { sentencesOf } from './list-of';
import type { WiringFigures } from './studio-wiring-figures';

type T = Translator['t'];

/** *Checks*: what guards an inverter and the house, its SPDs, its DC box and its DC isolators. */
const DC = {
  both: /*i18n*/ { id: 'SPD at both ends of the DC cable' },
  one: /*i18n*/ { id: 'SPD at the inverter, DC side' },
  bothIn: /*i18n*/ { id: 'SPD at the panels, and one in the inverter' },
  oneIn: /*i18n*/ { id: 'SPD, DC side: in the inverter' },
} as const;

const AC = {
  atMeter: /*i18n*/ { id: 'AC SPD at the meter' },
  both: /*i18n*/ { id: 'AC SPD at the inverter and at the meter' },
  boxAndMeter: /*i18n*/ { id: 'AC SPD at the {box} and at the meter' },
  bothIn: /*i18n*/ { id: 'AC SPD at the meter, and one in the inverter' },
  atBoard: /*i18n*/ { id: 'AC SPD at the {box}' },
  bothBoard: /*i18n*/ { id: 'AC SPD at the inverter and at the {box}' },
  bothInBoard: /*i18n*/ { id: 'AC SPD at the {box}, and one in the inverter' },
} as const;

const GUARD = {
  box: /*i18n*/ {
    id: '{count, plural, one {{box} beside the inverter} other {{box} beside # inverters}}',
  },
  boxWhy: /*i18n*/ { id: 'It holds the isolator and the SPD' },
  far: /*i18n*/ { id: 'The way is longer than {length}' },
  near: /*i18n*/ { id: 'The way is shorter than {length}' },
  unknown: /*i18n*/ {
    id: 'The way to the meter or the transformer is not drawn. An engineer decides',
  },
  unknownBoard: /*i18n*/ { id: 'The way to the {box} is not drawn. An engineer decides' },
  unknownMore: /*i18n*/ { id: 'One more way is not drawn. An engineer decides' },
  rod: /*i18n*/ { id: 'Type 1 and 2, because an LA stands here' },
  switchIn: /*i18n*/ { id: 'DC isolator: in the inverter' },
  switchBeside: /*i18n*/ {
    id: '{count, plural, one {DC isolator beside the inverter} other {DC isolator beside # inverters}}',
  },
  switchBesideWhy: /*i18n*/ { id: 'Its datasheet names none inside it' },
  switchInside: /*i18n*/ { id: 'One more DC isolator where the cable enters the house' },
  switchInsideWhy: /*i18n*/ {
    id: 'From there a metal pipe marked “Solar DC”, the shortest way',
  },
  inSheet: /*i18n*/ { id: 'Inverter datasheet' },
} as const;

type GuardOf<Kind extends WiringCheck['kind']> = WiringCheck & { readonly kind: Kind };
interface Guard {
  readonly title: TranslatedText;
  readonly line: TranslatedText;
}

/** Where the SPDs of the panels' side stand. */
function surgeDcOf({ bothEnds, inside }: GuardOf<'surge_dc'>): MessageRef {
  if (bothEnds) return inside ? DC.bothIn : DC.both;
  return inside ? DC.oneIn : DC.one;
}

/** Where the SPDs of the grid's side stand: at its own end, and with a long way at the inverters' end too. */
const AC_SAID: Readonly<
  Record<
    GuardOf<'surge_ac'>['at'],
    Readonly<Record<NonNullable<GuardOf<'surge_ac'>['inverter']> | 'one', MessageRef>>
  >
> = {
  meter: { one: AC.atMeter, beside: AC.both, inside: AC.bothIn, board: AC.boxAndMeter },
  board: { one: AC.atBoard, beside: AC.bothBoard, inside: AC.bothInBoard, board: AC.atBoard },
};

/** Why both ends of a way carry an SPD or one does, or that an LA asks for the stronger type. */
const surgeWhy = (
  t: T,
  { pastM, type }: GuardOf<'surge_dc' | 'surge_ac'>,
  far: boolean,
  say: WiringFigures,
): TranslatedText =>
  type === 'type_1_2'
    ? t(GUARD.rod)
    : t(far ? GUARD.far : GUARD.near, { length: say.metres(pastM) });

/** The same on the grid's side, where a way may not be drawn to its end. */
function acSurgeWhy(t: T, check: GuardOf<'surge_ac'>, say: WiringFigures): TranslatedText {
  const far = check.inverter !== null;
  const why = surgeWhy(t, check, far, say);
  if (!check.unknown) return why;
  if (far) return sentencesOf(t, why, t(GUARD.unknownMore));
  const unknown = t(check.at === 'board' ? GUARD.unknownBoard : GUARD.unknown, {
    box: say.names.acBox,
  });
  // No way that is drawn is long: how short they are says nothing of the one that is not.
  return check.type === 'type_1_2' ? sentencesOf(t, why, unknown) : unknown;
}

/** The lines of these kinds, each in two: what it is, and what follows from it. */
export const CHECK_GUARDS = {
  surge_dc: (t: T, check: GuardOf<'surge_dc'>, say: WiringFigures): Guard => ({
    title: t(surgeDcOf(check)),
    line: surgeWhy(t, check, check.bothEnds, say),
  }),
  surge_ac: (t: T, check: GuardOf<'surge_ac'>, say: WiringFigures): Guard => ({
    title: t(AC_SAID[check.at][check.inverter ?? 'one'], { box: say.names.acBox }),
    line: acSurgeWhy(t, check, say),
  }),
  dc_box: (t: T, { count }: GuardOf<'dc_box'>, say: WiringFigures): Guard => ({
    title: t(GUARD.box, { count, box: say.names.dcBox }),
    line: t(GUARD.boxWhy),
  }),
  dc_switch: (t: T, { beside }: GuardOf<'dc_switch'>): Guard =>
    beside > 0
      ? { title: t(GUARD.switchBeside, { count: beside }), line: t(GUARD.switchBesideWhy) }
      : { title: t(GUARD.switchIn), line: t(GUARD.inSheet) },
  dc_inside: (t: T): Guard => ({ title: t(GUARD.switchInside), line: t(GUARD.switchInsideWhy) }),
};
