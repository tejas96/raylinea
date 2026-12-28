import type { TranslatedText } from '@raylinea/contracts';
import type {
  DesignChangeHow,
  DesignChangePart,
  DesignSignKind,
  DesignSignRefusal,
  StudioStep,
} from '@raylinea/domain';
import type { MessageRef, Translator } from '../runtime';
import { assembled } from './assembled';
import { STEP_NAME } from './studio-step-names';

type T = Translator['t'];
type ByKind = Readonly<Record<DesignSignKind, MessageRef>>;

/**
 * The two signs of a design in the Result step: what the engineer checks, the sign, a design sent back, and the
 * ask for a sign. The app never says that a thing is strong or safe: the engineer does, by name.
 */
const PLAIN = {
  tab: /*i18n*/ { id: 'Approval' },
  tabs: /*i18n*/ { id: 'BOM or approval' },
  whichSign: /*i18n*/ { id: 'Which sign' },
  signed: /*i18n*/ { id: 'Signed' },
  notSigned: /*i18n*/ { id: 'Not signed' },
  ready: /*i18n*/ { id: 'Ready to sign' },
  sentBack: /*i18n*/ { id: 'Sent back' },
  old: /*i18n*/ { id: 'Changed since' },
  nothing: /*i18n*/ { id: 'Nothing to sign yet' },
  takenBack: /*i18n*/ { id: 'The sign was taken back' },
  reading: /*i18n*/ { id: 'Reading the signs' },
  unread: /*i18n*/ { id: 'We could not read the signs' },
  unreadOffline: /*i18n*/ { id: 'The signs need the internet' },
  listComing: /*i18n*/ { id: 'Still working it out. More lines may come.' },
  noLines: /*i18n*/ { id: 'Nothing here needs a tick' },
  noLinesWhy: /*i18n*/ { id: 'Look at the plain facts, then sign' },
  facts: /*i18n*/ { id: 'Plain facts' },
  toList: /*i18n*/ { id: 'Back to the list' },
  asItIs: /*i18n*/ { id: 'You sign the design as it is now. A later change needs a new sign.' },
  checkAndSign: /*i18n*/ { id: 'Check and sign' },
  sendBack: /*i18n*/ { id: 'Send back' },
  takeBack: /*i18n*/ { id: 'Take back' },
  answer: /*i18n*/ { id: 'Answer' },
  seePaper: /*i18n*/ { id: 'See the signed paper' },
  paperNotOpened: /*i18n*/ { id: 'The paper did not open. Try again.' },
} as const;

const WITH = {
  toCheck: /*i18n*/ { id: '{count, number} to check' },
  left: /*i18n*/ { id: '{count, number} left. The app does not check strength: you do.' },
  checked: /*i18n*/ { id: 'I checked: {line}' },
  licence: /*i18n*/ { id: 'licence {number}' },
  on: /*i18n*/ { id: '{day}, version {version}' },
  enteredBy: /*i18n*/ { id: 'Signed outside the app. Entered by {name}.' },
  names: /*i18n*/ {
    id: '{count, plural, one {The name now stands on each paper} other {The names now stand on each paper}}',
  },
  backTo: /*i18n*/ { id: 'Back to version {version}' },
  backToWhy: /*i18n*/ {
    id: 'Go back to version {version}, and the sign counts again. What you changed in the BOM stays.',
  },
  inMarks: /*i18n*/ { id: '“{note}”' },
  open: /*i18n*/ { id: 'Open {step}' },
} as const;

