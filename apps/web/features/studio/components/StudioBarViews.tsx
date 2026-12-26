'use client';
import type { StudioEditing } from '@raylinea/data/react';
import type { RoofBar, StepInHand } from '@raylinea/domain';
import { type BarFacts, type BarView, message } from './bar-view';
import { lineUpNote } from './line-up-bar-message';
import { objectsCandidate } from './objects-bar-note';
import { panelNews, panelNotes } from './panels-bar-notes';
import { roofsMoment } from './roof-bar-status';
import { roofWordsShown } from './roof-words-shown';
import { StudioKindChips } from './StudioKindChips';
import { RoundChip } from './StudioRoofCurves';
import { saidId } from './said-id';
import { siteBarMessage } from './site-bar-message';

/** The stairs' moment, at rest with nothing else to say: the ask, or a line. */
function stairsMessage(bar: Extract<RoofBar, { kind: 'roofs' }>, facts: BarFacts): BarView | null {
  const { studio, words } = facts;
  const moment = studio.stairsMoment;
  // The question waits until nothing is in hand: no drag, no length, no roof picked, and the
  // picture not being lined up — it asks, so it would cover Match a corner's steps.
  const quiet =
    bar.said === null &&
    bar.live === null &&
    bar.sizing === null &&
    bar.picked === null &&
    studio.job === 'looking' &&
    !studio.lineUp.sheet.open;
  if (moment === null || !quiet || facts.view !== 'top') return null;
  if (moment === 'ask') {
    return message('stairs', {
      tone: 'info',
      line: words.stairsAsk,
      act: { label: words.stairsPlace, onPress: studio.moves.placeStairs },
      // Closing the question is the Skip it held.
      onClose: studio.moves.skipStairs,
      closeLabel: words.stairsSkip,
    });
  }
  // Tapping an edge and moving the mark are a job in hand; a guessed place is said and goes.
  return message('stairs', {
    tone: 'info',
    line: words.stairsLine(moment),
    fades: moment === 'guessed',
  });
}

/** With a roof: a roof just closed asks its kind, with its chips; else a moment's words. */
function roofsMessage(bar: Extract<RoofBar, { kind: 'roofs' }>, facts: BarFacts): BarView | null {
  const { words, format, units, studio, view } = facts;
  const shown = roofWordsShown(format, units, studio.startHeightM, studio.roofNames);
  const line = view === 'top' ? studio.kindLine : null;
  const kind = line === null ? null : words.kindLine(line, shown);
  if (kind !== null) {
    return message('kind', {
      tone: 'info',
      line: kind.line,
      chips: (
        <>
          <StudioKindChips
            name={kind.chipsName}
            chips={kind.chips}
            onChoose={studio.moves.chooseKind}
          />
          <RoundChip studio={studio} words={words} />
        </>
      ),
    });
  }
  // A roof just closed alone, its taps on one circle: the line offers Round.
  if (view === 'top' && studio.roundOffer !== null && bar.said?.kind === 'closed') {
    return message('kind', {
      tone: 'info',
      line: words.roofLine(bar.said, null, shown) ?? words.round,
      chips: <RoundChip studio={studio} words={words} />,
    });
  }
  const stairs = stairsMessage(bar, facts);
  if (stairs !== null) return stairs;
  const moment = roofsMoment(bar, facts, shown);
  if (moment === null) return null;
  // A refusal, live or just said, is an error; it stays while it holds. A drag, or a length in the
  // box, is a job in hand: its line stays while it lasts.
  const dragging = studio.job === 'dragging' || studio.job === 'moving';
  const inHand = bar.live !== null || bar.sizing !== null || dragging;
  return message(`roofs-${saidId(bar.said)}`, {
    tone: bar.bad || bar.live !== null ? 'error' : 'info',
    line: moment,
    fades: !inHand && !bar.bad,
    once: bar.said !== null && !inHand && !bar.bad && bar.live === null,
  });
}

/**
 * Before a roof: how to draw one, for an editor with a picture; with no picture, why, and the way
 * in by typing the size; and what was said when the last roof was just deleted.
 */
