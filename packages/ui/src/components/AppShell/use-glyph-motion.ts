import { theme } from '@raylinea/theme';
import { type RefObject, useLayoutEffect, useRef } from 'react';
import { useReducedMotion } from '../../primitives/use-reduced-motion';
import type { ShellGlyphName } from './ShellGlyph.icons';
import { GLYPH_MOVES } from './ShellGlyph.motion';
import type { GlyphMove } from './ShellGlyph.moves';

/** What a person presses: its icon moves as the pointer, a finger or the keyboard comes to it. */
const PRESSED =
  ':is(button, a[href], summary, label, [role="button"], [role^="menuitem"], [role="option"], [role="tab"], [role="radio"]):not(:disabled, [aria-disabled="true"], [data-disabled="true"])';

/** A tick says that something was just done or chosen, so it is drawn as it appears. */
const TICKS: ReadonlySet<ShellGlyphName> = new Set(['check', 'check-check', 'circle-check']);

/** The icons on the page that may move, and those that move now. */
const glyphs = new Map<Element, ShellGlyphName>();
const moving = new WeakSet<Element>();

function run(glyph: Element, move: GlyphMove): Animation[] {
  const { lines, frames, pace, apart = 0, after = 0, drawn } = move;
  const duration = theme.motion.durations[pace];
  const parts = lines?.map((at) => glyph.children[at]) ?? [...glyph.children];
  return parts.flatMap((part, order) => {
    if (part === undefined) return [];
    if (drawn) part.setAttribute('pathLength', '1');
    const delay = (after + order * apart) * duration;
    return [part.animate([...frames], { duration, delay, fill: 'backwards' })];
  });
}

/** One time from start to end: a pointer that leaves does not cut it, one that comes back does not start it anew. */
function play(glyph: Element, name: ShellGlyphName): void {
  if (moving.has(glyph)) return;
  moving.add(glyph);
  const runs = GLYPH_MOVES[name].flatMap((move) => run(glyph, move));
  void Promise.allSettled(runs.map((one) => one.finished)).then(() => moving.delete(glyph));
}

/**
 * The icons of what was reached, but not those of a button inside it. A press with nothing in it is
 * laid over a row and stands for that row.
 */
function reach(target: EventTarget | null, from: EventTarget | null): void {
  const pressed = target instanceof Element ? target.closest(PRESSED) : null;
  if (pressed === null || (from instanceof Node && pressed.contains(from))) return;
  const held = pressed.hasChildNodes() ? pressed : (pressed.parentElement ?? pressed);
  const own = held.closest(PRESSED);
  for (const glyph of held.querySelectorAll('.rl-shell-glyph')) {
    const name = glyphs.get(glyph);
    if (name !== undefined && glyph.closest(PRESSED) === own) play(glyph, name);
  }
}

const onPointer = (event: PointerEvent) => reach(event.target, event.relatedTarget);

const onFocus = (event: FocusEvent) => {
  if (event.target instanceof Element && event.target.matches(':focus-visible')) {
    reach(event.target, event.relatedTarget);
  }
};

/** One pair of listeners for the page, there while it holds an icon. */
function join(glyph: Element, name: ShellGlyphName): () => void {
  if (glyphs.size === 0) {
    document.addEventListener('pointerover', onPointer);
    document.addEventListener('focusin', onFocus);
  }
  glyphs.set(glyph, name);
  return () => {
    glyphs.delete(glyph);
    if (glyphs.size > 0) return;
    document.removeEventListener('pointerover', onPointer);
    document.removeEventListener('focusin', onFocus);
  };
}

/** Lets an icon move with what holds it. For a person who asked for less motion it stays still. */
export function useGlyphMotion(
  name: ShellGlyphName,
  still: boolean,
): RefObject<SVGSVGElement | null> {
  const calm = useReducedMotion();
  const ref = useRef<SVGSVGElement>(null);
  useLayoutEffect(() => {
    const glyph = ref.current;
    if (glyph === null || calm || still) return;
    if (TICKS.has(name)) play(glyph, name);
    return join(glyph, name);
  }, [name, calm, still]);
  return ref;
}
