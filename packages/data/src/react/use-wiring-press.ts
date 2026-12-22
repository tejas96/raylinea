'use client';
import {
  type CablePoint,
  cableHandSet,
  type GroundPoint,
  type PanelAt,
  panelKey,
  pitMoved,
  type RoofScene,
  type StudioDocument,
  type StudioWiring,
} from '@raylinea/domain';
import { type EarthPitStands, type Touched, touchedBy } from '@raylinea/domain/studio-kernel';
import { useRef } from 'react';
import { panelNear } from './panel-hit';
import type { PanelRowShown } from './panel-row-shown';
import { useStableMoves } from './stable-moves';
import { type CableDot, pointOf, pointsWith } from './wiring-dots';
import type { WiringDrawn } from './wiring-drawn';
import type { WiringFootShown, WiringMoves, WiringPressing } from './wiring-screen-view';
import { type WiringPress, type WiringTouch, wiringTouchOf } from './wiring-touch';

/** What a finger holds until it lets go. */
interface Held {
  readonly what: 'paint' | 'dot' | 'carry' | 'dig';
  readonly dragTo: (press: WiringPress) => void;
  readonly drop: (moved: boolean) => void;
  readonly putBack: () => void;
}

/** A tap opens the inverter, the board, the meter or the cable it meets. */
function tapped(touch: WiringTouch | null, moves: WiringMoves): void {
  if (touch?.of === 'box') moves.openBox(touch.box);
  else if (touch?.of === 'thing') moves.openMove(touch.thing);
  else if (touch?.of === 'cable') moves.openCable(touch.cable);
}

/**
 * A finger on the house in the Wiring step (`T-M05-006`): a tap opens the string, the inverter or the
 * cable under it; with a string open it paints panels onto it or off it; with a cable open it pulls a white
 * dot; with a thing in hand it carries that. A press on nothing of these is the camera's.
 */
