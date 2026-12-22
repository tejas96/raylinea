'use client';
import type {
  DesignPictureWire,
  EditTurnWire,
  MemberRef,
  SkyPicturePiece,
  SkyPictureWire,
} from '@raylinea/contracts';
import {
  EDIT_TURN_RENEW_SECONDS,
  type FormatPack,
  type History,
  historyOf,
  type LaidPicture,
  type NoPictureReason,
  objectPlacesAfter,
  type PictureChoice,
  type PictureStamp,
  placesAligned,
  type Read,
  roofFactsOf,
  type ShownPicture,
  type StudioDocument,
  straightDownShown,
  wiringRulesOf,
  withRiders,
} from '@raylinea/domain';
import { onlineManager, useQuery } from '@tanstack/react-query';
import { useCallback, useEffect, useInsertionEffect, useMemo, useRef, useState } from 'react';
import { queryKeys } from '../cache/keys';
import { DesignActRefusedError } from '../studio/studio-repository';
import { useRepositories } from './context';
import type { SkyLaid } from './sky-picture-laid';
import { skyLaidOf } from './sky-picture-laid';
import { wireDocument } from './studio-document-wire';
import { StudioSaveQueue, type StudioSaveState } from './studio-save-queue';
import type { SkyGroundLaid } from './use-sky-ground';
import { useSkyPicture } from './use-sky-picture';
import { useTenantId } from './use-tenant-id';

/** What the ground shows: the sky picture with its facts, nothing yet, or no picture and why. */
export type StudioPicture =
  | { readonly kind: 'waiting' }
  | {
      readonly kind: 'sky';
      readonly source: string;
      readonly credit: string;
      readonly metresPerPixel: number;
      readonly takenOn: string | null;
      readonly pieces: readonly SkyPicturePiece[];
      /** The softer picture round the sharp one; empty where the api gave none. */
      readonly around: readonly SkyPicturePiece[];
      /** The surround's sharpness: the ground one of its pixels covers; absent with none. */
      readonly aroundMetresPerPixel?: number;
      /** How close the camera comes: the site's sharpest sky picture sets it; absent, this one. */
      readonly closestMetresPerPixel?: number;
      /**
       * The picture as the ground lays it: the share of each piece's foot that carries the
       * provider's credit, cut off, and the pieces' boxes without it. `pieces` stay as sent.
       */
      readonly laid: SkyLaid;
      /**
       * The site's ground plan where the ground is drawn from it (`useSkyGround`): the wide and
       * wider pictures and the tiles, which the browser loads from Google. They lie at the sky
       * picture's place under the straight-down picture too. `null` on the fallback.
       */
      readonly ground: SkyGroundLaid | null;
    }
  /**
   * The company's own photo or drone map (`T-M05-002d`): its pieces in the picture's own units,
   * laid on the ground by `laid`. A drone map's sharpness, and whether its place was read.
   */
  | {
      readonly kind: 'own';
      readonly pictureKind: 'photo' | 'drone';
      readonly name: string;
      readonly takenOn: string | null;
      readonly metresPerPixel: number | null;
      readonly placeRead: boolean;
      readonly laid: LaidPicture;
      readonly pieces: readonly SkyPicturePiece[];
    }
  | { readonly kind: 'none'; readonly reason: NoPictureReason };

/**
 * Whether the reader may change the design now. `view-only` with an editor: another person holds
 * the turn. Without one: the reader may not edit designs, or the lead takes no more change.
 */
export type StudioEditing =
  | { readonly kind: 'opening' }
  | { readonly kind: 'editor' }
  | { readonly kind: 'view-only'; readonly editor: MemberRef | null };

/** A change that could not go is tried again this often while it waits. */
const RETRY_MS = 5_000;
/** A first ask for the turn to edit that had no answer is asked again after this. */
const FIRST_TURN_AGAIN_MS = 2_000;
const MS_PER_SECOND = 1_000;

export type Turn =
  | { readonly kind: 'unknown' }
  | { readonly kind: 'closed' }
  | { readonly kind: 'mine' }
  | { readonly kind: 'theirs'; readonly editor: MemberRef };

/** The sky picture's sharpness and date, read whether it shows or not: the picker names them. */
export interface SkyFacts {
  readonly metresPerPixel: number;
  readonly takenOn: string | null;
}