function startMessage(facts: BarFacts, editor: boolean): BarView | null {
  const { words, studio, format, units } = facts;
  const { picture, bar } = studio;
  const said = bar?.kind === 'start' ? bar.said : null;
  if (said !== null) {
    const deleted = words.roofLine(
      said,
      null,
      roofWordsShown(format, units, studio.startHeightM, studio.roofNames),
    );
    if (deleted !== null) {
      return message(`start-${saidId(said)}`, { tone: 'info', line: deleted, once: true });
    }
  }
  if (picture.kind !== 'none') {
    // An empty design: the pencil alone does not say what to do. Its own act is on the screen, so
    // the line has none; it stays until drawing starts. While the street photo's own hint shows at
    // the foot, this one waits: one note at a time.
    if (!editor || bar?.kind !== 'start' || facts.road) return null;
    const ground = studio.read.kind === 'ready' && studio.read.value.design.mount === 'ground';
    return message('start-hint', { tone: 'info', line: words.startHint(ground), fades: false });
  }
  // The pencil is the one door to drawing; with no picture, typing the size is the way in.
  return message('no-picture', {
    tone: picture.reason === 'picked' ? 'info' : 'warning',
    line: words.noPictureWhy(picture.reason),
    act:
      picture.retry === null
        ? { label: words.typeSize, onPress: studio.moves.typeSize }
        : { label: words.tryAgain, onPress: picture.retry },
  });
}

/** Panels their roof does not hold, said in the Roof step: *Look at the frames* opens Structure. */
function heldNotes({ studio, words }: BarFacts): BarView[] {
  if (studio.rowsHeld === null) return [];
  const { hold, panels, look, seen } = studio.rowsHeld;
  const said = words.steel.ask.held;
  return [
    message('rows-held', {
      tone: 'warning',
      line: said.panels(hold, panels),
      act: { label: said.look, onPress: look },
      onClose: seen,
    }),
  ];
}

/** The notes that were over the canvas: someone saved first, the lead is closed, a newer picture. */
function noteMessages(facts: BarFacts): BarView[] {
  const { studio, words, format } = facts;
  const { saving, moves } = studio;
  const notes: BarView[] = [];
  if (saving.kind === 'saved-first') {
    notes.push(
      message('saved-first', {
        tone: 'warning',
        line: words.savedFirst(saving.savedBy?.name ?? null, format.clockAt(saving.savedAt)),
        act: { label: words.openTheirs, onPress: moves.openTheirs },
        closable: false,
      }),
    );
  }
  if (saving.kind === 'closed') {
    // × only puts it away: the head's mark still says the design is view only (owner, 29 Nov).
    notes.push(message('closed', { tone: 'warning', line: words.closed }));
  }
  // A change refused for the save's size; the Objects step says it in its own note.
  const full = { tone: 'warning', line: words.designFull, onClose: moves.closeFull } as const;
  if (studio.designFull && studio.step !== 'objects') notes.push(message('design-full', full));
  if (studio.boxInWay !== null) {
    const { thing, what } = studio.boxInWay;
    const { moves } = studio.panels;
    const battery = thing.of === 'battery';
    notes.push(
      message('box-in-way', {
        tone: 'error',
        line: battery ? words.panel.onBattery(what) : words.panel.onBox(what),
        act: {
          label: words.panel.moveStood[thing.of],
          onPress: () => moves.changeAt({ stood: thing }),
        },
        closable: false,
      }),
    );
  }
  notes.push(...heldNotes(facts), ...panelNotes(facts));
  if (studio.pictureUpdated) {
    // Closing it is the Checked it held.
    notes.push(
      message('picture-updated', {
        tone: 'info',
        line: words.pictureUpdated,
        onClose: moves.pictureChecked,
        fades: false,
      }),
    );
  }
  if (studio.magnetRefused) {
    notes.push(
      message('magnet', {
        tone: 'error',
        line: words.magnetNotSaved,
        act: { label: words.tryAgain, onPress: moves.retryMagnet },
      }),
    );
  }
  // The last: of two that matter as much the first shows, so what a person just did is said before it.
  return [...notes, ...panelNews(facts)];
}

/** A reader who may not change the design, or focus mode's words alone: nothing to press. */
function wordsOnly(messages: readonly BarView[]): BarView[] {
  return messages.map((shown) => ({
    ...shown,
    act: null,
    chips: null,
    onClose: null,
    closeLabel: null,
    asks: false,
  }));
}

