'use client';
import type { TranslatedText } from '@raylinea/contracts';
import type { FocusParts } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Pressable, ShellGlyph, type ShellGlyphName } from '@raylinea/ui';

/** A tool of the left bar: its glyph over its word. */
function Tool({
  glyph,
  label,
  pressed,
  open,
  disabled = false,
  onPress,
}: {
  glyph: ShellGlyphName;
  label: string;
  /** A tool that is a switch (Measure): whether it runs. */
  pressed?: boolean;
  /** A tool that opens a sheet (All steel): whether that sheet stands open. */
  open?: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      className="hg-steel-tool"
      accessibilityState={{
        disabled,
        ...(pressed === undefined ? {} : { selected: pressed }),
        ...(open === undefined ? {} : { expanded: open }),
      }}
      disabled={disabled}
      onPress={onPress}
    >
      <ShellGlyph name={glyph} size="md" tone="current" />
      <span>{label}</span>
    </Pressable>
  );
}

/**
 * The Structure step's left bar on a wide screen (`T-M05-005`, `M02`): each tool with its word, so a
 * person who has never seen a steel tool knows what it does. Only the tools that work stand here; Undo
 * and Redo keep their places, dim while they cannot act. A phone has none: Undo stands in its bar and the
 * rest under More, so nothing covers its foot.
 */
export function StudioSteelTools({
  parts,
  editable,
  measuring,
  canUndo,
  canRedo,
  words,
  onMeasure,
  onUndo,
  onRedo,
  onAddLeg,
  steelRows = 0,
  onAllSteel,
  allSteelOpen = false,
  phone,
  label = words.steel.tools,
}: {
  parts: FocusParts;
  editable: boolean;
  measuring: boolean;
  canUndo: boolean;
  canRedo: boolean;
  words: StudioCanvasWords;
  onMeasure: () => void;
  onUndo: () => void;
  onRedo: () => void;
  /** *Add leg* (`M16`): legs to place; `null` where the steel has no lines of legs to add to. */
  onAddLeg: (() => void) | null;
  /** Rows with steel: *All steel* (`E11`) stands while there is one. */
  steelRows?: number;
  onAllSteel?: () => void;
  /** All steel's sheet stands open: its tool looks on. */
  allSteelOpen?: boolean;
  /** A phone-width screen: the tools stand under More. */
  phone: boolean;
  /** What the bar is called: the Wiring step has the same one with its own name. */
  label?: TranslatedText;
}) {
  if (phone) return null;
  const measure = parts.measure === 'shown';
  const undo = editable && parts.undo === 'shown';
  const redo = editable && parts.redo === 'shown';
  const addLeg = editable && onAddLeg !== null;
  const all = steelRows > 0 ? (onAllSteel ?? null) : null;
  if (!measure && !undo && !redo && !addLeg && all === null) return null;
  return (
    <div className="hg-studio-glass hg-steel-tools" role="toolbar" aria-label={label}>
      {all === null ? null : (
        <Tool
          glyph="layers"
          label={words.steel.rows.list.title}
          open={allSteelOpen}
          onPress={all}
        />
      )}
      {addLeg && onAddLeg !== null ? (
        <Tool glyph="post-plus" label={words.steel.hand.place.addLegShort} onPress={onAddLeg} />
      ) : null}
      {measure ? (
        <Tool glyph="measure" label={words.steel.measure} pressed={measuring} onPress={onMeasure} />
      ) : null}
      {undo ? <Tool glyph="undo" label={words.undo} disabled={!canUndo} onPress={onUndo} /> : null}
      {redo ? <Tool glyph="redo" label={words.redo} disabled={!canRedo} onPress={onRedo} /> : null}
    </div>
  );
}
