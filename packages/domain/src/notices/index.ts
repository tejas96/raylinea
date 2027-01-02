import type { Right } from '../rights';

interface NoticeLine {
  /** Whether a person can switch it off. One about the whole company's end cannot be. */
  readonly mutable: boolean;
  /** It tells whoever looks after something in the company, and not this one person. */
  readonly isGeneral?: true;
  /** One of these rights brings it; without the list it can reach everybody. */
  readonly reaches?: readonly Right[];
  /** Only the owner gets it. */
  readonly isForOwner?: true;
  /** The page of the app that it opens, where the page of its record does not say what it is about. */
  readonly opens?: NoticePage;
}

export type NoticePage =
  | 'help/write'
  | 'me/sign-in'
  | 'settings/data'
  | 'settings/paid'
  | 'tasks?view=team';

/**
 * The lines a bell can hold, by permanent name. Its sentence is the word `notice.<name>`, its switch
 * `noticeKind.<name>`. Which event makes one, and for whom, is the module's rule in the api.
 */
export const NOTICE_KINDS = {
  'task.given': { mutable: true, reaches: ['task.use'] },
  'task.due': { mutable: true, reaches: ['task.use'] },
  'task.givenDue': { mutable: true, reaches: ['task.give'] },
  'task.teamDue': { mutable: true, isGeneral: true, reaches: ['task.seeTeam'] },
  'task.done': { mutable: true, reaches: ['task.give'] },
  'task.commented': { mutable: true, reaches: ['task.use'] },
  'task.fileAdded': { mutable: true, reaches: ['task.use'] },
  'task.moved': { mutable: true, reaches: ['task.use'] },
  'task.returned': { mutable: true, reaches: ['task.give'] },
  'task.deleted': { mutable: true, reaches: ['task.use'] },
  'task.week': {
    mutable: true,
    isGeneral: true,
    reaches: ['task.seeTeam'],
    opens: 'tasks?view=team',
  },
  'team.workHandedOver': { mutable: true, reaches: ['task.use'] },
  'team.joined': { mutable: true, reaches: ['team.manage'] },
  'team.inviteExpired': { mutable: true, reaches: ['team.manage'] },
  'team.roleGiven': { mutable: true },
  'team.placeClosed': { mutable: false, isGeneral: true, reaches: ['team.manage'] },
  'auth.passwordForgotten': { mutable: true, isGeneral: true, reaches: ['team.manage'] },
  'auth.recoveryMade': { mutable: false, isForOwner: true, opens: 'me/sign-in' },
  'auth.recoveryUsed': { mutable: false, isForOwner: true, opens: 'me/sign-in' },
  'support.answered': { mutable: false, opens: 'help/write' },
  'company.accountChanged': {
    mutable: false,
    isGeneral: true,
    isForOwner: true,
    opens: 'settings/paid',
  },
  'company.registrationEnding': { mutable: true, isGeneral: true, reaches: ['company.numbers'] },
  'company.downloadReady': { mutable: true, isForOwner: true, opens: 'settings/data' },
  'company.deletionAsked': { mutable: false, isGeneral: true, opens: 'settings/data' },
} as const satisfies Readonly<Record<string, NoticeLine>>;
export type NoticeKind = keyof typeof NOTICE_KINDS;

const LINES: Readonly<Record<NoticeKind, NoticeLine>> = NOTICE_KINDS;

/** The kinds a person can switch off. */
export type MutableNoticeKind = {
  [Kind in NoticeKind]: (typeof NOTICE_KINDS)[Kind]['mutable'] extends true ? Kind : never;
}[NoticeKind];

export const ALL_NOTICE_KINDS = Object.keys(NOTICE_KINDS) as readonly NoticeKind[];

export function isNoticeKind(name: string): name is NoticeKind {
  return Object.hasOwn(NOTICE_KINDS, name);
}

/** The kinds a profile shows a switch for. */
export const MUTABLE_NOTICE_KINDS = ALL_NOTICE_KINDS.filter(
  (kind): kind is MutableNoticeKind => LINES[kind].mutable,
);

/** The page that a notice opens by its kind, or `null`: then the page of its record. */
export function noticePageOf(kind: string): NoticePage | null {
  return isNoticeKind(kind) ? (LINES[kind].opens ?? null) : null;
}

/** Whether a notice of this kind can come to somebody with these rights, so that its switch means something. */
export function canReach(
  kind: NoticeKind,
  person: { readonly isOwner: boolean; readonly rights: readonly string[] },
): boolean {
  const { reaches, isForOwner } = LINES[kind];
  if (isForOwner) return person.isOwner;
  return reaches === undefined || reaches.some((right) => person.rights.includes(right));
}

/** Whom a list of notices is about: this one person, or what they look after. */
export const NOTICE_SIDES = ['mine', 'general'] as const;
export type NoticeSide = (typeof NOTICE_SIDES)[number];

export function noticeKindsOf(side: NoticeSide): readonly NoticeKind[] {
  return ALL_NOTICE_KINDS.filter(
    (kind) => (LINES[kind].isGeneral === true) === (side === 'general'),
  );
}

/** Where a notice reaches a person. The bell keeps a copy of each, also of one it does not count. */
export const NOTICE_CHANNELS = ['bell', 'browser', 'mail'] as const;
export type NoticeChannel = (typeof NOTICE_CHANNELS)[number];

/** Whether the bell counts it. One that is switched off is kept there as read. */
export function isNoticeWanted(kind: NoticeKind, muted: readonly string[]): boolean {
  return !LINES[kind].mutable || !muted.includes(kind);
}
