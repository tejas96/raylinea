import type { PackLabel } from '../format/languages';
import type { IdentityPack, PersonalPaper } from '../identity/pack';

/** How far a paper of a customer is. */
export const PAPER_STATES = ['missing', 'asked', 'received', 'checked'] as const;
export type PaperState = (typeof PAPER_STATES)[number];

/** The kinds that need no law: a bill to read, pictures of the place, and whatever else comes. */
export const COMMON_PAPERS = ['electricityBill', 'sitePhotos', 'other'] as const;

export interface PaperKind {
  readonly type: string;
  /** `null` for one of ours, whose word is `paper.<type>`. */
  readonly name: PackLabel | null;
  /** In the list before anybody asked for it. */
  readonly isUsual: boolean;
  readonly keptCopy: PersonalPaper['keptCopy'];
}

/** What a customer can be asked for in this market, its own papers first. */
export function paperKindsOf({ personalPapers }: IdentityPack): readonly PaperKind[] {
  const own = personalPapers.map(({ type, name, isUsual, keptCopy }) => ({
    type,
    name,
    isUsual,
    keptCopy,
  }));
  const common = COMMON_PAPERS.filter((type) => !own.some((each) => each.type === type)).map(
    (type): PaperKind => ({ type, name: null, isUsual: type !== 'other', keptCopy: 'yes' }),
  );
  return [...own, ...common];
}

/** Files that came while nobody looked are `received`; only a person says that one is right. */
export function paperStateOf(paper: {
  readonly fileCount: number;
  readonly askedAt: unknown;
  readonly checkedAt: unknown;
}): PaperState {
  if (paper.checkedAt !== null) return 'checked';
  if (paper.fileCount > 0) return 'received';
  return paper.askedAt === null ? 'missing' : 'asked';
}

const DAY_MS = 24 * 60 * 60 * 1_000;
/** Nobody looks for a letter of two weeks ago; asking again makes a new address. */
export const PAPER_LINK_LIFE_MS = 14 * DAY_MS;
export const PAPER_FILES_MAX = 30;
