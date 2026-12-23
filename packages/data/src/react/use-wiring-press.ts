'use client';
import {
  type CablePoint,
  cableHandSet,
  type EarthPitStands,
  type GroundPoint,
  type InHand,
  type PanelAt,
  panelKey,
  pitMoved,
  type RoofScene,
  type ScreenPoint,
  type StudioDocument,
  type StudioWiring,
  type Touched,
  type WiringFoot,
} from '@raylinea/domain';
import { touchedBy } from '@raylinea/domain/studio-kernel';
import { useRef } from 'react';
import type { PanelRowShown } from './panel-row-shown';
import { useStableMoves } from './stable-moves';
import { pointOf, pointsWith } from './wiring-dots';
import type { CableDot, WiringDrawn } from './wiring-drawn';
import { footOpens } from './wiring-foot-of';
import { type WiringHeld as Held, paintHeld } from './wiring-held';
import type { WiringMarkSaid } from './wiring-marks';
import type { WiringPress, WiringPressing } from './wiring-pressing';
import type { WiringFootShown, WiringMoves } from './wiring-screen-view';
import { middleSeen, type WiringTouch, wiringTouchOf } from './wiring-touch';

/** The part of the step a tap on a thing or a cable opens; `null` for a panel, which its string decides. */
function footTapped(touch: WiringTouch, offered: boolean): WiringFoot | null {
  switch (touch.of) {
    case 'box':
      return offered ? { kind: 'models', one: null } : { kind: 'box', box: touch.box };
    case 'thing':
      return { kind: 'move', thing: touch.thing };
    case 'cable':
      return { kind: 'cable', cable: touch.cable };
    default:
      return null;
  }
}

/** The inverter a name is of; `null` for a name of several. */
const boxNamed = ({ boxes }: Extract<WiringMarkSaid, { readonly of: 'box' }>): InHand | null => {
  const [first, ...more] = boxes;
  return first === undefined || more.length > 0 ? null : { of: 'box', box: first.id };
};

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
    } else if (string !== undefined) moves.openString(string.id, true);
    else moves.openFree();
  };

  /** Whether a tap there would open something now. */
  const opensAt = (touch: WiringTouch): boolean => {
    const offered = drawn.look === 'offer';
    const string = touch.of === 'panel' ? stringOf(touch.panel) : undefined;
    if (touch.of === 'panel' && foot?.kind === 'place') return true;
    const opened: WiringFoot | null =
      touch.of !== 'panel'
        ? footTapped(touch, offered)
        : string === undefined
          ? { kind: 'free' }
          : { kind: 'string', string: string.id };
    return opened !== null && footOpens(opened, { stands: !offered, editable: drawn.editable });
  };

  const grabPanel = (first: PanelAt): Held => {
    const string = drawn.strings.find(({ picked }) => picked)?.panels ?? [];
    return paintHeld(string, first, rows, moves);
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

  /** Whether a thing is the one in hand. */
  const isCarried = (thing: InHand): boolean =>
    thing.of === 'box'
      ? drawn.boxes.some(({ id, picked }) => picked && id === thing.box)
      : drawn.things.some((each) => each.picked && each.thing === thing);
  const touchCarried = (touch: WiringTouch | null): boolean => {
    if (touch?.of === 'box') return isCarried({ of: 'box', box: touch.box });
    return touch?.of === 'thing' && isCarried(touch.thing);
  };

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

  /** The middle of what the finger took; of a whole row that is its first one, which leads the others. */
  const middleOf = (what: Held['what'], press: WiringPress): ScreenPoint | null => {
    if (what === 'paint') return null;
    const [first, second] = drawn.boxes.filter(({ picked }) => picked);
    if (what === 'carry' && first !== undefined && second !== undefined) {
      return middleSeen(press, first.pose);
    }
    const touch = touchOf(press);
    return touch !== null && 'middle' in touch ? touch.middle : null;
  };

  /** What a press takes in hand; `null` is the camera's. */
  const holdOf = (touch: WiringTouch | null): Held | null => {
    if (drawn.hand === 'carry') return touchCarried(touch) ? grabThing() : null;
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
    const { tag } = press;
    // A name is no place: a tap on another thing's takes that one in hand.
    if (tag?.of === 'thing' || tag?.of === 'box') {
      const thing = tag.of === 'thing' ? tag.thing : boxNamed(tag);
      if (thing !== null && !isCarried(thing)) moves.openMove(thing);
      return;
    }
    const met = metBy(press);
    if (touch?.of === 'home') moves.putBack();
    else if (met !== null) moves.putAt(met);
  };

  /**
   * What the finger holds; `null` once the part that let it take that is closed (Esc, an Undo): all is as it
   * was before.
   */
  const inHand = (): Held | null => {
    const hand = held.current;
    if (hand === null) return null;
    const open = hand.what === 'dot' ? drawn.dots.length > 0 : drawn.hand === hand.what;
    if (open) return hand;
    held.current = null;
    hand.putBack();
    return null;
  };

  return useStableMoves<WiringPressing>({
    grab: (press) => {
      // With nothing to hold on the house no panel is looked for: the press is the camera's.
      const free = drawn.hand === null && drawn.dots.length === 0;
      held.current = free ? null : holdOf(touchOf(press));
      if (held.current === null) return null;
      const { what } = held.current;
      const middle = middleOf(what, press) ?? press.at;
      return { what, off: { x: middle.x - press.at.x, y: middle.y - press.at.y } };
    },
    dragTo: (press) => inHand()?.dragTo(press),
    drop: (moved) => {
      const hand = inHand();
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
      if (holds || (touch.of === 'pit' && drawn.hand === 'dig')) return 'hold';
      return opensAt(touch) ? 'open' : null;
    },
  });
}
