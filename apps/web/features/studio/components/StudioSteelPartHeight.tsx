'use client';
import {
  type SteadyStudio,
  type SteelHeightFigure,
  type SteelHeightSheet,
  type SteelSideAsk,
  type SteelSideLine,
  steelLengthTypingOf,
  steelSideLaid,
} from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { ShellGlyph, useFormat } from '@raylinea/ui';
import type { Ref } from 'react';
import { StudioSteelNumber } from './StudioSteelNumber';
import { StudioSteelPartFoot } from './StudioSteelPartFoot';
import { StudioSteelPartScope } from './StudioSteelPartScope';

type HeightStudio = Pick<SteadyStudio, 'steel' | 'canUndo' | 'moves' | 'units'>;

/** The side view's room: its size, the margin either side its words stand in, its ceiling, its floor. */
const VIEW = { w: 320, h: 132, side: 58, ceiling: 20, floor: 104 } as const;
/**
 * Gaps of the drawing: the floor's ends, words beside a line, the low edge's size line, the tilt's
 * words over the panels, the spacing's line under the floor and its words, a size line's ticks.
 */
const GAP = { floor: 4, beside: 5, dim: 8, lift: 6, under: 8, words: 20, tick: 3 } as const;
/**
 * A row too tall for its depth is drawn with its legs cut, so the frame keeps the sheet's width: the leg
 * kept over the floor, the cut, the leg kept under the panels — in the view's units — and how much
 * wider the frame must come out for the cut to be worth it.
 */
const CUT = { stub: 10, open: 12, leg: 20, worth: 1.25 } as const;
/** The smallest span the drawing is scaled for, so a row of one leg is drawn too. */
const LEAST_M = 0.1;
/** A low edge this near the rule's least is at it. */
const AT_LEAST_M = 1e-6;

/** Where a height falls in the view: true to the frame's own scale, or past the cut in its legs. */
interface SideScale {
  readonly s: number;
  readonly y: (metres: number) => number;
  /** The heights the cut leaves out, in metres; `null` where the row is drawn whole. */
  readonly cut: { readonly lo: number; readonly hi: number } | null;
}

/** The scale that fills the view's width, cutting the legs where a whole drawing would leave it narrow. */
function sideScaleOf(width: number, height: number, low: number): SideScale {
  const room = { w: VIEW.w - VIEW.side * 2, h: VIEW.floor - VIEW.ceiling };
  const byWidth = room.w / Math.max(width, LEAST_M);
  const whole = Math.min(byWidth, room.h / Math.max(height, LEAST_M));
  const kept = room.h - CUT.stub - CUT.open - CUT.leg;
  const cutS = Math.min(byWidth, kept / Math.max(height - low, LEAST_M));
  const lo = CUT.stub / cutS;
  const hi = low - CUT.leg / cutS;
  if (cutS < whole * CUT.worth || hi <= lo)
    return { s: whole, y: (metres) => VIEW.floor - metres * whole, cut: null };
  const past = VIEW.floor - CUT.stub - CUT.open;
  return {
    s: cutS,
    y: (metres) => (metres <= lo ? VIEW.floor - metres * cutS : past - (metres - hi) * cutS),
    cut: { lo, hi },
  };
}

/** The two slashes where the cut leaves a line off and takes it up again. */
function cutLines(at: number): SteelSideLine[] {
  return [VIEW.floor - CUT.stub, VIEW.floor - CUT.stub - CUT.open].map((from) => ({
    kind: 'cut',
    a: { x: at - GAP.dim / 2, y: from + GAP.tick / 2 },
    b: { x: at + GAP.dim / 2, y: from - GAP.tick / 2 },
  }));
}

/** A line up from one height to another, in the parts the cut leaves of it. */
function upParts(
  scale: SideScale,
  from: number,
  to: number,
): readonly (readonly [number, number])[] {
  const { cut } = scale;
  if (cut === null || to <= cut.lo || from >= cut.hi) return [[from, to]];
  return [
    [from, cut.lo],
    [cut.hi, to],
  ];
}

/** An upright line of the drawing at `at`, from one height to another, in the parts the cut leaves of it. */
const uprights = (
  scale: SideScale,
  kind: SteelSideLine['kind'],
  at: number,
  from: number,
  to: number,
): SteelSideLine[] =>
  upParts(scale, from, to).map(([lo, hi]) => ({
    kind,
    a: { x: at, y: scale.y(lo) },
    b: { x: at, y: scale.y(hi) },
  }));

