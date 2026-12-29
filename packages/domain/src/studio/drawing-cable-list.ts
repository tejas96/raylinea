import type { CableMarked } from './drawing-electric';
import type { CableWords } from './drawing-electric-words';
import type { Grid, GridCell, GridColumn } from './drawing-tables';

/** The list of every cable, what is wrong in red: whole on the cable schedule, and beside the diagram without what only a fitter reads. */
export function cableGrid(cables: readonly CableMarked[], words: CableWords, whole: boolean): Grid {
  const { heads, title } = words.list;
  const columns: readonly GridColumn[] = [
    { head: heads.cable, share: 0.55, side: 'start', bold: true },
    { head: heads.way, share: whole ? 2.1 : 1.95, side: 'start' },
    { head: heads.size, share: whole ? 1.2 : 1.05, side: 'start' },
    { head: heads.made, share: whole ? 1.5 : 1.05, side: 'start' },
    { head: heads.metres, share: whole ? 0.75 : 0.6, side: 'end' },
    ...(whole
      ? ([
          { head: heads.loss, share: 0.7, side: 'end' },
          { head: heads.pipe, share: 0.9, side: 'end' },
        ] as const)
      : []),
  ];
  const wayOf = (goes: CableMarked['goes']): string =>
    whole && goes.from === 'earth' ? words.wires(words.goes(goes), goes.wires) : words.goes(goes);
  const said = (text: string, wrong: boolean): GridCell => (wrong ? { warns: text } : text);
  return {
    ...{ title, columns },
    rows: cables.map(({ mark, goes, made, metres, lossPercent, state, pipe }) => [
      ...[`W${mark}`, wayOf(goes), said(words.size(made), state === 'cannot')],
      words.made(made),
      metres === null ? { warns: words.lost } : words.metres(metres),
      ...(whole ? [said(words.percent(lossPercent), state === 'loses'), words.pipe(pipe)] : []),
    ]),
  };
}
