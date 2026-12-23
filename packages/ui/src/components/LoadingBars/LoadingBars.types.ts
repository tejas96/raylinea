import type { TranslatedText } from '@raylinea/contracts';
/**
 * What one bar stands for while a list's record loads: `row` a closed section's header, `panel` a
 * section that will open with its fields, `control` a switch or one control row (40px —
 * the editor switch), `line` one line of a list of phrases — a mark and the
 * phrase beside it (`m-loading`), `option` one option card — its mark, its title and
 * its description (`m-loading`; two description lines in a narrow room, one in a
 * wide one), `count` one count in a tile, a caption-high box holding a short pill (`m-loading`), `text` one line of a paragraph — a card's or a block's body while its read is out
 * (`StateBody`), the lengths a paragraph's in turn. A size is a name, never a number from the caller, so two screens cannot draw the same
 * wait at two heights.
 */
export type LoadingBarSize = 'row' | 'panel' | 'control' | 'line' | 'option' | 'count' | 'text';

interface LoadingBarsBase {
  /** One bar per part of the list, in the list's order. */
  bars: readonly LoadingBarSize[];
}

/**
 * Either the bars are the busy region and carry its name, or they sit inside a busy region the
 * caller already named — one wait, announced once. A busy region with no name tells a screen
 * reader nothing, so one of the two is always said.
 */
export type LoadingBarsProps = LoadingBarsBase &
  (
    | {
        /** Required words — what is loading. */
        label: TranslatedText;
        inBusyRegion?: never;
      }
    | { inBusyRegion: true; label?: never }
  );
