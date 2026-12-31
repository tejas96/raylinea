import type { DesignSignLine, MemberRef, PaperSign, SignAsk, SignPoint } from '@raylinea/contracts';
import type {
  DesignSignKind,
  DesignSignRefusal,
  EngineerNote,
  EngineerStart,
  ModelPoint,
  ObjectKind,
  RoofName,
  SignOffStateKind,
  StepInHand,
  WiringCheck,
} from '@raylinea/domain';
import type { EngineerFault, EngineerScreen } from './steel-follow-view';
import type { CheckRow } from './wiring-checks-shown';
import type { FaultRow } from './wiring-parts-shown';
import type { WiringPress } from './wiring-pressing';

/**
 * The two signs of a design as the Result step shows them: what an engineer checks first, the sign itself, and
 * who is asked for it. The app never says that a thing is strong or safe: the engineer does, by name.
 */

/** What a line to check is about: the page has the words. */
export type SignLineSaid =
  | { readonly of: 'fault'; readonly fault: EngineerFault }
  | {
      readonly of: 'starts';
      readonly starts: readonly EngineerStart[];
      readonly torqueNm: number | null;
    }
  | { readonly of: 'note'; readonly note: EngineerNote }
  /** `count`: so many inverters stand, so one alone is not numbered. */
  | { readonly of: 'wiring_fault'; readonly row: FaultRow; readonly count: number }
  | { readonly of: 'check'; readonly check: WiringCheck; readonly tone: CheckRow['tone'] }
  /** It could not be read or worked out, so the lines about it are missing. */
  | {
      readonly of: 'unread';
      readonly what: 'weather' | 'steel' | 'wiring';
      readonly retry: () => void;
    };

/** One thing to check before a sign. A value that changes is another line, so its tick is gone. */
export interface SignLine {
  readonly key: string;
  readonly said: SignLineSaid;
  /** The names of what it is about, inside the design: the camera goes there. Empty: it is of the whole place. */
  readonly things: readonly string[];
}

export interface SignLineShown extends SignLine {
  readonly ticked: boolean;
}

/** `answered`: it was sent back, and somebody was asked again since. */
export type SignState = SignOffStateKind | 'answered';

export interface SignChange {
  readonly part: string;
  readonly how: string;
  readonly count: number;
}

/** Where one of the two signs stands. */
export interface SignShown {
  readonly kind: DesignSignKind;
  readonly state: SignState;
  /** The newest line of its log; `null` with none. */
  readonly line: DesignSignLine | null;
  readonly changes: readonly SignChange[];
  /** The drawing it was given on makes it count again: nothing of the site changed since. */
  readonly comesBack: boolean;
  /** The design has no steel, or no wiring: there is nothing to sign. */
  readonly empty: boolean;
}

/** What the person who signs has to look at, of one sign. */
export interface SignListShown {
  readonly lines: readonly SignLineShown[];
  /** How many are not ticked. */
  readonly left: number;
  /** Something is still read or worked out: more lines may come. */
  readonly coming: boolean;
}

/**
 * `list`: what to check, also over a sign that is old; `returned`: a sign sent back, alone on its card; `built`: what
 * the drawings are for, and what changed on the site (`after-build-view.ts`).
 */
export type SignPage = 'stands' | 'list' | 'sign' | 'back' | 'ask' | 'returned' | 'built';
/** `roof`: the form of a roof certificate. */
export type ApprovalPage = SignPage | 'roof';

export type SignTrouble =
  | DesignSignRefusal
  /** The design was saved elsewhere since the person looked, or the sign to take back is not the newest. */
  | 'moved_on'
  | 'unsaved'
  | 'offline'
  | 'failed';

export type SignSending =
  | { readonly kind: 'idle' }
  | { readonly kind: 'sending' }
  | { readonly kind: 'failed'; readonly why: SignTrouble };

/** What the server knows of the signs. */
export interface SignsKnown {
  readonly signs: Readonly<Record<DesignSignKind, SignShown>>;
  /** Every sign the design has something for is given: they stand together, and no one of them is picked. */
  readonly allGiven: boolean;
  readonly ask: SignAsk | null;
  /** Who else may sign: an ask goes to one of them. */
  readonly signers: readonly MemberRef[];
  /** Who can put the design right, the likeliest first. */
  readonly fixers: readonly MemberRef[];
}

/** A place on the house that the camera goes to; each press is an ask of its own. */
export interface SignPlace {
  readonly ask: object;
  readonly points: readonly ModelPoint[];
  /** The bearing that a case on a wall looks to, so it is seen from before it; `null` for anything else. */
  readonly faceDeg: number | null;
}

/** Something a person picked on the house, by its name inside the design. */
export type ThingPicked =
  | { readonly of: 'row'; readonly id: string; readonly nth: number }
  | { readonly of: 'inverter' | 'string'; readonly id: string; readonly nth: number }
  | { readonly of: 'battery' | 'meter'; readonly id: string }
  | { readonly of: 'board'; readonly id: string; readonly called: string }
  | { readonly of: 'object'; readonly id: string; readonly kind: ObjectKind }
  | { readonly of: 'roof'; readonly id: string; readonly name: RoofName };

/** What a note is about: a thing picked on the house, or a line of the list. */
export interface SignAbout {
  readonly what: ThingPicked | SignLineSaid;
  /** The step where it is changed. */
  readonly step: StepInHand;
  readonly things: readonly string[];
}

