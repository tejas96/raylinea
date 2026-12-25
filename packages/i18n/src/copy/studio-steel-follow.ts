import type { TranslatedText } from '@raylinea/contracts';
import type { SteelAwayNumbers, SteelLost } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { assembled } from './assembled';
import { listOf } from './list-of';
import { studioSteelEngineerWords } from './studio-steel-engineer';
import { studioSteelFramesWords } from './studio-steel-frames';

type T = Translator['t'];

/**
 * The steel following the panels: what changed while the Structure step was away, and
 * the question a change asks before it takes steel a person changed by hand. Rows are named by their
 * numbers; past four, they are counted.
 */
const AWAY = {
  fresh: /*i18n*/ {
    id: '{count, plural, one {The panels changed while you were away: row {rows} has new steel.} other {The panels changed while you were away: rows {rows} have new steel.}}',
  },
  freshShort: /*i18n*/ {
    id: '{count, plural, one {The panels changed: row {rows} has new steel.} other {The panels changed: rows {rows} have new steel.}}',
  },
  freshMany: /*i18n*/ { id: 'The panels changed: {count} rows have new steel.' },
  kept: /*i18n*/ {
    id: '{count, plural, one {Row {rows} moved or changed. The steel you changed on it stays: check its legs.} other {Rows {rows} moved or changed. The steel you changed on them stays: check their legs.}}',
  },
  keptMany: /*i18n*/ {
    id: '{count} rows you changed moved or changed. Your steel on them stays: check their legs.',
  },
  older: /*i18n*/ {
    id: '{count, plural, one {Row {rows} was changed on an older app: a leg you placed may be gone. Look at it.} other {Rows {rows} were changed on an older app: legs you placed may be gone. Look at them.}}',
  },
  olderMany: /*i18n*/ {
    id: '{count} rows you changed were changed on an older app: legs you placed may be gone. Look at them.',
  },
  gone: /*i18n*/ {
    id: '{count, plural, one {A row is gone with its panels.} other {# rows are gone with their panels.}}',
  },
  show: /*i18n*/ { id: 'Show' },
} as const;

const ASK = {
  rows: /*i18n*/ {
    id: '{count, plural, one {Row {rows} has steel you changed} other {Rows {rows} have steel you changed}}',
  },
  rowsMany: /*i18n*/ { id: '{count} rows have steel you changed' },
  nowHas: /*i18n*/ {
    id: '{count, plural, one {Row {row} now has # panel} other {Row {row} now has # panels}}',
  },
  laidAgain: /*i18n*/ {
    id: '{count, plural, one {# row has steel you changed. Lay again and lose it?} other {# rows have steel you changed. Lay again and lose it?}}',
  },
  deleted: /*i18n*/ {
    id: '{count, plural, one {Row {rows} has steel you changed. Delete it with its panels?} other {Rows {rows} have steel you changed. Delete them with their panels?}}',
  },
  roof: /*i18n*/ { id: 'Delete the roof and the steel you changed on it?' },
  /** The same sentence in the Panels step and the Structure step; lines, as a row's sheet counts legs. */
  legLines: /*i18n*/ {
    id: '{count, plural, one {You changed # line of legs there by hand.} other {You changed # lines of legs there by hand.}}',
  },
  handOnly: /*i18n*/ { id: 'You changed the steel there by hand.' },
  keep: /*i18n*/ { id: 'Keep them: only what has no panel over it goes.' },
  putBack: /*i18n*/ { id: '× puts the panels back.' },
  goneBack: /*i18n*/ { id: '× puts them back as they were.' },
  others: /*i18n*/ {
    id: '{count, plural, one {The other row needs nothing.} other {The other # rows need nothing.}}',
  },
  makeNew: /*i18n*/ { id: 'Make it new' },
  keepLegs: /*i18n*/ { id: 'Keep my legs' },
  layAgain: /*i18n*/ { id: 'Lay again' },
  delete: /*i18n*/ { id: 'Delete' },
} as const;

