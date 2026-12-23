'use client';
import type { CameraAsk } from '@raylinea/domain';
import { useEffect, useRef, useState } from 'react';
import type { CameraAsked } from '../components/camera-reveal';
import type { ChromeRoom } from './use-chrome-room';
import { type OwnView, useMovedSince } from './use-own-view';

/** The part at the foot, with the room the roofs were framed for. */
interface Framed {
  readonly open: boolean;
  /** The roofs were framed again for this part. */
  readonly asked: boolean;
  readonly bottom: number;
  /** How far the head reaches down, with a line under it over the map's middle (a walkway's rail note). */
  readonly top: number;
  readonly start: number;
  readonly card: string | null;
  /** The part gives the camera back itself as it closes (`FrameKept`). */
  readonly givesBack: boolean;
}

/** Whether what stands open now asks for another frame. */
function framesAgain(was: Framed, now: Omit<Framed, 'asked'>, moved: boolean): boolean {
  // A part that gives the camera back as it closes is never framed for again over the foot it leaves.
  if (was.open && was.givesBack && !now.open) return false;
  const taller = now.open && now.bottom > was.bottom;
  const returns = now.card !== null && now.card !== was.card;
  if (taller && (!was.open || returns)) return true;
  // A part the roofs were framed for gives its room back as it closes; one line about the roof took none.
  const closes = !now.open && was.open && was.asked;
  const back = returns && now.bottom !== was.bottom;
  // A line that comes under the head over the map's middle never covers the roofs' far edge.
  const lower = now.top > was.top;
  return !moved && (closes || back || taller || lower || now.start !== was.start);
}

/** The weather's parts draw round the whole house. */
const onWeather = (card: string | null): boolean => card?.startsWith('weather') === true;

/** What the ask is: the weather opening goes to the whole house it draws round; any other part makes room. */
function kindOf(was: Framed, now: Omit<Framed, 'asked'>, moved: boolean): CameraAsk {
  const opens = !was.open || !onWeather(was.card);
  return now.open && onWeather(now.card) && (opens || !moved) ? 'goes' : 'room';
}

/** What the roofs were framed for once the part that stands open now is seen. */
function framedAfter(
  was: Framed,
  now: Omit<Framed, 'asked'>,
  here: boolean,
  asks: boolean,
): Framed {
  const framed = asks || !now.open;
  return {
    open: here && now.open,
    asked: now.open && (asks || (was.open && was.asked)),
    bottom: framed ? now.bottom : was.bottom,
    top: framed ? now.top : was.top,
    start: now.start,
    card: framed ? now.card : was.card,
    // Held while the part stays open: it may say so a moment before or after it stands at the foot.
    givesBack: here && now.open && (now.givesBack || (was.open && was.givesBack)),
  };
}

/**
 * The Panels step frames the roofs as large as its room lets it: as the step is taken in
 * hand, as a part at its foot needs more room than the roofs were framed for, as that part closes, as a
 * line comes under the head, and as a list opens beside its tool. The step taken in hand sets an opening
 * view; each other ask only makes room, so a view the person moved keeps its zoom and its turn
 * (`cameraAnswer`). A part that stands lower than the pill, or turns a page to a shorter one, moves
 * nothing; one that comes back from under a taller one, as the card does from under the panel picker, is
 * framed for again.
 */
export function usePanelsFrame(
  here: boolean,
  open: boolean,
  /** Which card with pages of its own stands there (`useCardRoom`); `null` for any other part. */
  card: string | null,
  /** The camera keeps one thing in view itself: a row in hand, the place where people come up. */
  onOne: boolean,
  { bottom, top, start }: Pick<ChromeRoom, 'bottom' | 'top' | 'start'>,
  ownView: OwnView,
  /** The part open now gives the camera back itself as it closes: the card that changes the steel. */
  { givesBack }: { readonly givesBack: boolean },
): CameraAsked | null {
  /** The step has not framed anything yet since it was taken in hand. */
  const fresh = useRef(true);
  const [ask, setAsk] = useState<CameraAsked | null>(null);
  const was = useRef<Framed>({
    ...{ open: false, asked: false, bottom: 0, top: 0, start: 0 },
    ...{ card, givesBack },
  });
  // biome-ignore lint/correctness/useExhaustiveDependencies: a row let go frames the roofs by its own ask
  useEffect(() => {
    const now = { open, bottom, top, start, card, givesBack };
    const asks = here && !onOne && (fresh.current || framesAgain(was.current, now, moved()));
    if (!here) setAsk(null);
    else if (asks)
      setAsk({ on: {}, kind: fresh.current ? 'opens' : kindOf(was.current, now, moved()) });
    fresh.current = !here;
    was.current = framedAfter(was.current, now, here, asks);
  }, [here, open, bottom, top, start, card, givesBack]);
  // After the ask above, which reads the move: each part that opens then forgets it.
  const moved = useMovedSince(ownView, open);
  return ask;
}
