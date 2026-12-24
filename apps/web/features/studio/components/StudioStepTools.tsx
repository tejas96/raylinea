'use client';
import type { StudioScreen } from '@raylinea/data/react';
import type { FocusParts } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { IconButton, ShellGlyph } from '@raylinea/ui';
import { StudioSteelTools } from './StudioSteelTools';

/** What the tools read of the studio: none of it moves while a height or a number slides. */
export type ToolsStudio = Pick<
  StudioScreen,
  | 'moves'
  | 'lidar'
  | 'magnet'
  | 'pencil'
  | 'panel'
  | 'objects'
  | 'panels'
  | 'units'
  | 'measure'
  | 'step'
> & {
  /** A roof is picked in Roofs' bar: the magnet stands for the drags to come. */
  readonly roofPicked: boolean;
  /** The time strip is open. */
  readonly sunOpen: boolean;
  /** The Structure step's *Add leg* (`M16`); `null` while there are no legs to add to. */
  readonly addLeg: (() => void) | null;
  /** Rows with steel, and *All steel* (`E11`): it stands while there is one. */
  readonly steelRows: number;
  readonly allSteel: () => void;
  /** All steel's sheet stands open. */
  readonly allSteelOpen: boolean;
};

interface StepTools {
  readonly studio: ToolsStudio;
  readonly parts: FocusParts;
  readonly editable: boolean;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  readonly words: StudioCanvasWords;
  /** A phone-width screen. */
  readonly phone: boolean;
  readonly onUndo: () => void;
  readonly onRedo: () => void;
}

/** A phone's Measure and Redo while the wiring's bar rests: Undo stands in the bar, and in each card. */
function PhonePill({ studio, parts, editable, canRedo, words, onRedo }: StepTools) {
  const measure = parts.measure === 'shown';
  const redo = editable && parts.redo === 'shown';
  if (!measure && !redo) return null;
  return (
    <div
      className="hg-studio-glass hg-wiring-quick"
      role="toolbar"
      aria-label={words.wiring.bar.tools}
    >
      {measure ? (
        <IconButton
          label={words.steel.measure}
          pressed={studio.measure.on}
          onClick={studio.measure.moves.toggle}
        >
          <ShellGlyph name="measure" size="md" tone="current" />
        </IconButton>
      ) : null}
      {redo ? (
        <IconButton label={words.redo} disabled={!canRedo} onClick={onRedo}>
          <ShellGlyph name="redo" size="md" />
        </IconButton>
      ) : null}
    </div>
  );
}

/**
 * The left bar of the steps that live in 3D, its tools with their words: the Structure step's (`M02`), and
 * the Wiring and the Result step's, which only measure, undo and redo. A phone has none, so nothing covers the
 * foot: the Structure step's tools stand under More, the Wiring step, which has no More, has one small pill
 * at the top, and the Result step's stand over its card.
 */
export function StudioStepTools(props: StepTools) {
  const { studio, phone, words } = props;
  if (studio.step === 'wiring' && phone) return <PhonePill {...props} />;
  const { parts, editable, canUndo, canRedo, onUndo, onRedo } = props;
  const own =
    studio.step === 'structure'
      ? {
          onAddLeg: studio.addLeg,
          steelRows: studio.steelRows,
          onAllSteel: studio.allSteel,
          allSteelOpen: studio.allSteelOpen,
        }
      : {
          onAddLeg: null,
          label: studio.step === 'result' ? words.result.tools : words.wiring.bar.tools,
        };
  return (
    <div className="hg-studio-tools" data-side="left">
      <StudioSteelTools
        {...{ parts, editable, canUndo, canRedo, words, onUndo, onRedo, phone }}
        measuring={studio.measure.on}
        onMeasure={studio.measure.moves.toggle}
        {...own}
      />
    </div>
  );
}