/** The size line under the floor from one leg to the last, ticked at both ends. */
function apartLines(from: number, to: number): SteelSideLine[] {
  const under = VIEW.floor + GAP.under;
  const tick = (x: number): SteelSideLine => ({
    kind: 'dim',
    a: { x, y: under - GAP.tick },
    b: { x, y: under + GAP.tick },
  });
  return [tick(from), { kind: 'dim', a: { x: from, y: under }, b: { x: to, y: under } }, tick(to)];
}

/**
 * The row from its side across the sheet's width: the floor, each leg with its length, the panels'
 * edge and its low edge, the tilt, and how far the legs stand apart. True to scale; a row too tall for
 * its depth has its legs cut, marked so. No word crosses a line or another word: each stands at the
 * nearest place by its point clear of both (`steelSideLaid`), a leg's length on the leg's other side
 * where its own has no room; a word with no clear place is left out.
 */
function Figure({
  figure,
  said,
  tilt,
}: {
  figure: SteelHeightFigure;
  said: (metres: number) => string;
  /** The tilt in words: "15°". */
  tilt: string;
}) {
  const [low, high] = figure.panel;
  const xs = [...figure.legs.map((leg) => leg.x), low[0], high[0]];
  const tops = [...figure.legs.map((leg) => leg.top), high[1], figure.lowM];
  const [left, right] = [Math.min(...xs), Math.max(...xs)];
  const scale = sideScaleOf(right - left, Math.max(...tops), figure.lowM);
  const { y } = scale;
  const x0 = (VIEW.w - (right - left) * scale.s) / 2;
  const x = (metres: number) => x0 + (metres - left) * scale.s;
  const dimX = x(low[0]) - GAP.dim;
  const first = figure.legs[0];
  const last = figure.legs.at(-1);
  const apart =
    first === undefined || last === undefined || last === first
      ? null
      : { from: x(first.x), to: x(last.x), metres: last.x - first.x };
  const lines: SteelSideLine[] = [
    { kind: 'floor', a: { x: GAP.floor, y: y(0) }, b: { x: VIEW.w - GAP.floor, y: y(0) } },
    ...figure.legs.flatMap((leg) => uprights(scale, 'leg', x(leg.x), 0, leg.top)),
    ...(scale.cut === null
      ? []
      : [...figure.legs.map((leg) => x(leg.x)), dimX].flatMap((at) => cutLines(at))),
    { kind: 'panel', a: { x: x(low[0]), y: y(low[1]) }, b: { x: x(high[0]), y: y(high[1]) } },
    ...uprights(scale, 'dim', dimX, 0, low[1]),
    ...(apart === null ? [] : apartLines(apart.from, apart.to)),
  ];
  const asks: SteelSideAsk[] = [];
  if (apart !== null) {
    const at = {
      x: (apart.from + apart.to) / 2,
      y: VIEW.floor + GAP.words,
      anchor: 'middle' as const,
    };
    asks.push({ text: said(apart.metres), at });
  }
  asks.push(
    {
      text: tilt,
      at: { x: x(high[0]), y: y(high[1]) - GAP.lift * 2, anchor: 'end' },
      span: [0, VIEW.floor],
    },
    {
      text: said(figure.lowM),
      // Over a cut, its words stand in the cut, where no line is.
      at: {
        x: dimX - GAP.dim,
        y: scale.cut === null ? y(figure.lowM / 2) : VIEW.floor - CUT.stub - CUT.open / 2,
        anchor: 'end',
      },
      span: [y(low[1]), y(0)],
    },
    ...figure.legs.map((leg): SteelSideAsk => {
      const [from, to] = upParts(scale, 0, leg.top).at(-1) ?? [0, leg.top];
      return {
        text: said(leg.long),
        at: { x: x(leg.x) + GAP.beside, y: (y(from) + y(to)) / 2, anchor: 'start' },
        other: { x: x(leg.x) - GAP.beside, anchor: 'end' },
        span: [y(to), y(from)],
      };
    }),
  );
  const words = steelSideLaid(asks, lines, VIEW);
  return (
    <svg className="hg-steel-side" viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} aria-hidden="true">
      {lines.map((line, i) => (
        <line
          // biome-ignore lint/suspicious/noArrayIndexKey: a line's place in the drawing is its key
          key={i}
          className={`hg-steel-side-${line.kind}`}
          x1={line.a.x}
          y1={line.a.y}
          x2={line.b.x}
          y2={line.b.y}
        />
      ))}
      {words.map((word) => (
        <text
          key={`${word.text}:${word.x}:${word.y}`}
          x={word.x}
          y={word.y}
          textAnchor={word.anchor}
        >
          {word.text}
        </text>
      ))}
    </svg>
  );
}

