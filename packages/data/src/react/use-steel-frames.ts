'use client';
import type { SteelFrameRow } from '@raylinea/contracts';
import {
  engineerFrameOf,
  holdsOutright,
  landNamesOf,
  limitLinesOf,
  mapRead,
  type RoofHere,
  rowsOnFrames,
  type SteelFrame,
  type SteelFrameId,
  type SteelLimits,
  type SteelMarketFacts,
  type StudioDocument,
  steelFrameKept,
  steelOwnUsed,
  steelSectionName,
} from '@raylinea/domain';
import { useEffect, useMemo, useState } from 'react';
import { answerOf } from '../errors/errors';
import { useAction } from './action';
import { useRepositories } from './context';
import type { PanelsCommit } from './panels-commit';
import { useRead } from './read';
import { useSameData } from './same-data';
import { useStableMoves } from './stable-moves';
import type {
  DesignFrameShown,
  FramesPage,
  FramesScreen,
  FrameTyped,
  OwnFrameShown,
} from './steel-frames-view';
import { useSession } from './use-session';
import { ownFrameOf, useCompanyFrames } from './use-steel-makers';

/**
 * A company's own frames, from the Structure step: read while the sheet is open; *Keep this frame* sends the design's frame with what was typed and links the design's copy to
 * the company's row, one Undo step; a signature is the approver's, sent on the version last read; *Use
 * it* puts the company's frame under the design's rows. The company's later changes move nothing in a
 * design: it keeps the copy it took, and says when the company signed again.
 */

/** A design's frame as the company keeps it: no id, no link and no name of the design's own. */
type KeptFrame = Omit<SteelFrame, 'id' | 'own' | 'name'>;

/** The send a refusal met: someone changed the frame since it was read, or a signed frame's limits. */
function saidOf(error: unknown): FramesScreen['said'] {
  const answer = answerOf(error);
  if (answer?.status === 409) return 'conflict';
  if (answer?.status === 422) return 'signed';
  return 'failed';
}

/** Two frames' limits name the same: each key's value, whatever order the keys came in. */
const sameLimits = (a: SteelLimits, b: SteelLimits) => {
  const named = (limits: SteelLimits) =>
    JSON.stringify(Object.entries(limits).sort(([x], [y]) => x.localeCompare(y)));
  return named(a) === named(b);
};

/** Each company frame as the list and its sheet show it. */
function companyShown(
  rows: readonly SteelFrameRow[],
  document: StudioDocument | null,
  here: RoofHere,
  approver: boolean,
  land: readonly string[],
): OwnFrameShown[] {
  const steel = document?.steel;
  const counts = document === null ? new Map() : rowsOnFrames(document);
  return rows.map((row) => {
    const copy = steel?.frames.find((frame) => frame.own === row.id);
    const lines = limitLinesOf(row.frame.limits, here, { signed: row.signed !== null, land });
    const again =
      copy !== undefined && row.signed !== null && !sameLimits(copy.limits, row.frame.limits);
    return {
      id: row.id,
      name: row.name,
      ready: row.frame.ready,
      signed: row.signed,
      limits: row.frame.limits,
      lines,
      past: lines.filter((line) => line.past).length,
      rows: copy === undefined ? null : (counts.get(copy.id) ?? 0),
      againOn: again && row.signed !== null ? row.signed.on : null,
      archivable: approver || row.signed === null,
    };
  });
}

/** The design's frames as the list names them, each with the rows on it. */
function designShown(document: StudioDocument | null): DesignFrameShown[] {
  const steel = document?.steel;
  if (document === null || steel === undefined) return [];
  const counts = rowsOnFrames(document);
  return steel.frames.map((frame) => ({
    ...engineerFrameOf(document, steel, frame, counts),
    legs: frame.parts.leg === null ? null : steelSectionName(frame.parts.leg),
  }));
}