const KIND: ByKind = {
  steel: /*i18n*/ { id: 'Steel' },
  electric: /*i18n*/ { id: 'Electric' },
};
const FACTS: ByKind = {
  steel: /*i18n*/ { id: 'Sizes, spans, bolts, weight on the roof' },
  electric: /*i18n*/ { id: 'Strings, boards, cable sizes, earthing' },
};
const CHECKS: ByKind = {
  steel: /*i18n*/ { id: 'What holds the panels, how it is fixed, and the weight on the roof' },
  electric: /*i18n*/ { id: 'Strings, inverters, cables, boards and earthing' },
};
const EMPTY: ByKind = {
  steel: /*i18n*/ { id: 'This design has no steel yet, so there is nothing to sign.' },
  electric: /*i18n*/ { id: 'This design has no wiring yet, so there is nothing to sign.' },
};
const SIGN: ByKind = {
  steel: /*i18n*/ { id: 'Sign steel' },
  electric: /*i18n*/ { id: 'Sign electric' },
};
const SIGN_TITLE: ByKind = {
  steel: /*i18n*/ { id: 'Sign the steel' },
  electric: /*i18n*/ { id: 'Sign the wiring' },
};
const STATEMENT: ByKind = {
  steel: /*i18n*/ { id: '“I checked the steel of this design as it is now.”' },
  electric: /*i18n*/ { id: '“I checked the wiring of this design as it is now.”' },
};
const LATER: ByKind = {
  steel: /*i18n*/ { id: 'A later change to the steel needs a new sign' },
  electric: /*i18n*/ { id: 'A later change to the wiring needs a new sign' },
};

const UNREAD = {
  weather: {
    title: /*i18n*/ { id: 'We could not read the weather of this place' },
    line: /*i18n*/ { id: 'Wind, storms and rust are missing from this list' },
  },
  steel: {
    title: /*i18n*/ { id: 'We could not work out the steel' },
    line: /*i18n*/ { id: 'Its lines are missing from this list' },
  },
  wiring: {
    title: /*i18n*/ { id: 'We could not work out the cables' },
    line: /*i18n*/ { id: 'Their lines are missing from this list' },
  },
} as const;

const FORM = {
  who: /*i18n*/ { id: 'Who signs' },
  me: /*i18n*/ { id: 'Me' },
  outside: /*i18n*/ { id: 'Someone outside' },
  name: /*i18n*/ { id: 'Name' },
  nameNeeded: /*i18n*/ { id: 'Type the name of the person who signs' },
  qualification: /*i18n*/ { id: 'Qualification' },
  licence: /*i18n*/ { id: 'Licence number' },
  day: /*i18n*/ { id: 'Day' },
  addPaper: /*i18n*/ { id: 'Add the signed paper' },
  paperKinds: /*i18n*/ { id: 'A PDF or a photo of it' },
  addingPaper: /*i18n*/ { id: 'Adding the paper' },
  paperAdded: /*i18n*/ { id: 'Added' },
  paperNotAdded: /*i18n*/ { id: 'The paper was not added. Press to try again.' },
  paperTooLarge: /*i18n*/ { id: 'This file is too large. Add one under 2 MB.' },
  paperNotTaken: /*i18n*/ { id: 'Add a PDF or a photo' },
  dropPaper: /*i18n*/ { id: 'Take the paper out' },
} as const;

const BACK = {
  must: /*i18n*/ { id: 'What must change?' },
  mustNeeded: /*i18n*/ { id: 'Write what must change' },
  pick: /*i18n*/ { id: 'Pick the thing on the house' },
  pickAnother: /*i18n*/ { id: 'Pick another thing on the house' },
  pickWhy: /*i18n*/ { id: 'The design opens there for them' },
  tap: /*i18n*/ { id: 'Tap the thing on the house' },
  stop: /*i18n*/ { id: 'Stop picking' },
  drop: /*i18n*/ { id: 'Send it without a place' },
  who: /*i18n*/ { id: 'Who gets it' },
  foot: /*i18n*/ { id: 'They get a notice, and the design opens for them' },
  footAt: /*i18n*/ { id: 'They get a notice, and the design opens at this place' },
  nobody: /*i18n*/ { id: 'Nobody else in your team can change this design' },
} as const;

