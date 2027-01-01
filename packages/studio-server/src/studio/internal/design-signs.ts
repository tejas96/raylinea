import type {
  DesignSignLine,
  DesignSignSaid,
  DesignSignStand,
  PaperSign,
  PaperSigns,
} from '@raylinea/contracts';
import {
  canonicalJson,
  type DesignChange,
  type DesignSignKind,
  mayReachCustomer,
  type RoofFacts,
  type SignOff,
  type SignOffDecision,
  type StudioDocument,
  signOffOf,
} from '@raylinea/domain';
import { designChanges, type SignedSite, signedOf, signedText } from '@raylinea/domain/server';
import { memberRefOf } from '@raylinea/server/wire-parts';

/** What the person wrote of a line; the papers of a sign are the server's. */
export type SignWritten = Omit<DesignSignSaid, 'papers'>;
export type SignPapers = NonNullable<DesignSignSaid['papers']>;

/** Whether a person wrote the same again as a kept line has: its papers are drawn anew at each try. */
export const isWrittenSame = (
  { papers: _papers, ...kept }: DesignSignSaid,
  written: SignWritten,
): boolean => canonicalJson(kept) === canonicalJson(written);

/** One line of a design's sign log, with the version it is of. */
export interface SignLine {
  readonly id: string;
  readonly kind: DesignSignKind;
  readonly decision: SignOffDecision;
  readonly said: DesignSignSaid;
  readonly decidedAt: Date;
  readonly decidedBy: string;
  readonly decidedByName: string | null;
  readonly sentTo: string | null;
  readonly sentToName: string | null;
  readonly paperFileId: string | null;
  readonly versionId: string;
  readonly version: number;
}

/** A design as a sign reads it: its drawing, and the site it is made for. */
export interface SignedOn {
  readonly document: StudioDocument;
  readonly site: SignedSite;
}

/**
 * Whether two designs have the same drawings: the electric sign is of all that they are drawn from. What a person said
 * of the BOM or of the year is on none of them.
 */
export function isDrawnSame(one: SignedOn, other: SignedOn, roofs: RoofFacts): boolean {
  const textOf = ({ document, site }: SignedOn) =>
    signedText(signedOf('electric', document, site, roofs));
  return textOf(one) === textOf(other);
}

/** Where one sign stands. */
export interface SignStand {
  readonly state: SignOff['kind'];
  readonly line: SignLine | null;
  readonly changes: readonly DesignChange[];
  /** It is given to the design as it is now, which may go to its customer as far as this sign goes. */
  readonly counts: boolean;
}

/** No line of the log: nobody signed it, and nobody sent it back. */
export const notSignedYet: SignStand = {
  ...{ state: 'awaiting', line: null, changes: [], counts: false },
};

/**
 * Where one sign stands: the newest lines of its kind, each read against the design as it is now by the code of
 * now, so a sign given before a release is judged as one given after it. `versions` holds what each approval
 * among the lines was given on.
 */
export function standOf(
  kind: DesignSignKind,
  newest: readonly SignLine[],
  versions: ReadonlyMap<string, SignedOn>,
  now: SignedOn,
  roofs: RoofFacts,
): SignStand {
  const contentOf = ({ document, site }: SignedOn) => signedOf(kind, document, site, roofs);
  const present = contentOf(now);
  const read = newest
    .filter((line) => line.kind === kind)
    .map((line) => {
      const on = versions.get(line.versionId);
      const content = line.decision === 'approved' && on !== undefined ? contentOf(on) : null;
      const record = {
        ...{ decision: line.decision, decidedBy: line.decidedBy },
        ...{ decidedAt: line.decidedAt.getTime() },
        designVersion: content === null ? '' : signedText(content),
      };
      return { line, content, record };
    });
  const text = signedText(present);
  const stands = signOffOf(
    read.map(({ record }) => record),
    text,
  );
  if (stands.kind === 'awaiting') return notSignedYet;
  const decided = read.find(({ record }) => record === stands.decision);
  return {
    state: stands.kind,
    line: decided?.line ?? null,
    changes:
      stands.kind === 'outdated' && decided?.content ? designChanges(decided.content, present) : [],
    counts: mayReachCustomer(stands, text),
  };
}

/** Whether the design was sent back since a person looked: they sign nothing unseen. */
export function isSentBackSince(
  newest: readonly SignLine[],
  { kind, seen }: { readonly kind: DesignSignKind; readonly seen: string | null },
): boolean {
  const last = newest.find((line) => line.kind === kind);
  return last?.decision === 'returned' && last.id !== seen;
}

function signLineOf(line: SignLine): DesignSignLine {
  const { signer, note, point, papers } = line.said;
  return {
    ...{ id: line.id, decision: line.decision, version: line.version, signer, note, point },
    ...{ at: line.decidedAt.toISOString(), paperFileId: line.paperFileId },
    by: { userId: line.decidedBy, name: line.decidedByName ?? '' },
    sentTo: memberRefOf(line.sentTo, line.sentToName),
    papers: papers && [...papers.codes],
  };
}

/** One sign as the wire carries it. */
export const signStandWireOf = ({ state, line, changes }: SignStand): DesignSignStand => ({
  ...{ state, changes: [...changes] },
  line: line === null ? null : signLineOf(line),
});

/** A sign as a paper of the design says it. One whose part of the design changed since is kept, and does not count. */
function paperSignOf({ state, line, counts }: SignStand): PaperSign | null {
  const signer = line?.said.signer;
  if (line === null || !signer || (state !== 'approved' && state !== 'outdated')) return null;
  const { outside: _outside, ...written } = signer;
  const papers = line.said.papers && [...line.said.papers.codes];
  return { ...written, version: line.version, counts, papers };
}

export const paperSignsOf = ({
  steel,
  electric,
}: Readonly<Record<DesignSignKind, SignStand>>): PaperSigns => ({
  steel: paperSignOf(steel),
  electric: paperSignOf(electric),
});