export function skyFactsOf(read: Read<SkyPictureWire>): SkyFacts | null {
  if (read.kind !== 'ready' || read.value.kind !== 'picture') return null;
  return { metresPerPixel: read.value.metresPerPixel, takenOn: read.value.takenOn };
}

/** Your picture's pieces, each with its box in the picture's own units. */
export function piecesOf(picture: DesignPictureWire): readonly SkyPicturePiece[] {
  return picture.files.flatMap((part) =>
    part.role === 'piece' && part.box !== null ? [{ image: part.url, ...part.box }] : [],
  );
}

/**
 * What the ground shows: the sky picture with its facts, or the company's own laid where the
 * document lays it, once each is read.
 */
export function pictureOf(
  shown: ShownPicture,
  sky: Read<SkyPictureWire>,
  own: { readonly read: Read<DesignPictureWire>; readonly laid: LaidPicture | null },
  skyLaid: SkyLaid | null,
  ground: SkyGroundLaid | null,
): StudioPicture {
  if (shown.kind === 'none') return shown;
  if (shown.kind === 'sky' && sky.kind === 'ready' && sky.value.kind === 'picture') {
    const { kind: _picture, around = [], ...facts } = sky.value;
    return { kind: 'sky', ...facts, around, laid: skyLaid ?? skyLaidOf(sky.value), ground };
  }
  if (shown.kind === 'own' && own.read.kind === 'ready' && own.laid !== null) {
    const picture = own.read.value;
    const pieces = piecesOf(picture);
    return {
      kind: 'own',
      pictureKind: picture.kind === 'drone' ? 'drone' : 'photo',
      name: picture.name,
      takenOn: picture.facts?.takenOn ?? null,
      metresPerPixel: picture.kind === 'drone' ? (picture.facts?.metresPerUnit ?? null) : null,
      placeRead: picture.facts?.centre != null,
      laid: own.laid,
      pieces,
    };
  }
  return { kind: 'waiting' };
}

/** The picture a roof is drawn on, kept so a newer one is told apart; `null` on the bare grid. */
export function stampOf(picture: StudioPicture): PictureStamp | null {
  if (picture.kind === 'sky') return { source: picture.source, takenOn: picture.takenOn };
  if (picture.kind === 'own') return { source: 'own', takenOn: picture.takenOn };
  return null;
}

/** The picture a roof drawn now is traced on. */
export function tracedOnOf(picture: StudioPicture): PictureChoice {
  return picture.kind === 'sky' || picture.kind === 'own' ? picture.kind : 'none';
}

/** Whether the reader may change the design now, and if not, whose turn it is. */
export function editingOf(
  canEdit: boolean | null,
  saving: StudioSaveState,
  turn: Turn,
  opened: boolean,
): StudioEditing {
  if (canEdit === null) return { kind: 'opening' };
  const shut = saving.kind === 'closed' || saving.kind === 'refused' || turn.kind === 'closed';
  if (!canEdit || shut) return { kind: 'view-only', editor: null };
  if (saving.kind === 'turn-held') return { kind: 'view-only', editor: saving.editor };
  if (turn.kind === 'theirs') return { kind: 'view-only', editor: turn.editor };
  if (turn.kind === 'unknown' || !opened) return { kind: 'opening' };
  return { kind: 'editor' };
}

/**
 * The turn to edit: taken on opening, renewed while open, given back on leaving. While another person
 * holds it, each renewal reads the design again, so the reader sees their changes; a turn that comes
 * free reads it as its last editor left it.
 */
/**
 * Whose turn it is after one ask: the reader's, another person's, or no one's on a closed lead,
 * which opens the studio view-only. `null` when no answer came: the turn stays as it was, and the
 * next renewal asks again.
 */
async function turnTaken(ask: () => Promise<EditTurnWire>): Promise<Turn | null> {
  try {
    const answer = await ask();
    return answer === null || answer.mine
      ? { kind: 'mine' }
      : { kind: 'theirs', editor: answer.editor };
  } catch (error) {
    return error instanceof DesignActRefusedError ? { kind: 'closed' } : null;
  }
}

