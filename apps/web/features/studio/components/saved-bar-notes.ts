import { type BarFacts, type BarView, message } from './bar-view';

type LostChange = NonNullable<BarFacts['studio']['lostChange']>;

const lostChangeLine = (lost: LostChange, { words, format }: BarFacts) => {
  if (lost.kind === 'saved_since') {
    return words.savedFirst(lost.by?.name ?? null, format.clockAt(lost.at));
  }
  return lost.kind === 'drawn_over' ? words.lostChangeWaits : words.lostChange;
};

/**
 * The change a lost login kept from being saved: used, or left. × leaves it, and says so; one with no way
 * back in is only told.
 */
function lostChangeNote(facts: BarFacts): BarView[] {
  const { words } = facts;
  const lost = facts.studio.lostChange;
  if (lost === null) return [];
  const usable = lost.kind === 'ready' || lost.kind === 'drawn_over';
  return [
    message('lost-change', {
      tone: 'warning',
      line: lostChangeLine(lost, facts),
      act: lost.kind === 'ready' ? { label: words.useIt, onPress: lost.use } : null,
      onClose: lost.leave,
      closeLabel: usable ? words.leaveIt : words.closeCard,
      fades: false,
    }),
  ];
}

/** What did not get saved, or can no longer be: a lost login's change, someone who saved first, a closed lead. */
export function savedNotes(facts: BarFacts): BarView[] {
  const { studio, words, format } = facts;
  const { saving, moves } = studio;
  const notes = lostChangeNote(facts);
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
    // × only puts it away: the head's mark still says the design is view only.
    notes.push(message('closed', { tone: 'warning', line: words.closed }));
  }
  return notes;
}
