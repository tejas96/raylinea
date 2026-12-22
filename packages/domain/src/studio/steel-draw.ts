/**
 * How the scene draws the steel (`T-M05-005`): only what an eye can see. A bar 70 mm wide is drawn
 * true where it stands 6 px wide or more, as a plain box down to 0.1 px — some 1 km off, past every
 * view of one house, the card's included — and not at all below that; the choice is made by table,
 * four times a second. A plain box thinner than 2 px on the screen is drawn 2 px wide, so a low frame
 * seen with its whole house stays in sight. The triangles stop at a hard cap. A site whose plain boxes
 * pass it shows the bars its panels lie on (`STEEL_LYING_BARS`) on every table first, so the whole roof
 * looks the same from far, and the rest of a table's boxes from 1 px, the nearest tables first. The true
 * shapes' part of the cap halves on a device too slow to keep the view moving. Its share of the frame
 * budget is `STEEL_DRAW_COST` (`object-draw-plan.ts`).
 */
export const STEEL_DRAW = {
  /** The bar the rule measures, in metres. */
  barM: 0.07,
  /** True shape from this many CSS pixels wide; a plain box from the second; nothing below it. */
  trueFromPx: 6,
  boxFromPx: 0.1,
  /** On a site whose plain boxes pass the cap: every bar and foot of a table from this many pixels. */
  wholeFromPx: 1,
  /** A plain box is drawn at least this many CSS pixels wide: widened, never hidden. */
  boxLeastPx: 2,
  /**
   * The steel's triangles stop at this many: plain boxes and feet first, then true shapes, nearest
   * first; layers drawn at once share it.
   */
  trueTriangles: 90_000,
  /**
   * A view moving at fewer frames a second than `slowFps` lets what the true shapes add over their
   * boxes take half the cap (`slowTrueShare`), counted apart from the boxes: the far true shapes go
   * first, the nearest keep theirs, the plain boxes and every number on the screen stay. The whole
   * cap comes back once the frames run at `fastAgainFps`, so the two never swap at every frame.
   */
  slowFps: 20,
  fastAgainFps: 30,
  slowTrueShare: 0.5,
  /** How often a second the looks are chosen again. */
  looksPerSecond: 4,
  /** The offer rises from this far under its place, in this long, once; with less motion it fades in. */
  riseM: 0.4,
  riseMs: 450,
  /** How much of a panel shows in this step, where the steel under it is the job. */
  panelGlass: 0.22,
} as const;
