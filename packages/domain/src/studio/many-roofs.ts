/**
 * The studio's vocabulary for many roofs, for every device: what a
 * roof is and what it is made of, how it meets the others, what it is called, where it stands, and
 * the 3D model's shape. The geometry behind them is the kernel's (`../studio-kernel.ts`).
 */
export * from './compass';
export { findsLeft } from './found-things';
export * from './roof-curves';
export * from './roof-dress';
export * from './roof-kind';
export { type KindLine, kindLineOf, roofSaidNow } from './roof-kind-line';
export {
  type RoofFacts,
  roofFactsOf,
  roofStartHeightM,
  roofTopsM,
} from './roof-levels';
export {
  type LineAct,
  type LineEndMover,
  type LineRef,
  type LinesInHand,
  linesRedo,
  linesWalk,
} from './roof-line-hand';
export * from './roof-lines';
export * from './roof-list';
export * from './roof-look';
export * from './roof-look-colour';
export * from './roof-look-kinds';
export * from './roof-material';
export type { MaterialPick } from './roof-material-set';
export * from './roof-meeting';
export { type RoofName, roofNameOf, roofNumber } from './roof-names';
export * from './roof-numbers';
export * from './roof-parts';
export * from './roof-round';
export * from './roof-scene';
export type {
  SceneDrawn,
  SceneMotion,
  SceneMove,
  SceneMoveKind,
} from './roof-scene-motion';
export * from './roof-sheet-rows';
export * from './roof-stairs';
export * from './roof-stairs-moment';
export * from './roof-stairs-set';
export { STICKS_OUT_MIN_M, sticksOutM } from './roof-sticks-out';
export * from './roof-top-marks';
export * from './roofs-panel';