/** The signs are still read, or could not be. */
export type SignsUnread = 'coming' | { readonly offline: boolean; readonly retry: () => void };

/** The window of the signs. */
export interface ApprovalShown {
  readonly designId: string;
  readonly page: ApprovalPage;
  /** The page that the way back of a page leads to. */
  readonly from: SignPage;
  /** Of the two signs the one in hand. */
  readonly kind: DesignSignKind;
  /** `null` also where the design changed since they were read: no sign is said to stand that may not. */
  readonly known: SignsKnown | null;
  /** Why they are not known: still read, or not to be read, with the way to try again. */
  readonly unread: SignsUnread | null;
  /** Who reads: the sign has their name until they write another. */
  readonly me: MemberRef;
  /** The day at the company, `YYYY-MM-DD`: no sign is of a later one. */
  readonly today: string;
  readonly maySign: boolean;
  readonly mayEdit: boolean;
  /** What to look at before each sign. */
  readonly lists: Readonly<Record<DesignSignKind, SignListShown>>;
  /** The plain facts behind the list: nobody has to tick them. */
  readonly steel: EngineerScreen | null;
  readonly electric: readonly CheckRow[];
  /** The line whose place is looked at: on a phone the window steps back for it. */
  readonly at: string | null;
  /** The next tap on the house picks the thing a note is about. */
  readonly picking: boolean;
  /** What the note to send back is about: the line looked at last, until another thing is picked. */
  readonly about: SignAbout | null;
  readonly sending: SignSending;
}

/** The one line of the first screen about the signs. */
export type SignsSaid =
  | { readonly kind: 'coming' }
  /** The design changed, and how its signs stand now could not be read. */
  | { readonly kind: 'unread' }
  | { readonly kind: 'returned'; readonly sign: DesignSignKind; readonly line: DesignSignLine }
  /** `sign`: only this one is old; `null`: every sign the design has is. */
  | {
      readonly kind: 'outdated';
      readonly sign: DesignSignKind | null;
      readonly version: number;
      readonly changes: number;
    }
  /** `signed`: the other one is given; `left`: so many things to check, for a person who may sign. */
  | {
      readonly kind: 'unsigned';
      readonly signed: DesignSignKind | null;
      readonly left: number | null;
    }
  /** `version`: the one every sign is of; `null`: they are of two. */
  | {
      readonly kind: 'signed';
      readonly signs: readonly DesignSignKind[];
      readonly version: number | null;
    };

/** What a person writes of a sign. */
export interface SignWritten {
  readonly name: string;
  readonly qualification: string | null;
  readonly licence: string | null;
  readonly day: string;
  readonly outside: boolean;
  readonly paperFileId: string | null;
}

export interface ApprovalMoves {
  /** Opens the window at a sign: the one that wants something, where none is named. */
  readonly open: (kind?: DesignSignKind) => void;
  /** To where the line of the first screen leads. */
  readonly openSaid: () => void;
  readonly pick: (kind: DesignSignKind) => void;
  readonly toPage: (page: SignPage) => void;
  readonly tick: (key: string) => void;
  /** The camera goes to what a line is about; the window stays, and on a phone steps back. */
  readonly look: (line: Pick<SignLine, 'key' | 'things'>) => void;
  readonly toList: () => void;
  /** `ticks`: the lines as they were read on the screen. */
  readonly sign: (
    written: SignWritten,
    ticks: readonly { readonly title: string; readonly line: string }[],
  ) => void;
  readonly sendBack: (back: {
    readonly note: string;
    readonly point: SignPoint | null;
    readonly sentTo: string;
  }) => void;
  readonly takeBack: (kind: DesignSignKind) => void;
  readonly ask: (to: string, note: string | null) => void;
  /** The drawing as it was signed, as one step an Undo takes back. */
  readonly toSigned: (kind: DesignSignKind) => void;
  /** To the step where the thing a note is about is changed. */
  readonly toThing: (point: SignPoint) => void;
  readonly toStep: (step: StepInHand) => void;
  /** To the page that prints the papers of the design. */
  readonly print: () => void;
  readonly startPicking: () => void;
  readonly stopPicking: () => void;
  readonly dropAbout: () => void;
  readonly pickAt: (press: WiringPress) => void;
  /** Another person did something with a sign: how they stand is asked again. */
  readonly readAgain: () => void;
}

export interface ApprovalScreen {
  /** `null`: there is nothing to say of a sign. */
  readonly said: SignsSaid | null;
  /** A paper made now names somebody who signed; `null` while that is not known. */
  readonly names: boolean | null;
  /** Who gave each sign to the design as it stands now; `null` while that is not known. */
  readonly signed: Readonly<Record<DesignSignKind, PaperSign | null>> | null;
  /** Of those, the lines of the log that name their papers, by their ids. */
  readonly named: Readonly<Record<DesignSignKind, string | null>> | null;
  /** Why they are not: still read, or not to be read, with the way to try again. */
  readonly unread: SignsUnread | null;
  /** The sign is this reader's to give: the first screen's main button leads there. */
  readonly calls: boolean;
  /** `null`: the window is closed. */
  readonly shown: ApprovalShown | null;
  readonly place: SignPlace | null;
  /** The thing that was sent back, by the name it was sent with, or the one to send back: marked on the house. */
  readonly pin: { readonly named: string | SignAbout['what']; readonly at: ModelPoint } | null;
  readonly moves: ApprovalMoves;
}