export function useSteelFrames(input: {
  /** The sheet stands at the step's foot. */
  readonly open: boolean;
  readonly document: StudioDocument | null;
  readonly latest: () => StudioDocument | null;
  readonly editable: boolean;
  readonly commit: PanelsCommit;
  readonly here: RoofHere;
  /** The market's land classes; `null`: its code names none. */
  readonly land: SteelMarketFacts['land'];
  readonly close: () => void;
  readonly engineer: () => void;
}): FramesScreen | null {
  const { open, document, editable, here, land } = input;
  const repositories = useRepositories();
  const roles = useSession().user?.tenant?.roles;
  const approver = useMemo(() => holdsOutright(roles ?? [], 'studio.approve_designs'), [roles]);
  const { query, reread } = useCompanyFrames(open);
  const [page, setPage] = useState<FramesPage>({ kind: 'list' });
  const [said, setSaid] = useState<FramesScreen['said']>(null);
  // Every opening starts at the list.
  useEffect(() => {
    if (!open) setPage({ kind: 'list' });
  }, [open]);
  const rows = query.data;
  const rowOf = (id: string) => rows?.find((row) => row.id === id);
  const failed = (error: unknown) => {
    setSaid(saidOf(error));
    if (answerOf(error)?.status === 409) void reread();
  };
  const keeping = useAction(
    async ({ steel, typed }: { frame: SteelFrameId; steel: KeptFrame; typed: FrameTyped }) => {
      const signed = approver && typed.signed !== null ? { signed: typed.signed } : {};
      return repositories.studio.addSteelFrame({
        name: typed.name,
        frame: { ...steel, limits: typed.limits },
        ...signed,
      });
    },
    {
      onDone: async (row, { frame, typed }) => {
        const linked = input.commit((now) =>
          steelFrameKept(now, frame, { id: row.id, name: row.name, limits: typed.limits }),
        );
        // The company keeps it either way; a design that could not take the link says so.
        if (!linked) setSaid('unlinked');
        else setPage({ kind: 'list' });
        await reread();
      },
      onFailed: failed,
    },
  );
  const signing = useAction(
    async ({ id, version, typed }: { id: string; version: number; typed: FrameTyped }) => {
      const signed = approver && typed.signed !== null ? { signed: typed.signed } : {};
      return repositories.studio.saveSteelFrame(id, version, {
        limits: { ...typed.limits },
        ...signed,
      });
    },
    {
      onDone: async (_row, { id }) => {
        setPage({ kind: 'frame', id });
        await reread();
      },
      onFailed: failed,
    },
  );
  const archiving = useAction((id: string) => repositories.studio.archiveSteelFrame(id), {
    onDone: async () => {
      setPage({ kind: 'list' });
      await reread();
    },
    onFailed: failed,
  });
  const moves = useStableMoves({
    open: (next: FramesPage) => {
      setSaid(null);
      setPage(next);
    },
    back: () => {
      setSaid(null);
      if (page.kind === 'list') input.close();
      else if (page.kind === 'sign' || page.kind === 'archive' || page.kind === 'full')
        setPage({ kind: 'frame', id: page.id });
      else setPage({ kind: 'list' });
    },
    keep: (frame: SteelFrameId, typed: FrameTyped) => {
      // Checked before sending: a frame gone from the design is said as such, never as a failed send.
      const own = input.latest()?.steel?.frames.find((each) => each.id === frame);
      if (own === undefined) {
        setSaid('gone');
        return;
      }
      const { id: _id, own: _link, name: _name, ...steel } = own;
      void keeping.run({ frame, steel, typed });
    },
    sign: (id: string, typed: FrameTyped) => {
      const row = rowOf(id);
      if (row === undefined) {
        setSaid('gone');
        return;
      }
      void signing.run({ id, version: row.version, typed });
    },
    use: (id: string, instead?: SteelFrameId) => {
      const row = rowOf(id);
      const now = input.latest();
      if (row === undefined || now === null) return;
      const used = steelOwnUsed(now, ownFrameOf(row), instead ?? null);
      if (used.kind === 'none') setSaid('no_rows');
      else if (used.kind === 'full') setPage({ kind: 'full', id, frames: used.frames });
      else {
        const document = used.document;
        // A design that could not take it (full, a question waiting) keeps the sheet and says so.
        if (document === now || input.commit(() => document)) setPage({ kind: 'frame', id });
        else setSaid('failed');
      }
    },
    archive: (id: string) => void archiving.run(id),
    engineer: input.engineer,
  });
  const listed = useRead(query);
  const company = useMemo(
    () =>
      mapRead(listed, (all) => companyShown(all, document, here, approver, landNamesOf({ land }))),
    [listed, document, here, approver, land],
  );
  const design = useSameData(designShown(document));
  const sending = keeping.pending || signing.pending || archiving.pending;
  return useMemo(
    () =>
      open ? { page, design, company, here, land, approver, editable, sending, said, moves } : null,
    [open, page, design, company, here, land, approver, editable, sending, said, moves],
  );
}
