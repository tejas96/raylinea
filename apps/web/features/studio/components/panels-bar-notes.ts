import { type BarFacts, type BarView, message } from './bar-view';
import { panelName } from './panel-name';

/** What the Panels step says over the canvas, here or in another step. */
export function panelNotes({ studio, words }: BarFacts): BarView[] {
  // One thing at the foot at a time: over a card of the Wiring step, its own red word, the BOM or what the
  // customer sees, it waits.
  if (studio.result.footOpen) return [];
  const { footOpen, bar } = studio.wiring;
  if (studio.step === 'wiring' && (footOpen || (bar !== null && bar.red !== null))) return [];
  const notes: BarView[] = [];
  // A change here left placed panels with no place: said here, and answered in their own step. The Result
  // step's own card says it as long as they stand.
  const { cutNote, cutCount, moves: panels } = studio.panels;
  if (cutNote && studio.step !== 'result') {
    notes.push(
      message('panels-cut', {
        tone: 'warning',
        line: words.panel.cutTitle(cutCount),
        act: { label: words.panel.cutLook, onPress: panels.comeBack },
        onClose: panels.cutSeen,
        fades: false,
      }),
    );
  }
  // Why the row in hand went no further, and the one way to have it there all the same.
  const { row, rowMoves } = studio.panels;
  const stop = row?.stop ?? null;
  const many = (row?.rows ?? 0) > 1;
  if (stop !== null) {
    notes.push(
      message('row-stop', {
        tone: 'warning',
        line: words.panel.rowStop(stop.why, stop.kind, stop.opens, many),
        ...(stop.raises
          ? { act: { label: words.panel.rowRaise, onPress: rowMoves.raiseOver } }
          : {}),
        onClose: rowMoves.stopSeen,
      }),
    );
  }
  // It stays where it was put: what it does to the customer's hot water is said once.
  if (row?.shadesHeater === true) {
    notes.push(message('row-heater', { tone: 'warning', line: words.panel.rowShadesHeater(many) }));
  }
  return notes;
}

/**
 * The catalog moved on since this design took its copy: said once, and taken over on a yes alone. It
 * stands until it is answered, and waits while a change asks its own question at the foot.
 */
export function panelNews({ studio, words, format }: BarFacts): BarView[] {
  const { news, moves } = studio.panels;
  if (news === null || studio.step !== 'panels' || studio.steelAsk !== null) return [];
  return [
    message('panels-news', {
      tone: 'warning',
      line: words.panel.news(news.what, panelName(format, news.brand, news.watt)),
      ...(news.what === 'numbers'
        ? { act: { label: words.panel.newsUse, onPress: moves.useNews } }
        : {}),
      onClose: moves.newsSeen,
      fades: false,
    }),
  ];
}
