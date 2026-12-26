import type { TranslatedText } from '@raylinea/contracts';
import type {
  SteelCardNote,
  SteelNoteAnswer,
  SteelNoteRoof,
  SteelStormNote,
  SteelUnweighed,
} from '@raylinea/domain';
import type { Translator } from '../runtime';
import { nameInLine } from './in-line';
import { type CodeWindFigures, codeWindSentence, codeWindSpeeds } from './studio-code-wind';
import { markedLine } from './studio-steel-checked';
import { rowsHeldLine } from './studio-steel-holds';
import { SAID_ROWS, saidRoofsOf } from './studio-steel-rows-named';
import { type NoteFigures, saidLine } from './studio-steel-said';
import { saidWhy } from './studio-steel-said-why';

type T = Translator['t'];

/**
 * The Structure step's notes and its More: what the app took as true, each
 * with one plain line on what it means. None says strong, safe or enough.
 */
const NOTE = {
  holdWhy: /*i18n*/ { id: 'Choose a frame that fits the roof.' },
  slabHas: /*i18n*/ {
    id: '{count, plural, one {# foot is drilled into a slab with cables or hollows} other {# feet are drilled into a slab with cables or hollows}}',
  },
  slabHasWhy: /*i18n*/ { id: 'Do not drill it. Use blocks.' },
  slabHasAsk: /*i18n*/ { id: 'Do not drill it. Ask your engineer.' },
  weights: /*i18n*/ { id: 'No weights yet: this frame does not hold without them' },
  weightsWhy: /*i18n*/ { id: 'The maker’s table or your engineer gives them.' },
  unweighedWeights: /*i18n*/ { id: 'weights not counted' },
  unweighedBeams: /*i18n*/ { id: 'beams not counted' },
  unweighedBoth: /*i18n*/ { id: 'weights and beams not counted' },
  noSteel: /*i18n*/ {
    id: '{count, plural, one {# row has no steel} other {# rows have no steel}}',
  },
  noSteelWhy: /*i18n*/ {
    id: '{count, plural, one {Choose a frame for it.} other {Choose a frame for them.}}',
  },
  beams: /*i18n*/ { id: 'Beams below not known' },
  beamsWhy: /*i18n*/ { id: 'Tall legs may stand on the slab between beams.' },
  tall: /*i18n*/ {
    id: '{count, plural, one {# row stands} other {# rows stand}} over {height}',
  },
  tallWhy: /*i18n*/ { id: 'An engineer draws a frame this tall.' },
  slab: /*i18n*/ { id: 'Slab thickness not known' },
  slabWhy: /*i18n*/ {
    id: 'A bolt or a glued bar may go only part of the way into the slab. Measure it before anyone drills.',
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
  windStart: /*i18n*/ {
    id: 'Code wind in this district: {wind}. Feet start tied to the slab',
  },
  tiedWhy: /*i18n*/ { id: 'A start from the facts. Plain blocks are one tap away.' },
  blocksTied: /*i18n*/ {
    id: '{count, plural, one {High wind here: the block is tied to the slab} other {High wind here: the # blocks are tied to the slab}}',
  },
  blocksPlain: /*i18n*/ {
    id: '{count, plural, one {High wind here: # block is not tied to the slab} other {High wind here: # blocks are not tied to the slab}}',
  },
  cyclonesNear: /*i18n*/ { id: 'Cyclones passed near here.' },
  tieWhy: /*i18n*/ { id: 'Tie them, or ask your engineer.' },
  askWhy: /*i18n*/ { id: 'Ask your engineer how to hold them.' },
  /** The worst place the checker marked, and how many more. */
  markedMore: /*i18n*/ {
    id: '{line}. {count, plural, one {# more place} other {# more places}} to check',
  },
  markedWhy: /*i18n*/ { id: 'For the engineer names each one, orange on the steel.' },
  title: /*i18n*/ { id: '{count, plural, one {# note} other {# notes}}' },
  more: /*i18n*/ { id: '{count, plural, one {# more note} other {# more notes}}' },
  took: /*i18n*/ { id: 'what the app took as true' },
  /** Beside a note a person answers: opens the place where it is set (`M22`). */
  setIt: /*i18n*/ { id: 'Set it' },
  chooseFrame: /*i18n*/ { id: 'Choose a frame' },
  changeFeet: /*i18n*/ { id: 'Change the feet' },
  showThem: /*i18n*/ { id: 'Show them' },
  splitThem: /*i18n*/ { id: 'Split at the heat gap' },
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

/** The code's wind of a cyclone note, as its figures carry it. */
const windOf = ({ low, high = '' }: NoteFigures): CodeWindFigures =>
  low === undefined ? { high } : { low, high };

/** How the blocks stand where the wind is high: before the yes, how they start. */
function stormLine(t: T, note: SteelStormNote, figures: NoteFigures): TranslatedText {
  if (note.plain > 0) return t(NOTE.blocksPlain, { count: note.plain });
  if (!note.start) return t(NOTE.blocksTied, { count: note.tied });
  return note.why.kind === 'storms'
    ? t(NOTE.storms)
    : t(NOTE.windStart, { wind: codeWindSpeeds(t, windOf(figures)) });
}

/** What to do of plain blocks; with none, why the feet are tied. Tying is no answer where nothing is drilled. */
function stormWhy(t: T, note: SteelStormNote, figures: NoteFigures): TranslatedText {
  if (note.plain > 0) return t(note.canTie && !note.start ? NOTE.tieWhy : NOTE.askWhy);
  if (note.start) return t(NOTE.tiedWhy);
  return note.why.kind === 'storms' ? t(NOTE.cyclonesNear) : codeWindSentence(t, windOf(figures));
}

/** "Roof 2: beams below not known": a note of a roof's floor, its roofs named where there are several. */
function onRoofs(t: T, roofs: readonly SteelNoteRoof[], line: TranslatedText): TranslatedText {
  const named = roofs.flatMap(({ name }) => name ?? []);
  return named.length === 0
    ? line
    : t(SAID_ROWS.at, { rows: saidRoofsOf(t, named), line: nameInLine(line) });
}

/** A note's own line, with the figures already in the reader's format. */
function noteLine(t: T, note: SteelCardNote, figures: NoteFigures): TranslatedText {
  const figure = figures.figure ?? '';
  switch (note.kind) {
    case 'hold':
      return rowsHeldLine(t, note.hold, note.rows);
    case 'slab_has':
      return t(NOTE.slabHas, { count: note.feet });
    case 'weights':
      return t(NOTE.weights);
    case 'no_steel':
      return t(NOTE.noSteel, { count: note.rows });
    case 'beams':
      return onRoofs(t, note.roofs, t(NOTE.beams));
    case 'tall':
      return t(NOTE.tall, { count: note.rows, height: figure });
    case 'slab':
      return onRoofs(t, note.roofs, t(NOTE.slab));
    case 'blocks':
      return t(NOTE.blocks, { count: note.count, kg: figure });
    case 'moved':
      return t(NOTE.moved, { count: note.lines });
    case 'stuck':
      return t(NOTE.stuck, { count: note.legs });
    case 'not_made':
      return t(NOTE.notMade, { count: note.rows });
    case 'floor_level':
      return onRoofs(t, note.roofs, t(NOTE.level));
    case 'coat':
      return onRoofs(t, note.roofs, t(NOTE.coat));
    case 'cyclones':
      return stormLine(t, note, figures);
    case 'marked': {
      const line = markedLine(t, note.worst, { m: figures.m ?? '' });
      return note.more === 0 ? line : t(NOTE.markedMore, { line, count: note.more });
    }
    default:
      return saidLine(t, note, figures);
  }
}

const WHY: Readonly<
  Record<
    Exclude<
      SteelCardNote['kind'],
      'asked' | 'engineer' | 'said' | 'hold' | 'slab_has' | 'no_steel' | 'cyclones'
    >,
    { id: string }
  >
> = {
  weights: NOTE.weightsWhy,
  beams: NOTE.beamsWhy,
  tall: NOTE.tallWhy,
  slab: NOTE.slabWhy,
  blocks: NOTE.blocksWhy,
  moved: NOTE.movedWhy,
  stuck: NOTE.stuckWhy,
  not_made: NOTE.notMadeWhy,
  floor_level: NOTE.levelWhy,
  coat: NOTE.coatWhy,
  marked: NOTE.markedWhy,
};

/** What a note means, or what to do about it, in one plain line. */
function noteWhy(t: T, note: SteelCardNote, figures: NoteFigures): TranslatedText {
  switch (note.kind) {
    case 'asked':
    case 'engineer':
    case 'said':
      return saidWhy(t, note);
    case 'hold':
      return t(note.fits ? NOTE.holdWhy : NOTE.notMadeWhy);
    case 'slab_has':
      return t(note.cast ? NOTE.slabHasWhy : NOTE.slabHasAsk);
    case 'no_steel':
      return t(NOTE.noSteelWhy, { count: note.rows });
    case 'cyclones':
      return stormWhy(t, note, figures);
    default:
      return t(WHY[note.kind]);
  }
}

export function studioSteelNotesWords(t: T) {
  return {
    /**
     * "64 blocks put 7,373 kg on the roof": `figures` are the note's figures already in the reader's
     * format — `figure`, the blocks' kilos together, or the height a tall frame stands over; `low` and
     * `high`, the code's wind of a cyclone note (`CodeWindFigures`); a line of the maker's by the names its words read (`m`, `mm`, `most`);
     * the length of the checker's worst mark (`m`).
     */
    noteLine: (note: SteelCardNote, figures: NoteFigures) => noteLine(t, note, figures),
    noteWhy: (note: SteelCardNote, figures: NoteFigures) => noteWhy(t, note, figures),
    /** Beside the kilos: what they leave out, as nobody gave it. */
    unweighed: {
      weights: t(NOTE.unweighedWeights),
      beams: t(NOTE.unweighedBeams),
      both: t(NOTE.unweighedBoth),
    } satisfies Readonly<Record<SteelUnweighed, TranslatedText>>,
    notesTitle: (count: number) => t(NOTE.title, { count }),
    notesMore: (count: number) => t(NOTE.more, { count }),
    notesTook: t(NOTE.took),
    /** The button of a note a person answers, by where it is answered. */
    noteSet: {
      floor: t(NOTE.setIt),
      beams: t(NOTE.setIt),
      frame: t(NOTE.setIt),
      rib: t(NOTE.setIt),
      card: t(NOTE.chooseFrame),
      feet: t(NOTE.changeFeet),
      ribs: t(NOTE.showThem),
      split: t(NOTE.splitThem),
    } satisfies Record<SteelNoteAnswer, TranslatedText>,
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
