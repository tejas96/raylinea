'use client';
import type { TranslatedText } from '@raylinea/contracts';
import type { SteadyStudio, SteelScopeView } from '@raylinea/data/react';
import type { PartScope } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { IconButton, Pressable, ShellGlyph } from '@raylinea/ui';
import type { ReactNode, Ref } from 'react';
import { StudioSteelPartFoot } from './StudioSteelPartFoot';
import { StudioSteelPartScope } from './StudioSteelPartScope';

export type SheetStudio = Pick<
  SteadyStudio,
  'steel' | 'canUndo' | 'moves' | 'units' | 'numberEntry' | 'editing'
>;

/** A choice among a few, as a chip that holds its own value; a whole finger tall. */
export function SheetChoice({
  on,
  label,
  children,
  disabled = false,
  onPress,
}: {
  on: boolean;
  label?: TranslatedText;
  children: ReactNode;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      className="hg-steel-size"
      accessibilityRole="radio"
      accessibilityState={{ checked: on, disabled }}
      disabled={disabled}
      {...(label === undefined ? {} : { accessibilityLabel: label })}
      onPress={onPress}
    >
      {children}
    </Pressable>
  );
}

/**
 * A sheet that changes the steel by hand: its
 * title, its body that scrolls inside, the switch pinned above *Undo* and a blue *Done*. It has no ×:
 * each change stands at once, *Undo* takes it back, *Done* closes. `part` names the switch's first
 * choice: this joint, this foot. A reader who may only look (`E09`) gets no switch, no *Undo* and no
 * *Done*: the sheet only says, and × closes it.
 */
export function StudioSteelSheetFrame({
  name,
  title,
  sub,
  scope,
  part,
  said,
  back,
  extra,
  studio,
  words,
  footRef,
  children,
}: {
  name: string;
  title: TranslatedText;
  sub?: string | null;
  scope: SteelScopeView | null;
  /** The switch's first choice, where it has one. */
  part?: TranslatedText;
  /** A short line beside *Undo*: what the change makes on the whole roof. */
  said?: string | null;
  /** The way back to the sheet this one opened from, by its chevron. */
  back?: { readonly label: TranslatedText; readonly onPress: () => void };
  /** A quiet act beside *Done*, as *Level*. */
  extra?: ReactNode;
  studio: SheetStudio;
  words: StudioCanvasWords;
  footRef: Ref<HTMLElement> | null;
  children: ReactNode;
}) {
  const { hand } = words.steel;
  const { moves } = studio.steel.hand;
  const scopeWords = {
    ...hand,
    scope: (one: PartScope, rows: number): TranslatedText =>
      one === 'part' && part !== undefined ? part : hand.scope(one, rows),
  };
  const editable = studio.editing.kind === 'editor';
  return (
    <section
      ref={footRef}
      className="hg-studio-glass hg-panels-card hg-steel-sheet hg-steel-leg-sheet hg-steel-hand-sheet"
      data-part={`steel-${name}`}
      aria-label={title}
    >
      <div className="hg-panels-page">
        <div className="hg-panels-head">
          {back === undefined ? null : (
            <IconButton label={back.label} variant="ghost" onClick={back.onPress}>
              <ShellGlyph name="chevron-left" size="md" />
            </IconButton>
          )}
          <span className="hg-panels-names">
            <span className="hg-panels-title">{title}</span>
            {sub == null ? null : <span className="hg-steel-hand-sub">{sub}</span>}
          </span>
          {/* A reader who may only look changes nothing here: × closes, as it closes what only says. */}
          {editable ? null : (
            <IconButton label={words.closeCard} variant="ghost" onClick={studio.steel.moves.close}>
              <ShellGlyph name="close" size="md" />
            </IconButton>
          )}
        </div>
        <div className="hg-steel-leg-body">{children}</div>
        {scope === null || !editable ? null : (
          <StudioSteelPartScope
            scopes={scope.scopes}
            scope={scope.on}
            rows={scope.rows}
            keep={scope.keep}
            words={scopeWords}
            onScope={moves.scope}
          />
        )}
        {editable ? (
          <StudioSteelPartFoot
            canUndo={studio.canUndo}
            words={words}
            said={said == null ? null : <span className="hg-steel-hand-said">{said}</span>}
            extra={extra}
            onUndo={studio.moves.undo}
            onDone={studio.steel.moves.close}
          />
        ) : null}
      </div>
    </section>
  );
}
