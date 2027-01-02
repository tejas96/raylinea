interface NoticeLine {
  /** Whether a person can switch it off. One about the whole company's end cannot be. */
  readonly mutable: boolean;
}

/**
 * The lines a bell can hold, by permanent name. Its sentence is the word `notice.<name>`, its switch
 * `noticeKind.<name>`. Which event makes one, and for whom, is the module's rule in the api.
 */
export const NOTICE_KINDS = {
  'task.given': { mutable: true },
  'task.due': { mutable: true },
  'task.teamDue': { mutable: true },
  'task.done': { mutable: true },
  'task.commented': { mutable: true },
  'task.fileAdded': { mutable: true },
  'task.moved': { mutable: true },
  'task.returned': { mutable: true },
  'task.deleted': { mutable: true },
  'team.workHandedOver': { mutable: true },
  'team.joined': { mutable: true },
  'team.inviteExpired': { mutable: true },
  'team.roleGiven': { mutable: true },
  'auth.passwordForgotten': { mutable: true },
  'company.accountChanged': { mutable: false },
  'company.registrationEnding': { mutable: true },
  'company.downloadReady': { mutable: true },
  'company.deletionAsked': { mutable: false },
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

/** Where a notice reaches a person. The bell keeps a copy of each, also of one it does not count. */
export const NOTICE_CHANNELS = ['bell', 'browser', 'mail'] as const;
export type NoticeChannel = (typeof NOTICE_CHANNELS)[number];

/** Whether the bell counts it. One that is switched off is kept there as read. */
export function isNoticeWanted(kind: NoticeKind, muted: readonly string[]): boolean {
  return !LINES[kind].mutable || !muted.includes(kind);
}