const ASK = {
  proposal: /*i18n*/ { id: 'You can send a proposal now.' },
  before: /*i18n*/ { id: 'An engineer signs before you build.' },
  checks: /*i18n*/ { id: 'What the engineer checks' },
  pickOne: /*i18n*/ { id: 'Pick a person' },
  note: /*i18n*/ { id: 'Note' },
  optional: /*i18n*/ { id: 'Optional' },
  foot: /*i18n*/ { id: 'They get a notice, and this design opens for them' },
  send: /*i18n*/ { id: 'Ask for a sign' },
  another: /*i18n*/ { id: 'Ask another person' },
  nobody: /*i18n*/ { id: 'Nobody else in your team can sign. Add a design engineer in Team.' },
} as const;
const ASKED = /*i18n*/ { id: '{name} was asked on {day}' };

const PART: Readonly<Record<DesignChangePart, MessageRef>> = {
  place: /*i18n*/ { id: 'Place of the house' },
  supply: /*i18n*/ { id: 'Supply of the site' },
  roofs: /*i18n*/ { id: 'Roofs' },
  objects: /*i18n*/ { id: 'Things on the roof' },
  rows: /*i18n*/ { id: 'Rows of panels' },
  panels_round: /*i18n*/ { id: 'Panel kind, walkways and rods' },
  steel_rows: /*i18n*/ { id: 'Rows of steel' },
  walks: /*i18n*/ { id: 'Steel walkways' },
  steel_round: /*i18n*/ { id: 'Other steel' },
  inverters: /*i18n*/ { id: 'Inverters' },
  batteries: /*i18n*/ { id: 'Batteries' },
  strings: /*i18n*/ { id: 'Strings' },
  wiring_round: /*i18n*/ { id: 'Cables, boards and earthing' },
};
const OTHER_PART = /*i18n*/ { id: 'Other parts' };
const HOW: Readonly<Record<DesignChangeHow, MessageRef>> = {
  added: /*i18n*/ { id: '{count, number} new' },
  gone: /*i18n*/ { id: '{count, number} gone' },
  changed: /*i18n*/ { id: '{count, number} changed' },
};
const CHANGED = /*i18n*/ { id: 'Changed' };
/** Parts that are one thing: a count of it says nothing. */
const ONE_THING: ReadonlySet<string> = new Set([
  ...(['place', 'supply', 'panels_round', 'steel_round', 'wiring_round'] as const),
]);

/** What the first screen says of the signs, in one line. */
const LINE = {
  coming: /*i18n*/ { id: 'Checking the signs' },
  both: /*i18n*/ { id: 'Signed for version {version}, steel and electric.' },
  bothApart: /*i18n*/ { id: 'Signed, steel and electric.' },
  one: /*i18n*/ {
    id: '{sign, select, steel {Steel is signed for version {version}.} other {Electric is signed for version {version}.}}',
  },
  old: /*i18n*/ {
    id: 'Signed for version {version}. The design changed since: {count, plural, one {# change.} other {# changes.}}',
  },
  oldOne: /*i18n*/ {
    id: '{sign, select, steel {The steel sign is for version {version}.} other {The electric sign is for version {version}.}} The design changed since: {count, plural, one {# change.} other {# changes.}}',
  },
  returned: /*i18n*/ { id: 'Sent back by {name}: “{note}”' },
  none: /*i18n*/ { id: 'Not signed yet.' },
  other: /*i18n*/ {
    id: '{sign, select, steel {Steel is signed. Electric is not signed yet.} other {Electric is signed. Steel is not signed yet.}}',
  },
  things: /*i18n*/ { id: '{count, plural, one {# thing to check.} other {# things to check.}}' },
} as const;

type Trouble = DesignSignRefusal | 'moved_on' | 'unsaved' | 'offline' | 'failed';
const TROUBLE: Readonly<Record<Trouble, MessageRef>> = {
  member: /*i18n*/ { id: 'This person can no longer do it. Pick another person.' },
  day: /*i18n*/ { id: 'This day has not come yet. Pick another day.' },
  paper: /*i18n*/ { id: 'We could not find the signed paper. Add it again.' },
  nothing: /*i18n*/ { id: 'There is nothing to sign yet.' },
  moved_on: /*i18n*/ { id: 'The design was just changed. Look at the list again.' },
  unsaved: /*i18n*/ { id: 'Your last change is not saved yet. Try again when it is.' },
  offline: /*i18n*/ { id: 'No connection. Try again.' },
  failed: /*i18n*/ { id: 'That did not work. Try again.' },
};