/**
 * The height of a row: its low edge over the floor — the Panels step's own number,
 * written with its own function, so it changes in both — with a side view across the sheet's width,
 * the legs it gives, and what it does to the sun on the row behind. Under the rule's least it says the
 * least. The switch is *This row · All 11 rows*; the sheet changes the steel, so it has no ×.
 */
export function StudioSteelPartHeight({
  sheet,
  studio,
  words,
  footRef,
}: {
  sheet: SteelHeightSheet;
  studio: HeightStudio;
  words: StudioCanvasWords;
  footRef: Ref<HTMLElement> | null;
}) {
  const format = useFormat();
  const { hand, marks } = words.steel;
  const { moves } = studio.steel.legs;
  const said = (metres: number) => format.steelLength(metres, studio.units);
  const name = hand.height.low;
  const { frontM, backM, sun } = sheet;
  return (
    <section
      ref={footRef}
      className="hg-studio-glass hg-panels-card hg-steel-sheet hg-steel-leg-sheet"
      data-part="steel-height"
      aria-label={hand.height.title(sheet.number)}
    >
      <div className="hg-panels-page">
        <div className="hg-panels-head">
          <span className="hg-panels-names">
            <span className="hg-panels-title">{hand.height.title(sheet.number)}</span>
          </span>
        </div>
        <div className="hg-steel-leg-body">
          {sheet.figure === null ? null : (
            <figure className="hg-steel-height-figure">
              <Figure
                figure={sheet.figure}
                said={said}
                tilt={marks.tilt(format.number(Math.round(sheet.figure.tiltDeg)))}
              />
              <figcaption className="hg-spoken-only">
                {hand.height.figure(
                  said(sheet.figure.lowM),
                  String(Math.round(sheet.figure.tiltDeg)),
                )}
              </figcaption>
            </figure>
          )}
          <StudioSteelNumber
            name={name}
            // The low edge has no automatic of its own here: the arrow back is the Panels step's.
            length={{ ...sheet.low, hand: false }}
            units={studio.units}
            typing={steelLengthTypingOf(studio.units)}
            words={{ slideIt: words.slideIt, typeIt: words.typeIt, marks }}
            onSet={moves.setHeight}
            onAuto={() => undefined}
          />
          <div className="hg-steel-height-ends">
            <span>{hand.height.least(said(sheet.leastM))}</span>
            {sheet.walkUnderM === null || sheet.walkUnderM > sheet.low.max ? null : (
              <span>{hand.height.walkUnder(said(sheet.walkUnderM))}</span>
            )}
          </div>
          {sheet.low.metres < sheet.leastM - AT_LEAST_M ? (
            <p className="hg-steel-height-under">{hand.height.under(said(sheet.leastM))}</p>
          ) : null}
          {frontM === null ? null : (
            <div className="hg-steel-height-row">
              <ShellGlyph name="utility-pole" size="md" tone="current" />
              <span>{hand.height.legs}</span>
              <b>
                {backM === null ? said(frontM) : hand.height.legsAre(said(frontM), said(backM))}
              </b>
            </div>
          )}
          {sun === null ? null : (
            <div className="hg-steel-height-row">
              <ShellGlyph name="sun" size="md" tone="current" />
              <span>{hand.height.sun}</span>
              <b>{sun.kind === 'same' ? hand.height.same : hand.height.shades(sun.rows)}</b>
            </div>
          )}
        </div>
        <StudioSteelPartScope
          scopes={sheet.scopes}
          scope={sheet.scope}
          rows={sheet.rows}
          keep={0}
          words={hand}
          onScope={moves.setScope}
        />
        <StudioSteelPartFoot
          canUndo={studio.canUndo}
          words={words}
          said={null}
          onUndo={studio.moves.undo}
          onDone={studio.steel.moves.close}
        />
      </div>
    </section>
  );
}