export function useWiringPress(input: {
  readonly rows: readonly PanelRowShown[];
  readonly drawn: WiringDrawn;
  readonly foot: WiringFootShown | null;
  readonly moves: WiringMoves;
  readonly document: StudioDocument | null;
  readonly scene: RoofScene;
  readonly hold: (wiring: StudioWiring | null) => void;
}): WiringPressing {
  const { rows, drawn, foot, moves, document, scene, hold } = input;
  const held = useRef<Held | null>(null);
  const metBy = ({ sight, flat }: WiringPress): Touched | null =>
    document === null || flat ? null : touchedBy(document, scene, sight);
  const touchOf = (press: WiringPress) => wiringTouchOf(press, drawn, rows, metBy(press));
  const stringOf = (panel: PanelAt) => {
    const key = panelKey(panel);
    return drawn.strings.find(({ panels }) => panels.some((each) => panelKey(each) === key));
  };

  /** A panel of a string opens it, or gives it to the place that waits; one on no string says what to do. */
  const tapPanel = (panel: PanelAt) => {
    const string = stringOf(panel);
    if (foot?.kind === 'place') {
      const row = foot.place.strings.find(({ id }) => id === string?.id);
      if (row !== undefined && row.refused === null) moves.take(row.id);
      if (string === undefined && foot.place.fresh !== null) moves.makeHere();
    } else if (string !== undefined) moves.openString(string.id);
    else moves.openFree();
  };

  const grabPanel = (first: PanelAt): Held => {
    /** The panels of the string as the finger came down. */
    const own = new Set(drawn.strings.find(({ picked }) => picked)?.panels.map(panelKey));
    const panels = new Map([[panelKey(first), first]]);
    /** They join it, or go off it; `null` until the finger reaches a second panel. */
    let on = own.has(panelKey(first)) ? null : true;
    if (on) moves.paint([first], true, false);
    return {
      what: 'paint',
      dragTo: (press) => {
        const panel = panelNear(rows, press.sight, [], press.flat);
        if (panel === null || panels.has(panelKey(panel))) return;
        // From a panel of its own the second panel says it: over a free one the string grows, back along
        // itself it gets shorter.
        on ??= !own.has(panelKey(panel));
        panels.set(panelKey(panel), panel);
        moves.paint([...panels.values()], on, false);
      },
      drop: () => moves.paint([...panels.values()], on ?? false, true),
      putBack: () => moves.paint([], true, false),
    };
  };

  const grabDot = (dot: CableDot): Held | null => {
    if (foot?.kind !== 'cable' || document?.wiring === undefined) return null;
    const { wiring, roofs } = document;
    const { cable } = foot.cable;
    const points = wiring.bends?.find((bend) => bend.cable === cable)?.points ?? [];
    let to: readonly CablePoint[] | null = null;
    return {
      what: 'dot',
      dragTo: (press) => {
        const met = metBy(press);
        if (met === null) return;
        const roof = met.roof === null ? null : (roofs[met.roof]?.id ?? null);
        to = pointsWith(points, dot, pointOf(met, roof));
        hold(cableHandSet(wiring, cable, { points: to }));
      },
      drop: () => {
        hold(null);
        if (to !== null) moves.cableBend(to);
      },
      putBack: () => hold(null),
    };
  };

  /** A pit is dug in the ground: over a roof it stays where it was last. */
  const grabPit = (pit: EarthPitStands): Held | null => {
    const wiring = document?.wiring;
    if (wiring === undefined) return null;
    let to: GroundPoint | null = null;
    return {
      what: 'dig',
      dragTo: (press) => {
        const at = press.sight(0);
        const met = metBy(press);
        if (at === null || (met !== null && met.roof !== null)) return;
        to = at;
        hold(pitMoved(wiring, { of: pit.of, at }, pit.kept));
      },
      drop: () => {
        hold(null);
        if (to !== null) moves.movePit(pit, to);
      },
      putBack: () => hold(null),
    };
  };

  /** The thing in hand, where a press lies on it. */
  const isCarried = (touch: WiringTouch | null): boolean =>
    touch?.of === 'box'
      ? drawn.boxes.some(({ id, picked }) => picked && id === touch.box)
      : touch?.of === 'thing' &&
        drawn.things.some(({ thing, picked }) => picked && thing.of === touch.thing.of);

  const grabThing = (): Held => {
    let last: Touched | null = null;
    return {
      what: 'carry',
      dragTo: (press) => {
        const met = metBy(press);
        if (met === null) return;
        last = met;
        moves.holdAt(met);
      },
      drop: (moved) => {
        if (moved && last !== null) moves.putAt(last);
      },
      putBack: () => moves.holdAt(null),
    };
  };

  /** What a press takes in hand; `null` is the camera's. */
  const holdOf = (touch: WiringTouch | null): Held | null => {
    if (drawn.hand === 'carry') return isCarried(touch) ? grabThing() : null;
    switch (touch?.of) {
      case 'pit':
        return drawn.hand === 'dig' ? grabPit(touch.pit) : null;
      case 'panel':
        return drawn.hand === 'paint' ? grabPanel(touch.panel) : null;
      case 'dot':
        return grabDot(touch.dot);
      default:
        return null;
    }
  };

  /** A tap with a thing in hand puts it there; one on a blue place takes the studio's own. */
  const carryTo = (press: WiringPress, touch: WiringTouch | null) => {
    const met = metBy(press);
    if (touch?.of === 'home') moves.putBack();
    else if (met !== null) moves.putAt(met);
  };

  return useStableMoves<WiringPressing>({
    grab: (press) => {
      // With nothing to hold on the house no panel is looked for: the press is the camera's.
      const free = drawn.hand === null && drawn.dots.length === 0;
      held.current = free ? null : holdOf(touchOf(press));
      if (held.current === null) return null;
      const { what } = held.current;
      const touch = what === 'paint' ? null : touchOf(press);
      const middle = touch !== null && 'middle' in touch ? touch.middle : press.at;
      return { what, off: { x: middle.x - press.at.x, y: middle.y - press.at.y } };
    },
    dragTo: (press) => held.current?.dragTo(press),
    drop: (moved) => {
      const hand = held.current;
      held.current = null;
      hand?.drop(moved);
    },
    putBack: () => {
      const hand = held.current;
      held.current = null;
      hand?.putBack();
    },
    tapAt: (press) => {
      if (!drawn.here) return false;
      const touch = touchOf(press);
      if (drawn.hand === 'carry') carryTo(press, touch);
      else if (touch?.of === 'panel') tapPanel(touch.panel);
      else tapped(touch, moves);
      return true;
    },
    over: (press) => {
      if (!drawn.here) return null;
      const touch = touchOf(press);
      if (touch === null) return null;
      const holds = drawn.hand === 'carry' || touch.of === 'dot';
      return holds || (touch.of === 'pit' && drawn.hand === 'dig') ? 'hold' : 'open';
    },
  });
}