export function useEditTurn(
  canEdit: boolean,
  designId: string,
  queue: StudioSaveQueue,
  readAgain: () => unknown,
): Turn {
  const repositories = useRepositories();
  const [turn, setTurn] = useState<Turn>({ kind: 'unknown' });
  useEffect(() => {
    if (!canEdit) return;
    let live = true;
    let held: Turn['kind'] = 'unknown';
    let again: ReturnType<typeof setTimeout> | undefined;
    const take = async () => {
      const next = await turnTaken(() => repositories.studio.takeEditTurn(designId));
      if (!live) return;
      // No answer to the first ask: asked again soon, not at the next renewal, so the studio does
      // not stay opening.
      if (next === null) {
        if (held === 'unknown') again = setTimeout(() => void take(), FIRST_TURN_AGAIN_MS);
        return;
      }
      // A turn that comes free reads the design as its last editor left it; while another person
      // holds it, each renewal reads it again, so the reader sees each change (`T-M05-005`).
      if (held === 'theirs') void readAgain();
      held = next.kind;
      setTurn(next);
    };
    void take();
    const renew = setInterval(() => void take(), EDIT_TURN_RENEW_SECONDS * MS_PER_SECOND);
    return () => {
      live = false;
      clearInterval(renew);
      clearTimeout(again);
      // A save still out or waiting keeps the turn: it is handed back once its last try lands, or
      // does not — nothing tries again once the studio is closed.
      void queue
        .lastTry()
        .then(() => repositories.studio.giveEditTurn(designId))
        .catch(() => undefined);
    };
  }, [canEdit, repositories, designId, queue, readAgain]);
  return turn;
}

/** A change that waits goes when the connection returns, and is tried again while it waits. */
export function useSaveRetries(queue: StudioSaveQueue, saving: StudioSaveState): void {
  useEffect(() => onlineManager.subscribe((online) => online && void queue.flush()), [queue]);
  useEffect(() => {
    if (saving.kind !== 'offline' && saving.kind !== 'failed') return;
    const again = setTimeout(() => void queue.flush(), RETRY_MS);
    return () => clearTimeout(again);
  }, [saving, queue]);
}

/**
 * The design's document as the studio holds it: read once for the opening, its history of every
 * change since, and the one queue that saves each change. The sky picture is read beside it,
 * fetched for this opening and dropped with it — never kept (`T-M05-002a`).
 */
export function useStudioDocument(designId: string, ready: boolean, formats: FormatPack) {
  const repositories = useRepositories();
  const tenantId = useTenantId();
  const designKey = queryKeys.studio.design(tenantId, designId);
  const documentQuery = useQuery({
    queryKey: [...designKey, 'document'],
    queryFn: ({ signal }) => repositories.studio.document(designId, signal),
    enabled: tenantId !== '' && ready,
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: 0,
  });
  const [history, setHistoryShown] = useState<History<StudioDocument> | null>(null);
  const savedStraight = history !== null && straightDownShown(history.present);
  const sky = useSkyPicture(designId, ready, designKey, tenantId, savedStraight);

  // What a move reads at the moment it runs. It changes only with the history shown, in the one
  // setter below, never while rendering: a render thrown away leaves it as the screen shows it.
  const latest = useRef(history);
  const setHistory = useCallback((next: History<StudioDocument>) => {
    latest.current = next;
    setHistoryShown(next);
  }, []);
  const [saving, setSaving] = useState<StudioSaveState>({ kind: 'saved' });
  const queue = useMemo(
    () =>
      new StudioSaveQueue({
        send: (baseVersion, document, opening) =>
          repositories.studio.saveDocument(designId, {
            baseVersion,
            document: wireDocument(document),
            opening,
          }),
        online: () => onlineManager.isOnline(),
        changed: setSaving,
      }),
    [repositories, designId],
  );

  // A document read — the first, or the one "Open theirs" asks for — starts the history and the queue.
  const { data: stored } = documentQuery;
  // The roof facts the studio reads its roofs' heights with, and a read is placed with: read when it
  // lands, never a reason to read it again.
  const facts = useMemo(() => roofFactsOf(formats), [formats]);
  const wiringRules = useMemo(() => wiringRulesOf(formats), [formats]);
  const factsNow = useRef(facts);
  useInsertionEffect(() => {
    factsNow.current = facts;
  }, [facts]);
  useEffect(() => {
    if (stored === undefined) return;
    // A design whose roofs are put back on the picture it shows takes what stands on them along,
    // and each thing on the ground to its place there.
    const read = stored.document;
    const aligned = withRiders(read, placesAligned(read));
    setHistory(historyOf(objectPlacesAfter(read, aligned, factsNow.current)));
    queue.start(stored.version);
  }, [stored, queue, setHistory]);
  return { documentQuery, ...sky, history, latest, setHistory, saving, queue, facts, wiringRules };
}
