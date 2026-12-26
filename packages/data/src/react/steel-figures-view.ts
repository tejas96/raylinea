import type { SteelHoldsCounted, SteelHoldsShown, SteelUnweighed } from '@raylinea/domain';
import type { SteelShown } from './steel-sizes-view';

/**
 * A steel's figures on the Structure step's card, its tiles and the card that changes it: its section, kilos, legs and — for a frame lying on its roof, which has
 * no legs — its rails, or a rail-less one's brackets; whether they are still worked out, and whether the maker could not make it.
 */
export interface SteelTileFigures extends SteelHoldsShown {
  readonly size: SteelShown | null;
  readonly kg: number | null;
  /** What its kilos leave out, as nobody gave it: they say so. */
  readonly unweighed: SteelUnweighed | null;
  /**
   * `in`: its own answer is in. `coming`: it is not yet, so a figure shown is the one it showed before
   * — for the same steel, or its own before its steel changed — and a quiet working mark sits on it;
   * none shown, its place waits. `failed`: the maker could not make its steel, "Could not make this
   * one", never a bone that waits.
   */
  readonly made: 'in' | 'coming' | 'failed';
  /**
   * `coming` with the figures it showed before its steel changed — another steel's, not its own: its
   * working mark shows at once, never after a moment, so they are never read as the new ones.
   */
  readonly before: boolean;
}

/** What holds a steel up as its figures say it, each `null` until its answer is in. */
export const holdsShownOf = (figures: SteelHoldsCounted | null | undefined): SteelHoldsShown => ({
  legs: figures?.legs ?? null,
  rails: figures?.rails ?? null,
  brackets: figures?.brackets ?? null,
  seamClamps: figures?.seamClamps ?? null,
  parts: figures?.parts ?? null,
});
