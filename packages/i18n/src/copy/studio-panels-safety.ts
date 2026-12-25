import type { TranslatedText } from '@raylinea/contracts';
import type { SafetyKind } from '@raylinea/domain';
import type { Translator } from '../runtime';

type T = Translator['t'];

/** Safety and free space: its six pictures, the line while one is put on, and its card. */
const SAFETY = {
  title: /*i18n*/ { id: 'Safety and free space' },
  walkway: /*i18n*/ { id: 'Walkway' },
  walkwayWidth: /*i18n*/ { id: 'Walkway width' },
  walkwayGreen: /*i18n*/ { id: 'Green is where people can walk.' },
  newRows: /*i18n*/ { id: 'Only new rows keep this width.' },
  layout: /*i18n*/ { id: 'Change the layout' },
  edgeGap: /*i18n*/ { id: 'Edge gap {gap}' },
  done: /*i18n*/ { id: 'Done' },
  delete: /*i18n*/ { id: 'Delete' },
  height: /*i18n*/ { id: 'Height' },
  railAll: /*i18n*/ { id: 'All open edges' },
  railNone: /*i18n*/ { id: 'Every edge has a wall or a rail.' },
  railWall: /*i18n*/ { id: 'This edge has a wall.' },
  addRail: /*i18n*/ { id: 'Add a rail' },
  setWall: /*i18n*/ { id: 'Set its height' },
  seeHeight: /*i18n*/ { id: 'Check the height' },
  long: /*i18n*/ { id: '{length} long' },
  standing: /*i18n*/ { id: '{count, number} on the roof' },
} as const;

const NAME: Readonly<Record<SafetyKind, { id: string }>> = {
  rail: /*i18n*/ { id: 'Safety rail' },
  lifeline: /*i18n*/ { id: 'Lifeline' },
  rod: /*i18n*/ { id: 'Lightning arrestor (LA)' },
  area: /*i18n*/ { id: 'No panels here' },
};

const ASK: Readonly<Record<SafetyKind, readonly [{ id: string }, { id: string }]>> = {
  rail: [
    /*i18n*/ { id: 'Tap an edge of the roof. Tap a rail to take it off.' },
    /*i18n*/ { id: 'Tap an edge of the roof' },
  ],
  lifeline: [
    /*i18n*/ { id: 'Drag on the roof from one end of the lifeline to the other.' },
    /*i18n*/ { id: 'Drag from end to end' },
  ],
  rod: [
    /*i18n*/ { id: 'Tap the place where the rod stands.' },
    /*i18n*/ { id: 'Tap where the rod stands' },
  ],
  area: [
    /*i18n*/ { id: 'Drag over the place to keep free of panels.' },
    /*i18n*/ { id: 'Drag over the place to keep free' },
  ],
};

export function studioPanelsSafetyWords(t: T) {
  return {
    safety: t(SAFETY.title),
    walkway: t(SAFETY.walkway),
    walkwayWidth: t(SAFETY.walkwayWidth),
    walkwayGreen: t(SAFETY.walkwayGreen),
    /** Beside *Change the layout*: the rows that stand keep the width they were laid with. */
    walkwayNewRows: t(SAFETY.newRows),
    walkwayLayout: t(SAFETY.layout),
    edgeGap: (gap: string) => t(SAFETY.edgeGap, { gap }),
    safetyName: (kind: SafetyKind) => t(NAME[kind]),
    safetyAsk: (kind: SafetyKind, short: boolean): TranslatedText => t(ASK[kind][short ? 1 : 0]),
    safetyDone: t(SAFETY.done),
    safetyDelete: t(SAFETY.delete),
    safetyHeight: t(SAFETY.height),
    railAll: t(SAFETY.railAll),
    railNone: t(SAFETY.railNone),
    railWall: t(SAFETY.railWall),
    addRail: t(SAFETY.addRail),
    /** Beside the line that asks to check the wall. */
    setWall: t(SAFETY.setWall),
    seeHeight: t(SAFETY.seeHeight),
    safetyLong: (length: string) => t(SAFETY.long, { length }),
    safetyStanding: (count: number) => t(SAFETY.standing, { count }),
  };
}
