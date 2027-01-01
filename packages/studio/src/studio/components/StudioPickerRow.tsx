'use client';
import type { TranslatedText } from '@raylinea/contracts';
import type { PictureChoice } from '@raylinea/domain';
import { Button, Pressable, ShellGlyph } from '@raylinea/ui';

/** A row of the panel: a picture the design keeps, or Google's straight-down picture (part g). */
export type PanelChoice = PictureChoice | 'straight_down';

/** One picture to pick: its mark, its name, its line, and why it cannot be picked yet. */
export interface PictureOption {
  readonly choice: PanelChoice;
  readonly glyph: 'image' | 'camera' | 'grid';
  readonly title: TranslatedText;
  readonly line: TranslatedText;
  readonly off: TranslatedText | null;
}

/** An act under a row's words: Line up on the straight-down picture, Try again and Remove on yours. */
export interface PickerRowAct {
  readonly label: TranslatedText;
  readonly glyph: 'move' | 'trash' | 'retry';
  readonly onPress: () => void;
}

/**
 * One picture in the Picture panel, picked by a tap. A row with an act — the straight-down picture
 * picked carries Line up, your picture laid carries Remove, and Try again when it did not load — holds
 * it in its card, under its words: a button beside the radio, never inside it.
 */
export function StudioPickerRow({
  option,
  checked,
  onPress,
  acts,
}: {
  option: PictureOption;
  checked: boolean;
  onPress: () => void;
  /** The acts in the card; none on a plain row. */
  acts: readonly PickerRowAct[];
}) {
  const row = (
    <Pressable
      className="hg-studio-picker-row"
      accessibilityRole="radio"
      accessibilityState={{ checked, disabled: option.off !== null }}
      disabled={option.off !== null}
      onPress={onPress}
    >
      <ShellGlyph name={option.glyph} size="md" />
      <span className="hg-studio-picker-words">
        <span className="hg-studio-picker-title">{option.title}</span>
        <span className="hg-studio-picker-line">{option.off ?? option.line}</span>
      </span>
      {/* The picture in force carries the tick, as the studio's other choice rows do. */}
      <span className="hg-studio-picker-tick" aria-hidden>
        {checked ? <ShellGlyph name="check" size="sm" /> : null}
      </span>
    </Pressable>
  );
  if (acts.length === 0) return row;
  return (
    <div className="hg-studio-picker-card" data-checked={checked}>
      {row}
      <div className="hg-studio-picker-card-act">
        {acts.map((act) => (
          <Button
            key={act.glyph}
            variant="secondary"
            size="sm"
            icon={<ShellGlyph name={act.glyph} size="sm" tone="current" />}
            onClick={act.onPress}
          >
            {act.label}
          </Button>
        ))}
      </div>
    </div>
  );
}
