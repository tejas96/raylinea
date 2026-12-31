import type { DesignDetail } from '@raylinea/contracts';
import {
  type DrawnFrom,
  type GroundPoint,
  type History,
  historyAfter,
  historyMadeIn,
  historyWithObjectPlaces,
  historyWithPlacesKept,
  historyWithRiders,
  type LidarEvent,
  type PictureChoice,
  pictureSwitched,
  pictureUpdatedOver,
  type RoofFacts,
  type RoofStepEvent,
  type RoofStepState,
  type SkyPictureRead,
  type StepInHand,
  type StudioDocument,
  type StudioView,
  type ViewPlace,
  type WiringRules,
} from '@raylinea/domain';
import { useMemo, useState } from 'react';
import type { DesignChange } from './panels-commit';
import { type SteelGuard, useSteelHeld } from './steel-held';
import { fitsSave } from './studio-document-wire';
import type { StudioPicture } from './studio-picture';
import type { StudioSaveQueue } from './studio-save-queue';
import { sitePhasesOf } from './use-supply-save';

/**
 * The camera's view picked: a view that waits for a roof is not taken,
 * whoever asks for it. LiDAR is 3D only: the top view turns it off, and the LiDAR
 * button brings it back. A new roof is drawn, or typed, in the top view only: leaving it in the Roof
 * step drops the draft; in another step the draft waits for the Roof step. A roof's sheet stays open in
 * either view: its height in hand is kept first, and a height that is refused keeps the view, with its
 * reason showing.
 */
export function seeOf(input: {
  readonly views: readonly ViewPlace[];
  /** The step in hand. */
  readonly steps: { readonly step: StepInHand };
  readonly step: { readonly current: RoofStepState };
  readonly act: (event: RoofStepEvent) => void;
  readonly sheet: { readonly viewing: (next: StudioView) => boolean };
  readonly setView: (next: StudioView) => void;
  readonly setSeen3d: (seen: boolean) => void;
  readonly lidarAct: (event: LidarEvent) => void;
}): (next: StudioView) => void {
  return (next) => {
    if (!input.views.some((place) => place.view === next && place.lock === null)) return;
    if (next === 'top') input.lidarAct({ kind: 'off' });
    const held = input.step.current.kind;
    const drafted = input.steps.step === 'roof' && (held === 'drawing' || held === 'typing');
    if (next !== 'top' && drafted) input.act({ kind: 'cancel' });
    if (next === '3d') input.setSeen3d(true);
    if (!input.sheet.viewing(next)) return;
    input.setView(next);
  };
}

/** The picture the roofs were drawn on is newer now. */
export function pictureUpdatedFor(
  document: StudioDocument | null,
  sky: SkyPictureRead,
  picture: StudioPicture,
): boolean {
  return pictureUpdatedOver(
    document?.drawnOn ?? null,
    sky.kind === 'ready' ? sky.takenOn : null,
    picture.kind === 'own' ? picture.takenOn : null,
  );
}

/**
 * Drawing happens in the top view only: the camera flies there first. A roof's sheet is the 3D
 * view's: its height is kept and it closes, as when the top view is picked; a height that is
 * refused keeps the sheet, and nothing is drawn. With `corners` the drawing starts from them,
 * ready for Close shape: a stair room the Objects step found, or a thing made a roof; `from` says what
 * it is, with corners or with none.
 * LiDAR is 3D only: it goes off with the flight, as when the top view is picked (`seeOf`), so Make it
 * a roof or Go to Roof from inside LiDAR never leaves it on behind the top view.
 */
export function drawOf(
  sheet: { readonly moves: { readonly done: () => boolean } },
  setView: (next: StudioView) => void,
  lidarAct: (event: LidarEvent) => void,
  moves: {
    readonly draw: () => void;
    readonly drawFrom: (corners: readonly GroundPoint[], from?: DrawnFrom) => boolean;
  },
): (corners?: readonly GroundPoint[] | null, from?: DrawnFrom) => boolean {
  return (corners, from) => {
    // A sheet that will not close keeps the drawing from starting: `false`.
    if (!sheet.moves.done()) return false;
    // Only a list of corners starts from them: a press handed in (an event) draws as the pencil. A kind
    // alone is drawn from none. Refused while the picture is on its way, the view stays as it is.
    const given = Array.isArray(corners) ? corners : [];
    if (given.length === 0 && from === undefined) moves.draw();
    else if (!moves.drawFrom(given, from)) return false;
    lidarAct({ kind: 'off' });
    setView('top');
    return true;
  };
}

/**
 * A person's change: shown and saved, refused where the reader may not edit; held unsaved where it
 * asks a question first, the step's own too (`said`). A roof moved whole moves on the picture on screen
 * alone (RFC "Lines go with the picture").
 */
