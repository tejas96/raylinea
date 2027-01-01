import type { ResultNote } from '@raylinea/data/react';
import type { StudioCanvasWords, WiringFigures } from '@raylinea/i18n';

interface NoteSaid {
  readonly titles: readonly string[];
  readonly lines: readonly string[];
}

/** The warnings of the site: one alone says why too; of several the titles are enough. */
function siteSaid(
  { faults }: Extract<ResultNote, { kind: 'site' }>,
  words: StudioCanvasWords,
  say: WiringFigures,
): NoteSaid {
  const each = faults.map((fault) => words.wiring.fault.said(fault, 1, say));
  const why = each.length === 1 ? each.flatMap(({ line }) => line ?? []) : [];
  return { titles: each.map(({ title }) => title), lines: why };
}

/** What a note says: its title, and the lines after it. A part left out has its lines alone. */
export function resultNoteSaid(
  note: ResultNote,
  words: StudioCanvasWords,
  say: WiringFigures,
): NoteSaid {
  const { note: said } = words.result;
  switch (note.kind) {
    case 'unfit':
      return { titles: [said.unfit(note.count)], lines: [said.counted(note.count)] };
    case 'hold':
      return { titles: [said.hold(note.count)], lines: [] };
    case 'to_check':
      return { titles: [said.toCheck(note.count, note.step)], lines: [] };
    case 'faults':
      return { titles: [said.faults(note.count, note.step)], lines: [] };
    case 'failed':
      return { titles: [said.failed(note.step)], lines: [] };
    case 'no_meter':
      return { titles: [said.noMeter], lines: [] };
    case 'not_done':
      return {
        titles: [said.notDone(note.step, note.also)],
        lines: [said.missing(note.step)],
      };
    case 'free':
      return { titles: [words.wiring.bar.free(note.count)], lines: [] };
    case 'site':
      return siteSaid(note, words, say);
    case 'left':
      return { titles: [], lines: note.left.map(words.bom.left) };
  }
}

/** The note as the sentences of a paper. */
export function resultNoteSentences(...note: Parameters<typeof resultNoteSaid>): readonly string[] {
  const { titles, lines } = resultNoteSaid(...note);
  const [title] = titles;
  if (title === undefined || lines.length === 0 || titles.length > 1) return [...titles, ...lines];
  return [`${title}${title.endsWith('.') ? '' : '.'} ${lines.join(' ')}`];
}
