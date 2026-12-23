import type { TranslatedText } from '@raylinea/contracts';
import type { SteelCardNote } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { markedLine } from './studio-steel-checked';
import { type NoteFigures, saidLine } from './studio-steel-said';
import { saidWhy } from './studio-steel-said-why';

type T = Translator['t'];

/**
 * The Structure step's notes and its More (`T-M05-005`): what the app took as true, each
 * with one plain line on what it means. None says strong, safe or enough.
 */
const NOTE = {
  beams: /*i18n*/ { id: 'Beams below not known' },
  beamsWhy: /*i18n*/ { id: 'Tall legs may stand on the slab between beams.' },
  tall: /*i18n*/ {
    id: '{count, plural, one {# row stands} other {# rows stand}} over {height}',
  },
  tallWhy: /*i18n*/ { id: 'An engineer draws a frame this tall.' },
  slab: /*i18n*/ { id: 'Slab thickness not known' },
  slabWhy: /*i18n*/ {
    id: 'A bolt may go only part of the way into the slab. Measure it before anyone drills.',
  },
  blocks: /*i18n*/ {
    id: '{count, plural, one {# block puts {kg} on the roof} other {# blocks put {kg} on the roof}}',
  },
  blocksWhy: /*i18n*/ { id: 'Ask who built the house. Your engineer looks at it.' },
  moved: /*i18n*/ {
    id: '{count, plural, one {# line of legs moved off a thing on the roof} other {# lines of legs moved off things on the roof}}',
  },
  movedWhy: /*i18n*/ { id: 'Each moved the shortest way along its row.' },
  stuck: /*i18n*/ {
    id: '{count, plural, one {# leg has no free place} other {# legs have no free place}}',
  },
  stuckWhy: /*i18n*/ { id: 'A thing stands where it would go. Your engineer looks at it.' },
  notMade: /*i18n*/ {
    id: '{count, plural, one {# row gets no steel here yet} other {# rows get no steel here yet}}',
  },
  notMadeWhy: /*i18n*/ { id: 'The app has no frame for its roof yet.' },
  level: /*i18n*/ { id: 'The floor is taken as level' },
  levelWhy: /*i18n*/ { id: 'It may fall to a drain. Then each leg gets its own length.' },
  coat: /*i18n*/ { id: 'Is there paint or a waterproof coat?' },
  coatWhy: /*i18n*/ { id: 'Grout holds on bare concrete only.' },
  storms: /*i18n*/ { id: 'Cyclones passed near here: feet start tied to the slab' },
  windTied: /*i18n*/ { id: 'The code wind here is {wind}: feet start tied to the slab' },
  tiedWhy: /*i18n*/ { id: 'A start from the facts. Plain blocks are one tap away.' },
  /** The worst place the checker marked, and how many more. */
  markedMore: /*i18n*/ { id: '{line}, and {count, plural, one {# more} other {# more}}' },
  markedWhy: /*i18n*/ { id: 'For the engineer names each one, orange on the steel.' },
  title: /*i18n*/ { id: '{count, plural, one {# note} other {# notes}}' },
  more: /*i18n*/ { id: '{count, plural, one {# more note} other {# more notes}}' },
  took: /*i18n*/ { id: 'what the app took as true' },
  /** Beside a note a person answers: opens the place where it is set (`M22`). */
  setIt: /*i18n*/ { id: 'Set it' },
} as const;

const MORE = {
  title: /*i18n*/ { id: 'More' },
  change: /*i18n*/ { id: 'Change' },
  share: /*i18n*/ { id: 'See and share' },
  redoWhat: /*i18n*/ { id: 'what you just took back' },
  measure: /*i18n*/ { id: 'Measure' },
  measureWhat: /*i18n*/ { id: 'a length, an area or a height' },
  count: /*i18n*/ { id: '{count, plural, one {# note waits} other {# notes wait}}' },
} as const;

/** A note's own line, with the figures already in the reader's format. */
function noteLine(t: T, note: SteelCardNote, figures: NoteFigures): TranslatedText {
  const figure = figures.figure ?? '';
  switch (note.kind) {
    case 'beams':
      return t(NOTE.beams);
    case 'tall':
      return t(NOTE.tall, { count: note.rows, height: figure });
    case 'slab':
      return t(NOTE.slab);
    case 'blocks':
      return t(NOTE.blocks, { count: note.count, kg: figure });
    case 'moved':
      return t(NOTE.moved, { count: note.lines });
    case 'stuck':
      return t(NOTE.stuck, { count: note.legs });
    case 'not_made':
      return t(NOTE.notMade, { count: note.rows });
    case 'floor_level':
      return t(NOTE.level);
    case 'coat':
      return t(NOTE.coat);
    case 'cyclones':
      return note.why.kind === 'storms' ? t(NOTE.storms) : t(NOTE.windTied, { wind: figure });
    case 'marked': {
      const line = markedLine(t, note.worst, { m: figures.m ?? '' });
      return note.more === 0 ? line : t(NOTE.markedMore, { line, count: note.more });
    }
    default:
      return saidLine(t, note, figures);
  }
}

const WHY: Readonly<
  Record<Exclude<SteelCardNote['kind'], 'asked' | 'engineer' | 'said'>, { id: string }>
> = {
  beams: NOTE.beamsWhy,
  tall: NOTE.tallWhy,
  slab: NOTE.slabWhy,
  blocks: NOTE.blocksWhy,
  moved: NOTE.movedWhy,
  stuck: NOTE.stuckWhy,
  not_made: NOTE.notMadeWhy,
  floor_level: NOTE.levelWhy,
  coat: NOTE.coatWhy,
  cyclones: NOTE.tiedWhy,
  marked: NOTE.markedWhy,
};

export function studioSteelNotesWords(t: T) {
  return {
    /**
     * "64 blocks put 7,373 kg on the roof": `figures` are the note's figures already in the reader's
     * format — `figure`, the blocks' kilos together, the code wind of a cyclone note, or the height a tall frame
     * stands over; a line of the maker's by the names its words read (`m`, `mm`, `most`);
     * the length of the checker's worst mark (`m`).
     */
    noteLine: (note: SteelCardNote, figures: NoteFigures) => noteLine(t, note, figures),
    noteWhy: (note: SteelCardNote) =>
      note.kind === 'asked' || note.kind === 'engineer' || note.kind === 'said'
        ? saidWhy(t, note)
        : t(WHY[note.kind]),
    notesTitle: (count: number) => t(NOTE.title, { count }),
    notesMore: (count: number) => t(NOTE.more, { count }),
    notesTook: t(NOTE.took),
    noteSetIt: t(NOTE.setIt),
    moreTitle: t(MORE.title),
    moreChange: t(MORE.change),
    moreShare: t(MORE.share),
    redoWhat: t(MORE.redoWhat),
    measure: t(MORE.measure),
    measureWhat: t(MORE.measureWhat),
    /** What More's orange number says to a screen reader. */
    notesWaiting: (count: number) => t(MORE.count, { count }),
  };
}
