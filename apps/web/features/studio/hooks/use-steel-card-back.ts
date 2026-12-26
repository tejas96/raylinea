'use client';
import type { StudioScreen } from '@raylinea/data/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { FrameKept } from '../components/camera-reveal';
import { useCardKept } from './use-card-kept';
import { type OwnView, useMovedSince } from './use-own-view';
import { steelRowListed } from './use-steel-part-reveal';

/**
 * Whether the card that changes the steel (`M18`) stood and the card has held the step's foot since:
 * *No steel* puts the first card in its place ("Making the steel…" may stand between them), and an Undo
 * brings it back. The camera takes that stretch as one card: framed once, given back once.
 */
export function useSteelChangeStood(studio: StudioScreen): boolean {
  const here = studio.step === 'structure';
  const change = here && (studio.steel.card?.change ?? null) !== null;
  const cardFoot = here && studio.steel.foot?.kind === 'card';
  const [stood, setStood] = useState(false);
  const now = change || (cardFoot && stood);
  if (now !== stood) setStood(now);
  return now;
}

/**
 * The Structure step's card taking the foot back from one of its questions, the floor, a maker's sheet or
 * the taps they open (`R11`), or the first card taking the place of the card that changes the steel after
 * *No steel*: the house is framed again over the card, so the card never covers what a tap went close to,
 * and the whole house stands over the first card, never under the step's name. A person who moved the
 * view themselves keeps their view. `null` until the card comes back.
 */
export function useSteelCardBack(
  studio: StudioScreen,
  ownView: OwnView,
  /** The card that changes the steel stood, and the card has held the foot since (`useSteelChangeStood`). */
  changeStood: boolean,
): object | null {
  const here = studio.step === 'structure';
  const held = here ? (studio.steel.held?.kind ?? null) : null;
  // The first card, standing where the card that changes the steel stood.
  const first = changeStood && held === 'card' && (studio.steel.card?.change ?? null) === null;
  const [ask, setAsk] = useState<object | null>(null);
  const was = useRef({ held, first });
  // biome-ignore lint/correctness/useExhaustiveDependencies: the foot changing hands is what asks
  useEffect(() => {
    const back = was.current.held === 'roofs' && held === 'card';
    const comes = first && !was.current.first;
    if ((back || comes) && !moved()) setAsk({});
    else if (held !== 'card' && held !== 'roofs') setAsk(null);
    was.current = { held, first };
  }, [held, first]);
  // After the ask above, which reads the move: the card and its sheets are one stretch of moves.
  const moved = useMovedSince(ownView, held === 'card' || held === 'roofs');
  return ask;
}

/**
 * The part that takes the camera close to its own place (`useSteelFrames`): a row opened from All steel,
 * a lightning rod, taps on the roof, a slab joint's split, the places of the engineer's list.
 */
function closeUpOf(studio: StudioScreen) {
  if (studio.step !== 'structure') return null;
  const { foot, hand, engineer } = studio.steel;
  if (steelRowListed(studio) !== null) return 'row';
  if (foot?.kind === 'tap' || foot?.kind === 'rod') return foot.kind;
  if (hand.split !== null) return 'split';
  return engineer === null ? null : 'engineer';
}

/** The picked part a sheet stands over: the sheet slides the view, and closes back to that part. */
function sheetOverOf({ step, steel }: StudioScreen): string | null {
  const kind = step === 'structure' ? steel.foot?.kind : null;
  return kind === 'leg' || kind === 'joint' || kind === 'feet' ? steel.hand.inHand.nearKey : null;
}

/**
 * The parts of the step that frame the house for themselves and give the view back as they are left.
 * The card that changes the steel that stands (`M18`) frames the house over itself as it opens; left by
 * ×, Esc or the yes, it gives the camera back where it stood, so the person's zoom stays, as a sheet
 * keeps it. The first card *No steel* leaves in its place keeps that view to give back
 * (`useSteelChangeStood`), framed over itself meanwhile (`useSteelCardBack`). The weather (`W01`–`W10`)
 * frames the house with what it draws round it, and a part that goes close to its own place
 * (`closeUpOf`) that place; closed, the view from before it opened comes back. So does the view a picked
 * part's own sheet slid, as the sheet closes back to that part. A person who moved the view while one
 * stood keeps their own view, and one who picked another part on the steel keeps it in sight; a frame the
 * step asks as it goes flies on from there.
 */
export function useSteelViewKept(
  studio: StudioScreen,
  ownView: OwnView,
  changeStood: boolean,
): FrameKept {
  const here = studio.step === 'structure';
  const weather = here && studio.steel.weather !== null;
  const over = sheetOverOf(studio);
  const which = changeStood ? 'change' : weather ? 'weather' : (closeUpOf(studio) ?? over);
  const part = useMemo(() => (which === null ? null : { which }), [which]);
  const moved = useMovedSince(ownView, which);
  const { near, nearKey } = studio.steel.hand.inHand;
  const under = useRef(over);
  const another = near !== null && nearKey !== under.current;
  // Read as the part goes, before the move is forgotten: another step takes the camera on to its own view.
  const kept = useCardKept(part, !here || moved() || another);
  useEffect(() => {
    under.current = over;
  }, [over]);
  return kept;
}
