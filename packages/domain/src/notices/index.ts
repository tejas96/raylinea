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
  'team.joined': { mutable: true },
  'team.inviteExpired': { mutable: true },
  'team.roleGiven': { mutable: true },
  'company.downloadReady': { mutable: true },
  'company.deletionAsked': { mutable: false },
} as const satisfies Readonly<Record<string, NoticeLine>>;
export type NoticeKind = keyof typeof NOTICE_KINDS;

const LINES: Readonly<Record<NoticeKind, NoticeLine>> = NOTICE_KINDS;

export const ALL_NOTICE_KINDS = Object.keys(NOTICE_KINDS) as readonly NoticeKind[];

export function isNoticeKind(name: string): name is NoticeKind {
  return Object.hasOwn(NOTICE_KINDS, name);
}

/** The kinds a profile shows a switch for. */
export const MUTABLE_NOTICE_KINDS = ALL_NOTICE_KINDS.filter((kind) => LINES[kind].mutable);

export function isNoticeWanted(kind: NoticeKind, muted: readonly string[]): boolean {
  return !LINES[kind].mutable || !muted.includes(kind);
}