/** The Objects step's one note (`objects-bar-note.tsx`), or none. */
function objectsMessage(facts: BarFacts): BarView | null {
  const candidate = objectsCandidate(facts.studio, facts.words, (metres) =>
    facts.format.roofHeight(metres, facts.units),
  );
  return candidate === null ? null : message('objects', candidate);
}

/** The key of what Undo and Redo say in a later step: an answer to a press, so it shows over the step's bar. */
export const isWalkedKey = (key: string): boolean => key.startsWith('walked-');

/** Undo or Redo of a change another step made, or Result itself: that step's name, or that it waits there. */
function walkedMessage({ studio, words, format, units }: BarFacts): BarView | null {
  const { bar, step } = studio;
  const said = bar?.kind === 'roofs' || bar?.kind === 'start' ? bar.said : null;
  const walked =
    said?.kind === 'walk_waits' ||
    ((said?.kind === 'undone' || said?.kind === 'redone') && said.step !== null);
  if (step === 'roof' || said === null || !walked) return null;
  // The open BOM says itself what of it was taken back, and shows what Redo puts back.
  if (studio.result.list !== null && said.step === 'result') return null;
  const shown = roofWordsShown(format, units, studio.startHeightM, studio.roofNames);
  const line = words.roofLine(said, null, shown);
  return line === null
    ? null
    : message(`walked-${saidId(said)}`, { tone: 'info', line, once: true, answers: true });
}

/** What each step has to say now, when nothing more pressing is said. */
const STEP_MOMENT: Readonly<
  Record<StepInHand, (facts: BarFacts, editor: boolean) => BarView | null>
> = {
  roof: (facts, editor) =>
    facts.studio.bar?.kind === 'roofs'
      ? roofsMessage(facts.studio.bar, facts)
      : startMessage(facts, editor),
  objects: objectsMessage,
  panels: () => null,
  // The Structure step's foot says its own lines (`StudioSteelBar`).
  structure: () => null,
  // So does the Wiring step's (`StudioWiringBar`), and the Result step's (`StudioResultBar`).
  wiring: () => null,
  result: () => null,
};

/**
 * The messages for the studio as it stands — none when there is nothing to say, and then the bar
 * is not there; the bar shows the worst. A reader who may not change the design, and focus mode's
 * words alone, get the words with nothing to press.
 */
export function barMessagesOf(editing: StudioEditing, facts: BarFacts): BarView[] {
  const { studio, words } = facts;
  if (facts.part === 'hidden') return [];
  const { say, sayWaits } = studio.own;
  // What Undo said goes by itself, and what the step has to say shows again behind it.
  const moments =
    say !== null
      ? [message('own', { tone: 'info', line: words.ownSay(say), fades: !sayWaits })]
      : [walkedMessage(facts), STEP_MOMENT[studio.step](facts, editing.kind === 'editor')].filter(
          (moment) => moment !== null,
        );
  // A question in hand (a new roof's kind, the stairs) keeps the bar: the site's own question
  // waits, and shows once it is answered.
  const site = moments.some(({ asks }) => asks)
    ? null
    : siteBarMessage(studio, words, facts.format, editing.kind === 'editor');
  // The line-up's note on the straight-down picture, said once; Match a corner's two steps.
  const lined = lineUpNote(studio, words, editing);
  const messages = [
    ...noteMessages(facts),
    ...(lined === null ? [] : [message(lined.tag, lined)]),
    ...moments,
    ...(site === null ? [] : [message(site.tag, site)]),
  ];
  if (editing.kind === 'editor' && facts.part !== 'status') return messages;
  return wordsOnly(messages);
}

/**
 * While a job holds the foot (drawing, the size card, a roof's sheet), only what must not wait is
 * said, above it: someone saved first, the lead is closed, a pick that did not save, and in the Objects
 * step why the act just pressed did nothing.
 */
export function alertMessagesOf(editing: StudioEditing, facts: BarFacts): BarView[] {
  const answer = facts.studio.step === 'objects' ? objectsMessage(facts) : null;
  const alerts = noteMessages(facts).filter((shown) => shown.tone !== 'info');
  if (answer?.answers === true) alerts.push(answer);
  return editing.kind === 'editor' ? alerts : wordsOnly(alerts);
}
