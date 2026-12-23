'use client';
import type { TranslatedText } from '@raylinea/contracts';
import type { SteadyStudio, SteelOwnSize, SteelShapeSheet } from '@raylinea/data/react';
import { LEG_SHAPES, type LegShape, type SteelSize } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, Input, Pressable, ShellGlyph, useFormat } from '@raylinea/ui';
import { type Ref, useState } from 'react';
import { SteelSectionArt } from './StudioSteelArt';
import { StudioSteelPartFoot } from './StudioSteelPartFoot';
import { StudioSteelPartScope } from './StudioSteelPartScope';

type ShapeStudio = Pick<SteadyStudio, 'steel' | 'canUndo' | 'moves'>;

/** The shapes whose section has a lip a person types. */
const LIPPED: readonly LegShape[] = ['c', 'z', 'strut'];

const sameSize = (a: SteelSize | null, b: SteelSize) =>
  a !== null && a.shape === b.shape && a.h === b.h && a.b === b.b && a.t === b.t && a.lip === b.lip;

const legShapeOf = (shape: string | undefined): LegShape | null =>
  LEG_SHAPES.find((one) => one === shape) ?? null;

/** *Your own size*: four numbers and the weight a metre, from the maker's table. */
function OwnSize({
  shape,
  words,
  onUse,
}: {
  shape: LegShape;
  words: StudioCanvasWords['steel']['hand'];
  onUse: (typed: SteelOwnSize) => boolean;
}) {
  const [typed, setTyped] = useState({ h: '', b: '', lip: '', t: '', kgM: '' });
  const [wrong, setWrong] = useState(false);
  const pipe = shape === 'pipe';
  const lipped = LIPPED.includes(shape);
  const read = (text: string) => Number(text.replace(',', '.'));
  const field = (key: keyof typeof typed, label: TranslatedText) => (
    <Input
      key={key}
      label={label}
      type="decimal"
      density="functional"
      value={typed[key]}
      onChange={(value) => setTyped((now) => ({ ...now, [key]: value }))}
    />
  );
  return (
    <div className="hg-steel-own">
      {field('h', pipe ? words.ownField.across : words.ownField.h)}
      {pipe ? null : field('b', words.ownField.b)}
      {lipped ? field('lip', words.ownField.lip) : null}
      {field('t', words.ownField.t)}
      {field('kgM', words.ownField.kgM)}
      {wrong ? <p className="hg-steel-height-under">{words.ownWrong}</p> : null}
      <span className="hg-steel-own-use">
        <Button
          variant="secondary"
          size="md"
          onClick={() => {
            const h = read(typed.h);
            const used = onUse({
              shape,
              h,
              b: pipe ? h : read(typed.b),
              t: read(typed.t),
              lip: lipped ? read(typed.lip) : null,
              kgM: read(typed.kgM),
            });
            setWrong(!used);
          }}
        >
          {words.useOwn}
        </Button>
      </span>
    </div>
  );
}

/**
 * Another shape for a part — the legs, a purlin, a brace, a rafter or a beam, the sheet named for it:
 * the eight shapes in their one order, the
 * shape's sizes from the market's pack with their weight a metre and the table they come from, and
 * *Your own size*. The model changes as a size is tapped, as far as the switch reaches; the sheet changes
 * the steel, so it has no ×: *Undo* takes a change back, *Done* closes.
 */
