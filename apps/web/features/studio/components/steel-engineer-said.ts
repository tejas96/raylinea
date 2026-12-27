import type { EngineerFault } from '@raylinea/data/react';
import {
  type EngineerNote,
  type EngineerStart,
  type MeasurementSystem,
  STEEL_NOTE_ORDER,
  type SteelCardNote,
} from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import type { MarketFormat } from '@raylinea/ui';
import { faultFiguresOf, noteFiguresOf } from './steel-note-line';

/** What the engineer's lines say: the list of the Structure step, and what is checked before a sign. */

export interface EngineerSaid {
  readonly fact: string;
  /** What it means, where that is more than where it is from. */
  readonly more: string | null;
  readonly from: string;
}

const CARD_NOTES: ReadonlySet<string> = new Set(STEEL_NOTE_ORDER);
const isCardNote = (note: EngineerNote): note is SteelCardNote => CARD_NOTES.has(note.kind);

/** An extra note's figures, in the reader's format, by the names its words read. */
function noteFigures(
  note: EngineerNote,
  words: StudioCanvasWords,
  format: MarketFormat,
  units: MeasurementSystem,
): Readonly<Record<string, string>> {
  switch (note.kind) {
    case 'low_edge':
      return { least: format.steelLength(note.leastM, units) };
    case 'walk_under':
      return note.freeM === null ? {} : { free: format.steelLength(note.freeM, units) };
    case 'railless':
      return { sheet: format.withUnit(note.sheetMm, 'mm'), rib: format.withUnit(note.ribMm, 'mm') };
    case 'cable':
      return note.anchor === null ? {} : { anchor: words.steel.roofs.sheets.pull(note.anchor) };
    case 'caps':
      return { stub: `${note.stubMm[0]} × ${format.withUnit(note.stubMm[1], 'mm')}` };
    case 'cleats':
      return {
        plates: note.plates
          .map(([wide, long, thick]) => `${wide} × ${long} × ${format.withUnit(thick, 'mm')}`)
          .join(', '),
        bolt: `M${note.d}`,
      };
    case 'rods':
      return {
        rods: note.rods
          .map(({ heightM, over }, i) =>
            words.steel.follow.engineer.rod(
              i + 1,
              format.steelLength(heightM, units),
              over === null
                ? null
                : { length: format.steelLength(Math.abs(over.m), units), lower: over.low },
            ),
          )
          .join('. '),
      };
    case 'soil':
      return {
        depth: format.withUnit(note.mm, 'mm'),
        kg: format.withUnit(Math.round(note.kgM2), 'kg'),
        per: format.withUnit(note.perKg, 'kg'),
      };
    default:
      return {};
  }
}

/** A note the design raised: the card's own with what it means, any other with where it is from. */
export function engineerNoteSaid(
  note: EngineerNote,
  words: StudioCanvasWords,
  format: MarketFormat,
  units: MeasurementSystem,
): EngineerSaid {
  const said = words.steel.follow.engineer;
  if (isCardNote(note)) {
    const figures = noteFiguresOf(note, format, units);
    return {
      fact: words.steel.noteLine(note, figures),
      more: words.steel.noteWhy(note, figures),
      from: said.noteFrom(note.kind),
    };
  }
  const [fact = '', from = ''] = said.note(note, noteFigures(note, words, format, units));
  return { fact, more: null, from };
}

/** A place the checker marked: its row and leg, what is there, and what the rule asks. */
export function engineerFaultSaid(
  { marks }: EngineerFault,
  sagRodM: number,
  words: StudioCanvasWords,
  format: MarketFormat,
  units: MeasurementSystem,
): EngineerSaid {
  const { fault } = marks;
  const past = fault.kind === 'span' && fault.m > sagRodM;
  const sag = format.steelLength(sagRodM, units);
  const figures = { ...faultFiguresOf(fault, format, units), sag };
  const [fact, from] = words.steel.follow.engineer.checked.fault(marks, figures, past);
  return { fact, more: null, from };
}

/** The numbers a design starts from until a person sets them. */
export function engineerStartsSaid(
  starts: readonly EngineerStart[],
  torqueNm: number | null,
  words: StudioCanvasWords,
): EngineerSaid {
  const said = words.steel.follow.engineer;
  const count = starts.length + (torqueNm === null ? 0 : 1);
  return {
    fact: said.starts(count),
    more: said.startsNamed(starts, torqueNm),
    from: said.startsFrom,
  };
}
