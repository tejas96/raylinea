'use client';
import type { ModelView, StudioView } from '@raylinea/domain';
import type CameraControlsImpl from 'camera-controls';
import { type RefObject, useEffect, useRef, useState } from 'react';
import type { CameraFraming } from '../components/camera-framing';
import type { CameraGrip } from '../components/camera-grip';
import { rigView } from '../components/camera-moves';
import type { Riding } from '../components/camera-reveal';

/** Where the camera stood as another one took its place, and in which view. */
interface ViewLeft {
  readonly view: StudioView;
  readonly at: ModelView;
}

/**
 * Whether the view on show is the person's own, in one place for the whole canvas: they turned,
 * moved or zoomed it since an opening view was last set. It stands over the camera, so it outlives
 * the leg plan's and the walk's cameras, which take the studio's place.
 */
export class OwnView {
  private own = false;
  private moves = 0;
  private left: ViewLeft | null = null;
  private readonly answered = new WeakSet<object>();
  private readonly heard = new Set<() => void>();

  now = (): boolean => this.own;
  /** The person's moves so far: a part that opens counts from here (`useMovedSince`). */
  count = (): number => this.moves;

  /** The person moved the view: a drag, a wheel, a pinch, a zoom button, an arrow key. */
  taken = (): void => {
    this.own = true;
    this.moves += 1;
    this.pressed();
  };
  /** A hand is on the map: whatever still moves the view stops under it. A tap takes no view. */
  pressed = (): void => {
    for (const each of this.heard) each();
  };
  /** Told at each hand on the map and each move; gives back the way to stop. */
  onHand = (each: () => void): (() => void) => {
    this.heard.add(each);
    return () => this.heard.delete(each);
  };
  /** An opening view was set: the view is nobody's. */
  posed = (): void => {
    this.own = false;
  };

  wasAnswered = (ask: object): boolean => this.answered.has(ask);
  answer = (ask: object): void => {
    this.answered.add(ask);
  };

  /** Another camera takes the studio's place: where this one stood is kept for its return. */
  leave = (view: StudioView, at: ModelView): void => {
    this.left = { view, at };
  };
  /** The view left in this same view, once; `null` with none. */
  back = (view: StudioView): ModelView | null => {
    const was = this.left;
    this.left = null;
    return was?.view === view ? was.at : null;
  };
}

export function useOwnView(): OwnView {
  const [own] = useState(() => new OwnView());
  return own;
}

/** Whether the person moved the view since `since` last changed. Called after what reads it. */
export function useMovedSince(own: OwnView, since: unknown): () => boolean {
  const from = useRef(own.count());
  // biome-ignore lint/correctness/useExhaustiveDependencies: each new `since` forgets the moves before it
  useEffect(() => {
    from.current = own.count();
  }, [since]);
  return () => own.count() !== from.current;
}

/** Where the studio's camera stands, or was going, is kept as it makes way for another (`OwnView.leave`). */
export function useViewLeft(
  controls: RefObject<CameraControlsImpl | null>,
  view: StudioView,
  own: OwnView,
  { grip, riding }: { readonly grip: Pick<CameraGrip, 'pinned'>; readonly riding: Riding },
): void {
  const now = useRef(view);
  useEffect(() => {
    now.current = view;
  }, [view]);
  useEffect(() => {
    const rig = controls.current;
    return () => {
      riding.current?.();
      if (rig !== null) own.leave(now.current, rigView(rig, grip.pinned));
    };
  }, [controls, own, grip, riding]);
}

/**
 * The bars' room the camera's limits count on (`CameraFraming.free`): as it is while the view is
 * nobody's, and as it is at each press and move of the person's once it is theirs. Runs before the limits
 * are worked afresh for the new room.
 */
export function useLimitRoom(
  framing: CameraFraming,
  free: CameraFraming['free'],
  own: OwnView,
): void {
  const bars = useRef(free);
  useEffect(() => {
    bars.current = free;
    if (!own.now()) framing.free = free;
  }, [framing, free, own]);
  useEffect(
    () =>
      own.onHand(() => {
        framing.free = bars.current;
      }),
    [own, framing],
  );
}
