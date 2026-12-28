import type {
  BomPaperContent,
  DesignSignLine,
  DesignSignSaid,
  DesignSignStand,
  PaperSign,
} from '@raylinea/contracts';
import {
  type DesignChange,
  type DesignSignKind,
  type RoofFacts,
  type SignOff,
  type SignOffDecision,
  type StudioDocument,
  signOffOf,
} from '@raylinea/domain';
import { designChanges, type SignedSite, signedOf, signedText } from '@raylinea/domain/server';
import { memberRefOf } from '../../crm/crm.public';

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

/** Where one sign stands. */
export interface SignStand {
  readonly state: SignOff['kind'];
  readonly line: SignLine | null;
  readonly changes: readonly DesignChange[];
}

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
  const stands = signOffOf(
    read.map(({ record }) => record),
    signedText(present),
  );
  if (stands.kind === 'awaiting') return { state: stands.kind, line: null, changes: [] };
  const decided = read.find(({ record }) => record === stands.decision);
  return {
    state: stands.kind,
    line: decided?.line ?? null,
    changes:
      stands.kind === 'outdated' && decided?.content ? designChanges(decided.content, present) : [],
  };
}

function signLineOf(line: SignLine): DesignSignLine {
  const { signer, note, point } = line.said;
  return {
    ...{ id: line.id, decision: line.decision, version: line.version, signer, note, point },
    ...{ at: line.decidedAt.toISOString(), paperFileId: line.paperFileId },
    by: { userId: line.decidedBy, name: line.decidedByName ?? '' },
    sentTo: memberRefOf(line.sentTo, line.sentToName),
  };
}

/** One sign as the wire carries it. */
export const signStandWireOf = ({ state, line, changes }: SignStand): DesignSignStand => ({
  ...{ state, changes: [...changes] },
  line: line === null ? null : signLineOf(line),
});

/** A sign as a paper of the design says it. One whose part of the design changed since is kept, and does not count. */
function paperSignOf({ state, line }: SignStand): PaperSign | null {
  const signer = line?.said.signer;
  if (line === null || !signer || (state !== 'approved' && state !== 'outdated')) return null;
  const { outside: _outside, ...written } = signer;
  return { ...written, version: line.version, counts: state === 'approved' };
}

export const paperSignsOf = ({
  steel,
  electric,
}: Readonly<Record<DesignSignKind, SignStand>>): NonNullable<BomPaperContent['signs']> => ({
  steel: paperSignOf(steel),
  electric: paperSignOf(electric),
});
