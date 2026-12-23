'use client';
import type { LiePicture, PanelCardView, PanelsMoves, SideTile } from '@raylinea/data/react';
import { FIGURE_SLOT } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Pressable, ShellGlyph, useFormat } from '@raylinea/ui';
import { useRef } from 'react';
import { radioWalk } from '../hooks/radio-walk';
import { usePickedInView } from '../hooks/use-picked-in-view';
import { StudioPanelsPlan } from './StudioPanelsPlan';

interface TileFacts {
  readonly card: PanelCardView;
  readonly moves: PanelsMoves;
  readonly words: StudioCanvasWords['panel'];
  readonly phone: boolean;
}

/** From this many kWh a tile has no room for "a year": the card's own figures say it. */
const YEAR_UNDER_KWH = 100_000;

/** One way the rows may lie: its picture, its count and what it makes in a year. */
function LieTile({
  picture,
  facts,
  short,
  onKey,
}: {
  picture: LiePicture;
  facts: TileFacts;
  /** The energy with no "a year". */
  short: boolean;
  onKey: (key: string) => boolean;
}) {
  const { card, moves, words, phone } = facts;
  const { lie } = picture;
  return (
    <Pressable
      className="hg-panels-tile"
      accessibilityRole="radio"
      accessibilityState={{ checked: picture.picked }}
      focusGroup={{ tabbable: picture.picked, onKey }}
      onPress={() => moves.pickLie(lie)}
    >
      <StudioPanelsPlan plan={card.plan} panels={picture.laid?.panels ?? []} />
      {picture.best ? <span className="hg-panels-best">{words.mostEnergy}</span> : null}
      <span className="hg-panels-tile-name">{words.lie(lie, card.sunNorth, phone)}</span>
      <LieMakes laid={picture.laid} words={words} short={short} />
    </Pressable>
  );
}

/** How many panels a picture shows and what they make; what is still on its way is drawn as a bone. */
function LieMakes({
  laid,
  words,
  short,
}: Pick<LiePicture, 'laid'> & { words: TileFacts['words']; short: boolean }) {
  const format = useFormat();
  if (laid === null) {
    return (
      <span className="hg-panels-tile-line">
        <span className="hg-panel-bone" data-short="true" />
        <span className="hg-panel-bone" />
      </span>
    );
  }
  const [before = '', after = ''] = words
    .countOf(laid.count, format.number(laid.fits))
    .split(FIGURE_SLOT);
  return (
    <span className="hg-panels-tile-line">
      {laid.count === laid.fits ? (
        <b>{words.panels(laid.count)}</b>
      ) : (
        <span>
          {before}
          <b>{format.number(laid.count)}</b>
          {after}
        </span>
      )}
      {laid.kwh === null ? null : <span>{words.energy(format.number(laid.kwh), short)}</span>}
    </span>
  );
}

/**
 * Every panel on offer lies flat on a roof that has no other way: one picture and the reason stand in the
 * four's place, as high as they are, so the card stays still as the slider brings their roof in.
 */
function LieFlat({
  lieFlat,
  facts,
  short,
}: {
  lieFlat: NonNullable<PanelCardView['lieFlat']>;
  facts: TileFacts;
  short: boolean;
}) {
  const { card, words } = facts;
  const picture = card.pictures.find(({ picked }) => picked);
  const laid = picture?.laid ?? null;
  return (
    <div className="hg-panels-tiles" data-lies="flat">
      <span className="hg-panels-tile">
        <StudioPanelsPlan plan={card.plan} panels={laid?.panels ?? []} />
        <span className="hg-panels-tile-name">{words.roofNames(lieFlat)}</span>
        <LieMakes laid={laid} words={words} short={short} />
      </span>
      <span className="hg-panels-line">{words.lieFlat(lieFlat.length)}</span>
    </div>
  );
}

/** One side of a sloped roof: a person turns each on or off. */
function SideOfRoof({ side, facts }: { side: SideTile; facts: TileFacts }) {
  const { card, moves, words } = facts;
  const format = useFormat();
  return (
    <Pressable
      className="hg-panels-tile"
      accessibilityRole="checkbox"
      accessibilityState={{ checked: side.on }}
      onPress={() => moves.toggleSide(side.key)}
    >
      <StudioPanelsPlan plan={card.plan} lit={side.faces} panels={side.panels} free={side.free} />
      <span className="hg-panels-tick" data-on={side.on}>
        {side.on ? <ShellGlyph name="check" size="sm" tone="current" /> : null}
      </span>
      <span className="hg-panels-tile-name">{words.side(side.way, side.name)}</span>
      <span className="hg-panels-tile-line">
        <b>{words.sideFits(side.fits)}</b>
        <span>{words.sideSun(Number(format.number(side.sunPercent)))}</span>
      </span>
    </Pressable>
  );
}

/**
 * The card's choice as pictures of the person's own roof (`T-M05-004`, S9 to S13): the four ways a
 * flat roof's rows may lie, or the sides of a sloped one. One side alone needs no picture.
 */
export function StudioPanelsTiles(facts: TileFacts) {
  const { card, moves, words } = facts;
  const row = useRef<HTMLDivElement>(null);
  usePickedInView(row, card.pictures.find(({ picked }) => picked)?.lie ?? null);
  const walk = radioWalk(
    row,
    card.pictures.map(
      ({ lie }) =>
        () =>
          moves.pickLie(lie),
    ),
  );
  const short = facts.phone || card.pictures.some(({ laid }) => (laid?.kwh ?? 0) >= YEAR_UNDER_KWH);
  if (card.lieFlat !== null) return <LieFlat {...{ facts, short }} lieFlat={card.lieFlat} />;
  if (card.pictures.length > 0) {
    return (
      <div
        ref={row}
        className="hg-panels-tiles"
        data-lies="ways"
        role="radiogroup"
        aria-label={words.howTheyLie}
        aria-busy={card.status === 'placing'}
      >
        {card.pictures.map((picture, i) => (
          <LieTile
            key={picture.lie}
            picture={picture}
            facts={facts}
            short={short}
            onKey={walk(i)}
          />
        ))}
      </div>
    );
  }
  if (card.sides.length === 0) return null;
  return (
    <fieldset className="hg-panels-tiles" data-count={card.sides.length} aria-label={words.sides}>
      {card.sides.map((side) => (
        <SideOfRoof key={side.key} side={side} facts={facts} />
      ))}
    </fieldset>
  );
}
