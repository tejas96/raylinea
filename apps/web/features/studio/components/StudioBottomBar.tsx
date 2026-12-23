'use client';
import {
  type FootHolder,
  type SteadyStudio,
  type StudioEditing,
  usePassingMessage,
} from '@raylinea/data/react';
import type { FocusParts, MeasurementSystem, NoWallWhy, StudioView } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { useFormat } from '@raylinea/ui';
import { memo, type Ref, useEffect, useRef } from 'react';
import { focusFor, useKeyLast } from '../hooks/use-key-last';
import type { BarView } from './bar-view';
import { lidarNoteShown } from './canvas-foot';
import { pillOf } from './StudioBarPills';
import { alertMessagesOf, barMessagesOf, isWalkedKey } from './StudioBarViews';
import { StudioFootNote } from './StudioFootNote';

/** The Objects step's note, by its key's tag (`objectsMessage`). */
const OBJECTS_NOTE = 'objects:';

/** A note that went by itself is closed as × closes it: what said it is put away (said once). */
const closeGone = (message: BarView) => message.onClose?.();

/**
 * The one bottom bar of the studio (`T-M05-002`). It is there only when there is something to
 * say: one message — information, a warning or an error — with its one act when it has its own,
 * and ×. With nothing to say it is not there, and the roof keeps the screen. While a job is in
 * hand (drawing, typing the size, your picture's card) the foot is that job's slim pill instead.
 */
export const StudioBottomBar = memo(function StudioBottomBar({
  barRef,
  studio,
  view,
  units,
  editing,
  words,
  part,
  crowded,
  noWall,
  road,
  phone,
  holder,
  onAway,
  onLeave,
}: {
  /** The foot the camera measures; `null` while a panel holds the foot (a roof's sheet, Roofs, the picker). */
  barRef: Ref<HTMLDivElement> | null;
  studio: SteadyStudio;
  view: StudioView;
  units: MeasurementSystem;
  editing: StudioEditing;
  words: StudioCanvasWords;
  /** Focus mode: the whole bar, its words alone, or none. */
  part: FocusParts['bottomBar'];
  /** The corner held is crowded by another on the screen: the bar asks for a closer look. */
  crowded: boolean;
  /** Where another roof takes the picked roof's side, so it has no parapet there; else `null`. */
  noWall: NoWallWhy | null;
  /** The street photo's hint shows at the foot: the start hint waits for it. */
  road: boolean;
  /** A phone-width screen, where the keyboard covers the foot. */
  phone: boolean;
  /**
   * What holds the foot: anything but the bar (a roof's sheet, Roofs, the picker, LiDAR) has only
   * what must not wait said, on its top edge — and, in LiDAR on the Objects step, the step's note
   * (`lidarNoteShown`).
   */
  holder: FootHolder;
  /** Where focus goes once a message is closed: the map. */
  onAway: () => void;
  /** Out of the studio, back to the lead's designs, saved: a step's *Done*. */
  onLeave: () => void;
}) {
  const format = useFormat();
  const { bar } = studio;
  const sheet = holder !== 'bar';
  const lidarNote = lidarNoteShown(studio, holder);
  const pill = sheet ? null : pillOf(studio, words, part, phone, onLeave);
  // The size card holds Place roof while the phone's keyboard covers the foot: nothing shows there.
  const typing = pill === null && bar?.kind === 'typing';
  // A job holds the foot — its pill, the size card, or a panel (a roof's sheet, Roofs, the picker).
  const job = sheet || part === 'hidden' || pill !== null || typing;
  const facts = { studio, view, units, words, format, crowded, part, noWall, road };
  // Every message is known to the hook, so one closed stays closed through a job; while a job
  // holds the foot only what must not wait shows, above it. The worst shows; an info line with
  // nothing to press goes by itself, × closes any.
  const urgent = new Set(alertMessagesOf(editing, facts).map((alert) => alert.key));
  const { shown, close: hide } = usePassingMessage(
    barMessagesOf(editing, { ...facts, part: part === 'hidden' ? 'main' : part }),
    // One note at a time (N15, L11): while LiDAR says why it is off, the bar's note steps aside.
    (message) =>
      !studio.lidar.view.why &&
      (!job ||
        urgent.has(message.key) ||
        (pill !== null && isWalkedKey(message.key)) ||
        (lidarNote && message.key.startsWith(OBJECTS_NOTE))),
    closeGone,
  );
  const actsHolder = useRef<HTMLSpanElement>(null);
  const noteHolder = useRef<HTMLDivElement>(null);
  const kind = pill === null ? (bar?.kind ?? 'start') : `pill-${bar?.kind}`;
  const keyed = useKeyLast();
  // A bar act that swaps the bar (Close shape, Cancel) takes its own button away:
  // focus goes to the new bar's main act, never lost to the page; its ring only after a key.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the bar's kind is what swaps the acts
  useEffect(() => {
    if (document.activeElement !== document.body) return;
    const holder = actsHolder.current ?? noteHolder.current;
    const next =
      holder?.querySelector<HTMLButtonElement>('button[data-variant="primary"]:not(:disabled)') ??
      holder?.querySelector<HTMLButtonElement>('button:not(:disabled)');
    focusFor(next, keyed.current);
  }, [kind]);
  // A chip that swaps the message (Round, a kind) takes itself away: focus goes to the new note's
  // act, else to the map — never lost to the page.
  const shownKey = shown?.key;
  const lastKey = useRef(shownKey);
  useEffect(() => {
    const was = lastKey.current;
    lastKey.current = shownKey;
    if (was === undefined || was === shownKey || document.activeElement !== document.body) return;
    const next = noteHolder.current?.querySelector<HTMLButtonElement>('button:not(:disabled)');
    if (next) focusFor(next, keyed.current);
    else onAway();
  }, [shownKey, onAway, keyed]);
  // The camera measures the foot: empty, the pill, or nothing while a panel holds it. A message
  // is never measured, so the roof does not move as one comes and goes; the tools lift above it.
  const foot = sheet ? null : pill !== null ? (
    <div ref={barRef} className="hg-studio-glass hg-studio-bar" data-kind="pill">
      <span ref={actsHolder} className="hg-studio-bar-acts">
        {pill}
      </span>
    </div>
  ) : (
    <div
      ref={barRef}
      className="hg-studio-glass hg-studio-bar"
      data-hidden="true"
      data-empty
      inert
    />
  );
  if (shown === null) return foot;
  return (
    <>
      {foot}
      <StudioFootNote
        // A new message is a new note: it rises in, as the first one did.
        key={shown.key}
        tone={shown.tone}
        line={shown.line}
        act={shown.act}
        chips={shown.chips}
        sign={shown.sign}
        aboveJob={job}
        actsRef={job ? undefined : noteHolder}
        close={
          shown.closable
            ? {
                label: shown.closeLabel ?? words.closeCard,
                onPress: () => {
                  hide();
                  shown.onClose?.();
                  onAway();
                },
              }
            : null
        }
      />
    </>
  );
});
