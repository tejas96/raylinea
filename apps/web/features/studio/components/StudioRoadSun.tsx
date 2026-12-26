'use client';
import { NO_SKY, type RoadDraw } from '@raylinea/data/react';
import type { FocusParts, RoadScreenPoint } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { IconButton, ShellGlyph } from '@raylinea/ui';
import { useCallback, useEffect, useRef } from 'react';
import { useFocusBack } from '../hooks/use-focus-back';
import type { LiveLook } from '../hooks/use-street-viewer';
import type { SunSkyShown } from '../hooks/use-sun-sky';

/** The studio's one sun, as the street photo big shows it (board frame 11). */
export interface RoadSun {
  /** The time strip's sun; `null` while the strip is closed. */
  readonly sky: SunSkyShown | null;
  readonly tool: FocusParts['roadSun'];
  readonly design: FocusParts['roadDesign'];
  /** The Sun tool: the strip opens, or closes while it is open. */
  readonly toggle: () => void;
}

/** The street photo big's sun, from the strip's sun and the studio's focus parts. */
export function roadSunOf(
  sky: SunSkyShown | null,
  parts: Pick<FocusParts, 'roadSun' | 'roadDesign'>,
  moves: { readonly openSun: () => void; readonly closeSun: () => void },
): RoadSun {
  return {
    sky,
    tool: parts.roadSun,
    design: parts.roadDesign,
    toggle: sky === null ? moves.openSun : moves.closeSun,
  };
}

/** An hour's dot on the photo, in CSS pixels: the same white bead with a gold ring as the scene's. */
const DOT_R = 3.5;

const PERCENT = 100;
const spot = (at: RoadScreenPoint) => `${at.x.toFixed(1)} ${at.y.toFixed(1)}`;
const runsPath = (runs: readonly (readonly RoadScreenPoint[])[]) =>
  runs.map((run) => run.map((at, i) => `${i === 0 ? 'M' : 'L'}${spot(at)}`).join('')).join('');
/** Each dot a small circle, all in one path, so a turn of the photo sets one attribute. */
const dotsPath = (dots: readonly RoadScreenPoint[]) =>
  dots
    .map(
      (at) =>
        `M${(at.x - DOT_R).toFixed(1)} ${at.y.toFixed(1)}a${DOT_R} ${DOT_R} 0 1 0 ${DOT_R * 2} 0a${DOT_R} ${DOT_R} 0 1 0 ${-DOT_R * 2} 0`,
    )
    .join('');

/** The sun's disc at its place on the photo, warm near the horizon, white when high (R13). */
function placeSun(disc: HTMLSpanElement | null, where: RoadScreenPoint | null, warmth: number) {
  if (disc === null) return;
  disc.dataset.hidden = String(where === null);
  if (where !== null) disc.style.transform = `translate(${where.x}px, ${where.y}px)`;
  disc.style.setProperty('--hg-sun-warm', `${Math.round(warmth * PERCENT)}%`);
}

/**
 * The studio's one sun on the street photo (part i; board frames 11 and 12): the day
 * picked as one solid gold path, the other days as faint ghosts, the whole hours, and the real sun
 * with its time — the same day and moment the time strip holds, so a day picked here is the day in
 * 3D. It stands far out in the sky, over every tree and roof of the photo, and follows the photo on
 * every frame it turns, placed in the page itself, never rendered again.
 */
export function StudioRoadSun({
  draw,
  look,
  sky,
}: {
  draw: RoadDraw;
  look: LiveLook;
  sky: SunSkyShown;
}) {
  const ghosts = useRef<SVGPathElement>(null);
  const casing = useRef<SVGPathElement>(null);
  const path = useRef<SVGPathElement>(null);
  const dots = useRef<SVGPathElement>(null);
  const sun = useRef<HTMLSpanElement>(null);
  const { day, now } = sky;

  useEffect(() => {
    const place = () => {
      const at = look.get();
      const drawn = at === null ? NO_SKY : draw.sky(at, day, now);
      const line = runsPath(drawn.path);
      ghosts.current?.setAttribute('d', drawn.ghosts.map(runsPath).join(''));
      casing.current?.setAttribute('d', line);
      path.current?.setAttribute('d', line);
      dots.current?.setAttribute('d', dotsPath(drawn.dots));
      placeSun(sun.current, drawn.sun, now.sun?.warmth ?? 0);
    };
    place();
    return look.subscribe(place);
  }, [draw, look, day, now]);

  return (
    <>
      <svg className="hg-road-sky" aria-hidden="true">
        <path ref={ghosts} className="hg-road-sky-ghost" />
        <path ref={casing} className="hg-road-sky-case" />
        <path ref={path} className="hg-road-sky-path" />
        <path ref={dots} className="hg-road-sky-dot" />
      </svg>
      <span ref={sun} className="hg-road-sun" data-hidden="true" aria-hidden="true">
        <span className="hg-road-sun-disc" />
        {sky.time === null ? null : <span className="hg-sun-time">{sky.time}</span>}
      </span>
    </>
  );
}

/**
 * The street photo big's Sun tool (board frame 11): at the head's end on a desktop, at the foot's
 * right on a phone, a thumb away. Pressed while the strip is open; the focus comes back to it when
 * the strip closes.
 */
export function RoadSunTool({
  sun,
  words,
  at: where,
}: {
  sun: RoadSun;
  words: StudioCanvasWords;
  at: 'head' | 'foot';
}) {
  const at = useRef<HTMLSpanElement>(null);
  const toTool = useCallback(() => at.current?.querySelector('button') ?? null, []);
  useFocusBack(sun.sky !== null, toTool);
  if (sun.tool === 'hidden') return null;
  return (
    // The studio's round tool that is on or off: the primary fill while on (`studio-tool-name.css`).
    <span ref={at} className="hg-studio-magnet hg-road-sun-tool" data-at={where}>
      <IconButton
        label={words.sun}
        variant="surface"
        pressed={sun.tool === 'on'}
        onClick={sun.toggle}
      >
        <ShellGlyph name="sun" size="md" />
      </IconButton>
    </span>
  );
}