const plainWords = <Key extends string>(t: T, all: Readonly<Record<Key, MessageRef>>) =>
  Object.fromEntries(
    Object.entries<MessageRef>(all).map(([key, message]) => [key, t(message)]),
  ) as Record<Key, TranslatedText>;

export function studioApprovalWords(t: T) {
  const kinds =
    (all: ByKind) =>
    (kind: DesignSignKind): TranslatedText =>
      t(all[kind]);
  return {
    ...plainWords(t, PLAIN),
    kind: kinds(KIND),
    factsWhy: kinds(FACTS),
    checks: kinds(CHECKS),
    empty: kinds(EMPTY),
    sign: kinds(SIGN),
    signTitle: kinds(SIGN_TITLE),
    statement: kinds(STATEMENT),
    later: kinds(LATER),
    toCheck: (count: number) => t(WITH.toCheck, { count }),
    left: (count: number) => t(WITH.left, { count }),
    /** The name of a line's tick box. */
    checked: (line: string) => t(WITH.checked, { line }),
    unreadLine: (what: keyof typeof UNREAD) => ({
      title: t(UNREAD[what].title),
      line: t(UNREAD[what].line),
    }),
    /** "BE Civil, licence SE/4471/2019": what the signer wrote of themself; `null` for nothing. */
    signer: (qualification: string | null, licence: string | null): TranslatedText | null => {
      const said = [qualification, licence === null ? null : t(WITH.licence, { number: licence })];
      const told = said.filter((each) => each !== null);
      return told.length === 0 ? null : assembled(told.join(', '));
    },
    on: (day: string, version: number) => t(WITH.on, { day, version }),
    enteredBy: (name: string) => t(WITH.enteredBy, { name }),
    names: (count: number) => t(WITH.names, { count }),
    backTo: (version: number) => t(WITH.backTo, { version }),
    backToWhy: (version: number) => t(WITH.backToWhy, { version }),
    inMarks: (note: string) => t(WITH.inMarks, { note }),
    /** "Neha Desai, 24 Dec 2026". */
    by: (name: string, day: string): TranslatedText => assembled(`${name}, ${day}`),
    open: (step: StudioStep) => t(WITH.open, { step: t(STEP_NAME[step]) }),
    /** A part this app does not know is a part of the design all the same. */
    part: (part: string) => t((PART as Readonly<Record<string, MessageRef>>)[part] ?? OTHER_PART),
    how: (part: string, how: string, count: number) => {
      const said = (HOW as Readonly<Record<string, MessageRef>>)[how];
      return ONE_THING.has(part) || said === undefined ? t(CHANGED) : t(said, { count });
    },
    form: plainWords(t, FORM),
    back: plainWords(t, BACK),
    ask: {
      ...plainWords(t, ASK),
      asked: (name: string, day: string) => t(ASKED, { name, day }),
    },
    trouble: (why: Trouble) => t(TROUBLE[why]),
    line: {
      coming: t(LINE.coming),
      signed: (signs: readonly DesignSignKind[], version: number | null) => {
        const [first = 'steel', second] = signs;
        if (second === undefined) return t(LINE.one, { sign: first, version: version ?? '–' });
        return version === null ? t(LINE.bothApart) : t(LINE.both, { version });
      },
      /** `sign`: only this one is old. */
      old: (sign: DesignSignKind | null, version: number, count: number) =>
        sign === null ? t(LINE.old, { version, count }) : t(LINE.oldOne, { sign, version, count }),
      returned: (name: string, note: string) => t(LINE.returned, { name, note }),
      /** `signed`: the other one is given; `left`: what the reader has still to check. */
      unsigned: (signed: DesignSignKind | null, left: number | null): TranslatedText => {
        const said = signed === null ? t(LINE.none) : t(LINE.other, { sign: signed });
        return left === null || left === 0
          ? said
          : assembled(`${said} ${t(LINE.things, { count: left })}`);
      },
    },
  };
}