/** Past this many rows a line counts them instead of naming each. */
const NAMED_MOST = 4;

/** Row numbers as one phrase: "3 and 6". */
const rowsOf = (t: T, numbers: readonly number[]): TranslatedText =>
  listOf(
    t,
    numbers.map((n) => assembled(String(n))),
  );

/** The one note of what changed while away, each kind its own sentence; `short` for a phone. */
function awayLine(t: T, { fresh, kept, older, gone }: SteelAwayNumbers, short: boolean) {
  const lines: TranslatedText[] = [];
  if (fresh.length > NAMED_MOST) lines.push(t(AWAY.freshMany, { count: fresh.length }));
  else if (fresh.length > 0)
    lines.push(
      t(short ? AWAY.freshShort : AWAY.fresh, { count: fresh.length, rows: rowsOf(t, fresh) }),
    );
  if (kept.length > NAMED_MOST) lines.push(t(AWAY.keptMany, { count: kept.length }));
  else if (kept.length > 0) lines.push(t(AWAY.kept, { count: kept.length, rows: rowsOf(t, kept) }));
  if (older.length > NAMED_MOST) lines.push(t(AWAY.olderMany, { count: older.length }));
  else if (older.length > 0)
    lines.push(t(AWAY.older, { count: older.length, rows: rowsOf(t, older) }));
  if (gone > 0) lines.push(t(AWAY.gone, { count: gone }));
  return assembled(lines.join(' '));
}

/** The question's title: in the Structure step a row still standing says its panels now. */
function askTitle(t: T, lost: SteelLost, structure: boolean): TranslatedText {
  const count = lost.rows.length;
  const rows = rowsOf(t, lost.numbers);
  const [row = 0] = lost.numbers;
  switch (lost.why) {
    case 'roof':
      return t(ASK.roof);
    case 'laid_again':
      return t(ASK.laidAgain, { count });
    case 'deleted':
      return count > NAMED_MOST ? t(ASK.rowsMany, { count }) : t(ASK.deleted, { count, rows });
    case 'changed':
      if (structure && lost.panels !== null)
        return t(ASK.nowHas, { count: lost.panels, row: assembled(String(row)) });
      return count > NAMED_MOST ? t(ASK.rowsMany, { count }) : t(ASK.rows, { count, rows });
  }
}

/** The question's lines: what a hand made there, what each answer keeps, and what × does. */
function askLines(t: T, lost: SteelLost, structure: boolean): TranslatedText[] {
  const hand = lost.legLines === 0 ? t(ASK.handOnly) : t(ASK.legLines, { count: lost.legLines });
  if (lost.why !== 'changed') return [hand, t(ASK.goneBack)];
  const after = structure
    ? lost.others > 0
      ? t(ASK.others, { count: lost.others })
      : null
    : t(ASK.putBack);
  return after === null ? [hand, t(ASK.keep)] : [hand, assembled(`${t(ASK.keep)} ${after}`)];
}

export function studioSteelFollowWords(t: T) {
  return {
    /** The note of what changed while the step was away. */
    away: (named: SteelAwayNumbers, short: boolean) => awayLine(t, named, short),
    show: t(AWAY.show),
    /** The question a change asks before it takes steel a hand changed; `structure`: asked there. */
    askTitle: (lost: SteelLost, structure: boolean) => askTitle(t, lost, structure),
    askLines: (lost: SteelLost, structure: boolean) => askLines(t, lost, structure),
    makeNew: t(ASK.makeNew),
    keepLegs: t(ASK.keepLegs),
    /** The one act of a question whose rows are all gone, by what the change was. */
    goOn: (why: SteelLost['why']) => t(why === 'laid_again' ? ASK.layAgain : ASK.delete),
    frames: studioSteelFramesWords(t),
    engineer: studioSteelEngineerWords(t),
  };
}
