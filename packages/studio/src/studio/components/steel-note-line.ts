'use client';
import {
  type MeasurementSystem,
  type SteelCardNote,
  type SteelMarkedFault,
  TALL_FRAME_M,
} from '@raylinea/domain';
import type { NoteFigures, StudioCanvasWords } from '@raylinea/i18n';
import { type MarketFormat, useFormat } from '@raylinea/ui';
import { codeWindFigures } from './weather-units';

/**
 * A checker's mark in the reader's format: its length and the most (or least) its rule allows. An
 * anchor's depth and its distance from the slab's edge are steel's own sizes: mm.
 */
export function faultFiguresOf(
  fault: SteelMarkedFault,
  format: MarketFormat,
  units: MeasurementSystem,
): { readonly m: string; readonly most: string } {
  const length = (metres: number) => format.steelLength(metres, units);
  const mm = (value: number) => format.withUnit(value, 'mm');
  if (fault.kind === 'anchor_deep') return { m: mm(fault.mm), most: mm(fault.mostMm) };
  if (fault.kind === 'anchor_edge') return { m: mm(fault.mm), most: mm(fault.leastMm) };
  if (fault.kind === 'no_line') return { m: length(fault.x1 - fault.x0), most: '' };
  return {
    m: 'm' in fault ? length(fault.m) : '',
    most: 'most' in fault ? length(fault.most) : '',
  };
}

/**
 * A card note's figures in the reader's own format, by the names its words read: a
 * block's kilos, the height a tall frame stands over (`figure`); a
 * length the maker names (`m`), a bolt's depth and the most it may reach (`mm`, `most`), an anchor's
 * distance from the slab's edge and the least it keeps (`mm`, `least`); the checker's worst mark (`m`).
 * The card, the notes and the
 * engineer's list say them alike.
 */
export function noteFiguresOf(
  note: SteelCardNote,
  format: MarketFormat,
  units: MeasurementSystem,
): NoteFigures {
  if (note.kind === 'blocks') return { figure: format.withUnit(note.kg, 'kg') };
  if (note.kind === 'tall') return { figure: format.steelLength(TALL_FRAME_M, units) };
  if (note.kind === 'cyclones')
    return note.why.kind === 'wind' ? { ...codeWindFigures(format, note.why) } : {};
  if (note.kind === 'marked') return faultFiguresOf(note.worst.fault, format, units);
  if (note.kind !== 'engineer' && note.kind !== 'said') return {};
  const { say } = note;
  if (say.kind === 'bolt_deep' || say.kind === 'anchor_deep')
    return { mm: format.withUnit(say.mm, 'mm'), most: format.withUnit(say.mostMm, 'mm') };
  if (say.kind === 'anchor_edge')
    return { mm: format.withUnit(say.mm, 'mm'), least: format.withUnit(say.leastMm, 'mm') };
  if (say.kind === 'purlins_touch' || say.kind === 'ends_near')
    return { m: format.withUnit(say.mm, 'mm') };
  if (say.kind === 'end_no_room') return { m: format.steelLength(say.endM, units) };
  return 'm' in say ? { m: format.steelLength(say.m, units) } : {};
}

/** A note's line, its figures in the reader's own format. */
export function useNoteLine(words: StudioCanvasWords['steel'], units: MeasurementSystem) {
  const format = useFormat();
  return (note: SteelCardNote) => words.noteLine(note, noteFiguresOf(note, format, units));
}

/** What a note means, or what to do about it, its figures in the reader's own format. */
export function useNoteWhy(words: StudioCanvasWords['steel'], units: MeasurementSystem) {
  const format = useFormat();
  return (note: SteelCardNote) => words.noteWhy(note, noteFiguresOf(note, format, units));
}
