import type { TranslatedText } from '@raylinea/contracts';
import type { ObjectKind, PanelFaultWhy, RoofName } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { nameInLine } from './in-line';
import { roofNameWord } from './studio-roof-kinds';
import { panelOverBattery, panelOverBox } from './studio-wiring-faults';

type T = Translator['t'];

/** The question over panels that no longer fit, and the way back from another step. */
const CUT = {
  title: /*i18n*/ {
    id: '{count, plural, one {# panel no longer fits} other {# panels no longer fit}}',
  },
  thing: /*i18n*/ { id: 'In the way: {thing}.' },
  mixed: /*i18n*/ { id: 'More than one thing is in their way.' },
  free: /*i18n*/ {
    id: '{count, plural, one {The light blue panel shows a free place.} other {The light blue panels show # free places.}}',
  },
  looking: /*i18n*/ { id: 'Looking for free places…' },
  notLooked: /*i18n*/ { id: 'The free places could not be worked out.' },
  mates: /*i18n*/ {
    id: '{count, plural, one {# more panel shares their frame. It goes with them.} other {# more panels share their frames. They go with them.}}',
  },
  takeOut: /*i18n*/ { id: 'Take out {count, number}' },
  elsewhere: /*i18n*/ { id: 'Place {count, number} elsewhere' },
  elsewhereSome: /*i18n*/ { id: 'Place {count, number} elsewhere, take out {rest, number}' },
  raise: /*i18n*/ { id: 'Raise the row over it' },
  raiseShort: /*i18n*/ { id: 'Raise the row' },
  move: /*i18n*/ { id: 'Move the {thing}' },
  moveBox: /*i18n*/ { id: 'Move the inverter' },
  moveBattery: /*i18n*/ { id: 'Move the battery' },
  onBattery: /*i18n*/ {
    id: 'In the way of the battery: {thing}. Move it, or move the battery',
  },
  walkOnBattery: /*i18n*/ { id: 'The walkway goes through the battery. Move one of them' },
  onBox: /*i18n*/ { id: 'In the way of the inverter: {thing}. Move it, or move the inverter' },
  walkOnBox: /*i18n*/ { id: 'A walkway goes through the inverter. Move one of the two' },
  look: /*i18n*/ { id: 'Show' },
  edgeGap: /*i18n*/ { id: 'Change the edge gap' },
  toCheck: /*i18n*/ { id: '{count, number} to check' },
  back: /*i18n*/ { id: 'Back to Panels' },
} as const;

const WHY: Readonly<Record<Exclude<PanelFaultWhy, 'thing'>, { id: string }>> = {
  no_panels: /*i18n*/ { id: 'The roof they stand on takes no panels now.' },
  off: /*i18n*/ { id: 'They stand past the edge of the roof.' },
  edge: /*i18n*/ { id: 'They stand over the edge gap.' },
  row: /*i18n*/ { id: 'They stand on another row, or too near it.' },
  free: /*i18n*/ { id: 'You keep their place free.' },
  rod: /*i18n*/ { id: 'An LA stands in their place.' },
  box: /*i18n*/ { id: 'The inverter stands in their place.' },
  battery: /*i18n*/ { id: 'The battery stands in their place.' },
};
const ON_ROOF = /*i18n*/ { id: '{roof}: {why}' };

/** A line that speaks of one roof, with its name where the design has more than one. */
export const ofRoofWords = (t: T, roof: RoofName | null, why: TranslatedText): TranslatedText =>
  roof === null ? why : t(ON_ROOF, { roof: roofNameWord(t, roof), why });

export function studioPanelsCutWords(t: T, kindName: (kind: ObjectKind) => TranslatedText) {
  return {
    cutTitle: (count: number) => t(CUT.title, { count }),
    /** The panel that no longer fits stands over an inverter, or over a battery. */
    cutOn: { box: panelOverBox(t, 0), battery: panelOverBattery(t) },
    /** What is in the way; with the roof's name where the design has more than one. */
    cutWhy: (
      why: PanelFaultWhy,
      thing: ObjectKind | null,
      mixed: boolean,
      roof: RoofName | null,
    ): TranslatedText => {
      if (mixed) return t(CUT.mixed);
      if (why === 'thing') {
        return thing === null ? t(CUT.mixed) : t(CUT.thing, { thing: nameInLine(kindName(thing)) });
      }
      return ofRoofWords(t, roof, t(WHY[why]));
    },
    cutFree: (count: number | 'coming' | 'failed') => {
      if (count === 'coming') return t(CUT.looking);
      return count === 'failed' ? t(CUT.notLooked) : t(CUT.free, { count });
    },
    /** East and west panels stand in pairs: those that go only for the one beside them. */
    matesGo: (count: number) => t(CUT.mates, { count }),
    cutTakeOut: (count: number) => t(CUT.takeOut, { count }),
    /** `rest`: those with no free place, which go. */
    cutElsewhere: (count: number, rest: number) =>
      rest === 0 ? t(CUT.elsewhere, { count }) : t(CUT.elsewhereSome, { count, rest }),
    cutRaise: (short: boolean) => t(short ? CUT.raiseShort : CUT.raise),
    cutMove: (thing: ObjectKind) => t(CUT.move, { thing: nameInLine(kindName(thing)) }),
    /** An inverter or a battery in the way: moved in the Wiring step. */
    moveStood: { box: t(CUT.moveBox), battery: t(CUT.moveBattery) },
    /** In the Objects or the Structure step: what a person put over a battery, or over an inverter. */
    onBattery: (what: ObjectKind | 'walkway'): TranslatedText =>
      what === 'walkway'
        ? t(CUT.walkOnBattery)
        : t(CUT.onBattery, { thing: nameInLine(kindName(what)) }),
    onBox: (what: ObjectKind | 'walkway'): TranslatedText =>
      what === 'walkway' ? t(CUT.walkOnBox) : t(CUT.onBox, { thing: nameInLine(kindName(what)) }),
    cutLook: t(CUT.look),
    /** The way to what is wrong, where the edge gap alone is. */
    changeEdgeGap: t(CUT.edgeGap),
    toCheck: (count: number) => t(CUT.toCheck, { count }),
    backToPanels: t(CUT.back),
  };
}