export function changeOf(
  editable: boolean,
  latest: { readonly current: History<StudioDocument> | null },
  setHistory: (next: History<StudioDocument>) => void,
  queue: { readonly put: (document: StudioDocument) => void },
  /** Told whether the design is full: a change whose save would pass the studio's size limit (`fitsSave`). */
  full: (on: boolean) => void,
  facts: RoofFacts,
  /** What the strings on the panels are cut by. */
  rules: WiringRules,
  /** The phases of the site's meter; `null` while nobody told them. */
  phases: 1 | 3 | null,
  /** The step the change is made in, which Undo names it by. */
  madeIn: StepInHand,
  /** The steel's guard (`steel-held.ts`): new rows take steel; steel a hand changed is asked of first. */
  steel?: SteelGuard,
): DesignChange {
  return (next, said) => {
    if (!editable || next === latest.current) return false;
    const made = historyMadeIn(next, madeIn);
    // What stands on a roof — a thing, a row of panels — rides with it in the same step,
    // so one Undo brings both back; a thing on the ground goes to its
    // place on a picture switched to, in the same step too.
    const ridden = historyWithObjectPlaces(
      latest.current,
      historyWithRiders(latest.current, historyWithPlacesKept(latest.current, made), rules, phases),
      facts,
    );
    const guarded = steel?.check(latest.current, ridden, said) ?? { kind: 'go', history: ridden };
    if (guarded.kind === 'wait') return false;
    const kept = guarded.kind === 'held' ? guarded.held.shown : guarded.history;
    // Roofs, things, rows and wiring each fit at their caps, but not all at once: a change whose save would
    // pass the size limit is refused here, for every step, and the bar says the design is full.
    if (!fitsSave(kept.present)) {
      full(true);
      return false;
    }
    full(false);
    setHistory(kept);
    // A change held for its question is shown, and saved only with the answer; an Undo back to the
    // design as saved saves nothing.
    if (guarded.kind === 'held') steel?.hold(guarded.held);
    else if (guarded.kind === 'go') queue.put(kept.present);
    return true;
  };
}

/** A person's change and a system value, each made once for what it writes to. */
export function useStudioChanges(
  editable: boolean,
  latest: { readonly current: History<StudioDocument> | null },
  setHistory: (next: History<StudioDocument>) => void,
  queue: Pick<StudioSaveQueue, 'put' | 'owe'>,
  facts: RoofFacts,
  rules: WiringRules,
  opened: DesignDetail | null,
  madeIn: StepInHand,
) {
  const phases = sitePhasesOf(opened?.site ?? null);
  // A change refused for the save's size: the bar says so until the next change is kept, or ×.
  const [full, setFull] = useState(false);
  const { guard, ask } = useSteelHeld(latest, setHistory, queue, rules);
  const change = useMemo(
    () =>
      changeOf(editable, latest, setHistory, queue, setFull, facts, rules, phases, madeIn, guard),
    [editable, latest, setHistory, queue, facts, rules, phases, madeIn, guard],
  );
  const system = useMemo(
    () => systemChangeOf(editable, setHistory, queue, guard),
    [editable, setHistory, queue, guard],
  );
  return { change, system, full, setFull, closeFull: () => setFull(false), steelAsk: ask };
}

/**
 * When a system value is saved: at once, with the next paper or sign (`StudioSaveQueue.owe`), or never. One that is owed
 * is not even shown to a person who cannot save it: they see the design that its papers are made of.
 */
export type SystemSave = 'now' | 'owed' | 'never';

/** Writes a system value in, saved at once when nothing is said. */
export type SystemChange = (next: History<StudioDocument>, save?: SystemSave) => void;

/**
 * A system value written in — the system's place on the scan: shown, and for an editor saved in one
 * quiet write; never an Undo step, and never saved for a reader. While a held question waits — steel
 * changed by hand, a panel over a walkway, or a leg taken out past the bay rule — it rides on the held
 * change and is saved only with the answer (`steel-held.ts`).
 */
export function systemChangeOf(
  editable: boolean,
  setHistory: (next: History<StudioDocument>) => void,
  queue: Pick<StudioSaveQueue, 'put' | 'owe'>,
  steel?: Pick<SteelGuard, 'ride'>,
): SystemChange {
  return (next, save = 'now') => {
    if (save === 'owed' && !editable) return;
    // Asked before the screen moves on: the question stands while the screen shows its change.
    const held = steel?.ride(next) === true;
    setHistory(next);
    if (held || !editable || save === 'never') return;
    if (save === 'now') queue.put(next.present);
    else queue.owe(next.present);
  };
}

/**
 * A picture picked: one change of the design, each roof at its place there; none when it is the
 * one shown.
 */
export function pickPictureOf(
  latest: { readonly current: History<StudioDocument> | null },
  change: (next: History<StudioDocument>) => void,
): (choice: PictureChoice) => void {
  return (choice) => {
    const at = latest.current;
    if (at === null) return;
    const next = pictureSwitched(at.present, choice);
    if (next !== at.present) change(historyAfter(at, next));
  };
}

/** Roofs and a roof's sheet close; `false` when the sheet keeps a refused height in hand. */
export function allClosed(
  panel: { readonly moves: { readonly closePanel: () => void } },
  sheet: { readonly moves: { readonly done: () => boolean } },
): boolean {
  panel.moves.closePanel();
  return sheet.moves.done();
}

/**
 * Measure turning on (owner 2026-12-11): it is the job in hand, so the Roof step's job ends, Roofs
 * and a roof's sheet close, a picked roof or thing is let go, and the Objects step's job and panel
 * close: Measure only looks, and a handle in hand would change the design. In another step the Roof step's
 * job waits for it there.
 */
export function measureClears(input: {
  /** The step in hand. */
  readonly here: StepInHand;
  readonly act: (event: RoofStepEvent) => void;
  readonly panel: Parameters<typeof allClosed>[0];
  readonly sheet: Parameters<typeof allClosed>[1];
  readonly objects: {
    readonly stop: () => void;
    readonly closePanel: () => void;
    readonly pick: (id: string | null) => void;
  };
}): void {
  if (input.here === 'roof') input.act({ kind: 'cancel' });
  // A picked roof's handles would catch the taps on its corners.
  input.act({ kind: 'let_go' });
  allClosed(input.panel, input.sheet);
  input.objects.stop();
  input.objects.closePanel();
  input.objects.pick(null);
}