export function StudioSteelPartShape({
  sheet,
  studio,
  words,
  footRef,
}: {
  sheet: SteelShapeSheet;
  studio: ShapeStudio;
  words: StudioCanvasWords;
  footRef: Ref<HTMLElement> | null;
}) {
  const format = useFormat();
  const { hand } = words.steel;
  const { moves } = studio.steel.legs;
  const now = legShapeOf(sheet.size?.shape);
  // The sheet shows the part's own shape. A shape tapped that has no size in the pack (its own size
  // to type) stays shown only while the part keeps the shape it had then: an Undo, or a size set from
  // elsewhere, shows the part's own again.
  const [opened, setOpened] = useState<{
    readonly shape: LegShape;
    readonly over: LegShape | null;
  }>();
  const kept = opened !== undefined && opened.over === now;
  const shown = kept ? opened.shape : (now ?? 'c');
  const [ownFor, setOwnFor] = useState<LegShape | null>(null);
  const own = ownFor !== null && ownFor === shown;
  const offers = sheet.offers[shown];
  const source = offers.find((offer) => sameSize(sheet.size, offer.size))?.source ?? null;
  const pickShape = (shape: LegShape) => {
    const first = sheet.offers[shape][0];
    setOpened(first === undefined ? { shape, over: now } : undefined);
    setOwnFor(first === undefined ? shape : null);
    // A tap on a shape takes its lightest size at once: the model changes as a person taps.
    if (first !== undefined && shape !== now) moves.setSize(first.size);
  };
  const kg = sheet.kgMore;
  return (
    <section
      ref={footRef}
      className="hg-studio-glass hg-panels-card hg-steel-sheet hg-steel-leg-sheet hg-steel-shape-sheet"
      data-part="steel-shape"
      aria-label={hand.partTitle(sheet.part)}
    >
      <div className="hg-panels-page">
        <div className="hg-panels-head">
          <span className="hg-panels-names">
            <span className="hg-panels-title">{hand.partTitle(sheet.part)}</span>
          </span>
        </div>
        <div className="hg-steel-leg-body">
          <div className="hg-steel-shapes" role="radiogroup" aria-label={hand.act.shape}>
            {LEG_SHAPES.map((shape) => (
              <Pressable
                key={shape}
                className="hg-steel-shape"
                accessibilityRole="radio"
                accessibilityState={{ checked: shape === shown }}
                accessibilityLabel={hand.shapeName(shape)}
                onPress={() => pickShape(shape)}
              >
                {sheet.offers[shape][0] === undefined ? null : (
                  <SteelSectionArt size={sheet.offers[shape][0].size} />
                )}
                <span>{hand.shapeName(shape)}</span>
              </Pressable>
            ))}
          </div>
          <div className="hg-steel-sizes" role="radiogroup" aria-label={hand.sizesOf(shown)}>
            {offers.map((offer) => (
              <Pressable
                key={offer.key}
                className="hg-steel-size"
                accessibilityRole="radio"
                accessibilityState={{ checked: sameSize(sheet.size, offer.size) }}
                onPress={() => moves.setSize(offer.size)}
              >
                {offer.name}
              </Pressable>
            ))}
            <Pressable
              className="hg-steel-size"
              accessibilityState={{ expanded: own }}
              onPress={() => setOwnFor(own ? null : shown)}
            >
              <ShellGlyph name="plus" size="sm" tone="current" />
              {hand.own}
            </Pressable>
          </div>
          {own ? <OwnSize shape={shown} words={hand} onUse={moves.setOwnSize} /> : null}
          {sheet.size === null ? null : (
            <p className="hg-steel-leg-more">
              {hand.kgSource(format.withUnit(sheet.size.kgM, 'kg'), source)}
            </p>
          )}
        </div>
        <StudioSteelPartScope
          scopes={sheet.scopes}
          scope={sheet.scope}
          part={sheet.part}
          rows={sheet.rows}
          keep={sheet.keep}
          words={hand}
          onScope={moves.setScope}
        />
        <StudioSteelPartFoot
          canUndo={studio.canUndo}
          words={words}
          said={
            kg === null || kg === 0 ? null : (
              <span className="hg-steel-leg-more">
                {hand.kgMore(format.withUnit(Math.abs(kg), 'kg'), kg > 0)}
              </span>
            )
          }
          onUndo={studio.moves.undo}
          onDone={studio.steel.moves.close}
        />
      </div>
    </section>
  );
}
