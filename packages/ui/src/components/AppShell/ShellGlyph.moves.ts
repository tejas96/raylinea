import { cssEasing, type DURATION, theme } from '@raylinea/theme';

/*
 * How an icon moves. Every number is in Lucide's own 24 box. A move plays once, from rest to rest (a line
 * that is drawn starts unseen), and is what the thing drawn does: a bell swings from its top, an arrow goes
 * its way.
 */

/** A point of the drawing: across, then down. */
export type GlyphPoint = readonly [across: number, down: number];

export interface GlyphMove {
  /** The lines that move, by their place in the drawing; every line where none is named. */
  readonly lines?: readonly number[];
  readonly frames: readonly Keyframe[];
  readonly pace: keyof typeof DURATION;
  /** Each line starts this share of the pace after the one before it. */
  readonly apart?: number;
  /** The first line waits this share of the pace. */
  readonly after?: number;
  /** The line is drawn along its length, which then counts as 1. */
  readonly drawn?: true;
}

const MIDDLE: GlyphPoint = [12, 12];

const EASE = cssEasing(theme.motion.easings['in-out']);

/** The transforms one after the other, turning and growing about one point. */
function through(transforms: readonly string[], [across, down]: GlyphPoint = MIDDLE): Keyframe[] {
  const transformOrigin = `${across}px ${down}px`;
  return transforms.map((transform) => ({ transform, transformOrigin, easing: EASE }));
}

/** Out by so much, and back. */
export function slide(across: number, down: number, lines?: readonly number[]): GlyphMove {
  return {
    lines,
    frames: through(['none', `translate(${across}px, ${down}px)`, 'none']),
    pace: 'ambient',
  };
}

/** Up, down, and one small bounce. */
export function hop(lines?: readonly number[]): GlyphMove {
  const up = (by: number) => `translateY(${-by}px)`;
  return { lines, frames: through(['none', up(2), 'none', up(0.8), 'none']), pace: 'ambient' };
}

/** Side to side, each time less: a thing that is off, or refused. */
export function shake(): GlyphMove {
  const by = (across: number) => `translateX(${across}px)`;
  return { frames: through(['none', by(-1.5), by(1.2), by(-0.7), 'none']), pace: 'ambient' };
}

/** From a point it hangs or stands on, each swing smaller than the last. */
export function swing(about: GlyphPoint, degrees: number, lines?: readonly number[]): GlyphMove {
  const turned = [1, -0.6, 0.4, -0.2].map((share) => `rotate(${degrees * share}deg)`);
  return { lines, frames: through(['none', ...turned, 'none'], about), pace: 'data' };
}

/** Over to one side, and back. */
export function lean(about: GlyphPoint, degrees: number, lines?: readonly number[]): GlyphMove {
  return {
    lines,
    frames: through(['none', `rotate(${degrees}deg)`, 'none'], about),
    pace: 'ambient',
  };
}

/** Round to where the drawing looks the same again: a quarter for a plus, all of it for an arrow. */
export function turn(degrees: number, lines?: readonly number[], about?: GlyphPoint): GlyphMove {
  return {
    lines,
    frames: through(['rotate(0deg)', `rotate(${degrees}deg)`], about),
    pace: degrees > 90 ? 'data' : 'ambient',
  };
}

/** Over its own middle line, to the same drawing. */
export function flip(lines: readonly number[]): GlyphMove {
  return { lines, frames: through(['scaleY(1)', 'scaleY(-1)']), pace: 'ambient' };
}

/** In a little, out a little, and still. */
export function pop(lines?: readonly number[], about?: GlyphPoint, to = 1.12): GlyphMove {
  return {
    lines,
    frames: through(['none', 'scale(0.9)', `scale(${to})`, 'none'], about),
    pace: 'ambient',
  };
}

/** Shorter from one point, and back to its size: a bar from its foot, an eye that blinks. */
export function squeeze(
  axis: 'X' | 'Y',
  to: number,
  lines?: readonly number[],
  about?: GlyphPoint,
  apart?: number,
): GlyphMove {
  return {
    lines,
    frames: through(['none', `scale${axis}(${to})`, 'none'], about),
    pace: 'ambient',
    apart,
  };
}

/** Paler, and back: a light, a wave. One after the other where `apart` is given. */
export function flash(lines?: readonly number[], apart?: number): GlyphMove {
  const frames = [1, 0.25, 1].map((opacity) => ({ opacity, easing: EASE }));
  return { lines, frames, pace: 'ambient', apart };
}

/** Drawn as a pen draws it, one line after the other. */
export function draw(lines: readonly number[]): GlyphMove {
  return drawn(lines, 1);
}

/** The same for lines whose data starts where a pen would end: Lucide's tick starts at its long arm. */
export function drawBack(lines: readonly number[]): GlyphMove {
  return drawn(lines, -1);
}

function drawn(lines: readonly number[], way: 1 | -1): GlyphMove {
  const pen = (left: number, opacity: number, offset?: number): Keyframe => ({
    strokeDasharray: '1 1',
    strokeDashoffset: way * left,
    opacity,
    offset,
    easing: EASE,
  });
  return {
    lines,
    // A round end draws a dot before the line has any length, so it is not seen until it has some.
    frames: [pen(1, 0), pen(0.9, 1, 0.1), pen(0, 1)],
    pace: 'emphasised',
    apart: 0.4,
    drawn: true,
  };
}
