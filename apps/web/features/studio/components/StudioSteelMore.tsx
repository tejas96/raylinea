'use client';
import type { SteelScreen, StudioScreen } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { IconButton, Pressable, ShellGlyph, type ShellGlyphName } from '@raylinea/ui';
import { type ReactNode, type Ref, type RefObject, useEffect, useRef } from 'react';
import { focusFor, useKeyLast } from '../hooks/use-key-last';
import { useRadioPanel } from '../hooks/use-radio-panel';
import { WaitingCount, Working } from './StudioSteelTile';

export type MoreStudio = Pick<
  StudioScreen,
  'steel' | 'canRedo' | 'moves' | 'measure' | 'editing' | 'panels' | 'result'
>;

/** On an upright phone More holds the foot as a sheet; a laptop opens it over its button (`M21`). */
export const moreAtFoot = (steel: Pick<SteelScreen, 'held'>, phone: boolean): boolean =>
  phone && steel.held?.kind === 'more';

/** The class of More's own button: a press on it closes the pop-up itself. */
export const MORE_OPENER = 'hg-steel-more-opener';

/** One act under More: its glyph, its name and what it does, in plain words. */
function MoreItem({
  glyph,
  name,
  what,
  disabled = false,
  toLook = 0,
  onPress,
}: {
  glyph: ShellGlyphName;
  name: string;
  what: string;
  disabled?: boolean;
  /** How many of them have something to put right. */
  toLook?: number;
  onPress: () => void;
}) {
  return (
    <Pressable className="hg-steel-more-item" disabled={disabled} onPress={onPress}>
      <ShellGlyph name={glyph} size="md" tone="current" />
      <span className="hg-steel-more-said">
        <b>{name}</b>
        <span>{what}</span>
      </span>
      {toLook > 0 ? <WaitingCount count={toLook} coming={false} /> : null}
      <ShellGlyph name="chevron-right" size="md" tone="current" />
    </Pressable>
  );
}

/** A group of More under its heading; the caller leaves out a group with nothing in it. */
function MoreGroup({ head, children }: { head: string; children: ReactNode }) {
  return (
    <div className="hg-steel-more-group">
      <h3 className="hg-steel-more-head">{head}</h3>
      {children}
    </div>
  );
}

/**
 * *Change* (`M21`): a phone's Redo and *Add a leg* first, then walkways, the lightning rod and the
 * floor, and a phone's Measure last. A laptop holds Redo, Add leg and Measure in its left bar.
 */
function ChangeGroup({
  studio,
  words,
  phone,
}: {
  studio: MoreStudio;
  words: StudioCanvasWords;
  phone: boolean;
}) {
  const { steel } = studio;
  const { hand } = steel;
  const roofs = words.steel.roofs.sheets.more;
  const handWords = words.steel.rows;
  const place = words.steel.hand.place;
  // The design's rod opens on its own foot; with none yet, the Panels step puts one on the roof.
  const rod = hand.rod
    ? () => hand.moves.openRod(null)
    : () => {
        steel.moves.toPanels();
        studio.panels.safetyMoves.openSafety();
      };
  return (
    <MoreGroup head={words.steel.moreChange}>
      {phone ? (
        <MoreItem
          glyph="redo"
          name={words.redo}
          what={words.steel.redoWhat}
          disabled={!studio.canRedo}
          onPress={studio.moves.redo}
        />
      ) : null}
      {phone && steel.legs.add !== null ? (
        <MoreItem
          glyph="post-plus"
          name={place.addLeg}
          what={place.addWhat}
          onPress={steel.legs.add}
        />
      ) : null}
      <MoreItem
        glyph="walkway"
        name={words.steel.walks.more.walks}
        what={words.steel.walks.more.walksWhat}
        toLook={steel.walks.toLook}
        onPress={steel.walks.moves.open}
      />
      <MoreItem glyph="rod" name={handWords.act.rod} what={handWords.act.rodWhat} onPress={rod} />
      <MoreItem
        glyph="slab"
        name={roofs.floor}
        what={roofs.floorWhat}
        onPress={steel.roofs.moves.openFloor}
      />
      {steel.roofs.more.pergola ? (
        <MoreItem
          glyph="canopy"
          name={roofs.pergola}
          what={roofs.pergolaWhat}
          onPress={() => steel.roofs.moves.openFrame('pergola')}
        />
      ) : null}
      {steel.roofs.more.ribs ? (
        <MoreItem
          glyph="lines"
          name={roofs.ribs}
          what={roofs.ribsWhat}
          onPress={() => steel.roofs.moves.openFrame('ribs')}
        />
      ) : null}
      {phone ? (
        <MoreItem
          glyph="measure"
          name={words.steel.measure}
          what={words.steel.measureWhat}
          onPress={() => {
            steel.moves.close();
            studio.measure.moves.toggle();
          }}
        />
      ) : null}
    </MoreGroup>
  );
}

/**
 * More's list: the notes first, then two short groups with headings, *Change* and
 * *See and share*. A phone holds Redo, Add a leg, Measure and All steel here; a laptop has them in its
 * left bar. An act whose screen is not there yet is left out, never shown grey.
 */
function MoreList({
  studio,
  words,
  phone,
}: {
  studio: MoreStudio;
  words: StudioCanvasWords;
  phone: boolean;
}) {
  const { steel } = studio;
  const notes = steel.more?.notes ?? 0;
  const coming = steel.more?.coming ?? false;
  const editable = studio.editing.kind === 'editor';
  const views = words.steel.views.more;
  const { hand } = steel;
  const handWords = words.steel.rows;
  return (
    <>
      {notes > 0 ? (
        <Pressable className="hg-steel-more-item" onPress={steel.moves.openNotes}>
          <ShellGlyph name="info" size="md" tone="current" />
          <span className="hg-steel-more-said">
            <b>{words.steel.notesTitle(notes)}</b>
            <span>{words.steel.notesTook}</span>
          </span>
          {/* The orange count is what waits on an editor; a reader who may only look reads the notes. */}
          {editable ? <WaitingCount count={notes} coming={coming} /> : coming ? <Working /> : null}
          <ShellGlyph name="chevron-right" size="md" tone="current" />
        </Pressable>
      ) : null}
      {editable ? <ChangeGroup {...{ studio, words, phone }} /> : null}
      <MoreGroup head={words.steel.moreShare}>
        <MoreItem
          glyph="people"
          name={views.customer}
          what={views.customerWhat}
          onPress={() => {
            // One part at the foot at a time: More closes, then the customer's card opens.
            steel.moves.close();
            studio.result.customer.show();
          }}
        />
        {phone ? (
          <MoreItem
            glyph="layers"
            name={handWords.list.title}
            what={handWords.list.rows(hand.rowsCount)}
            onPress={hand.moves.openRows}
          />
        ) : null}
        <MoreItem
          glyph="play"
          name={views.build}
          what={views.buildWhat}
          onPress={() => steel.views.moves.open('build')}
        />
        {steel.views.walkable ? (
          <MoreItem
            glyph="person-under"
            name={views.walk}
            what={views.walkWhat}
            onPress={() => steel.views.moves.open('walk')}
          />
        ) : null}
        {editable ? (
          <MoreItem
            glyph="frame-side"
            name={words.steel.follow.frames.more}
            what={words.steel.follow.frames.moreWhat}
            onPress={() => steel.moves.openOwn('frames')}
          />
        ) : null}
        <MoreItem
          glyph="signature"
          name={words.steel.follow.engineer.more}
          what={words.steel.follow.engineer.moreWhat}
          onPress={() => steel.moves.openOwn('engineer')}
        />
      </MoreGroup>
    </>
  );
}

/** More on an upright phone (`M21`): a sheet at the foot, its title and × fixed, its list scrolling. */
export function StudioSteelMore({
  studio,
  words,
  footRef,
}: {
  studio: MoreStudio;
  words: StudioCanvasWords;
  footRef: Ref<HTMLElement> | null;
}) {
  return (
    <section
      ref={footRef}
      className="hg-studio-glass hg-panels-card hg-steel-sheet"
      data-part="steel-more"
      aria-label={words.steel.moreTitle}
    >
      <div className="hg-panels-page">
        <div className="hg-panels-head">
          <span className="hg-panels-names">
            <span className="hg-panels-title">{words.steel.moreTitle}</span>
          </span>
          <IconButton label={words.closeCard} variant="ghost" onClick={studio.steel.moves.close}>
            <ShellGlyph name="close" size="md" />
          </IconButton>
        </div>
        <MoreList studio={studio} words={words} phone />
      </div>
    </section>
  );
}

/**
 * More's pop-up on a laptop, held by the bar it opens over (`StudioSteelBar`): Esc, a press away or More
 * again closes it, and its button takes the focus back. `open`: the pop-up stands now.
 */
export function useMorePop(
  open: boolean,
  close: () => void,
  /** More's button: it takes the focus back once the pop-up closes. */
  opener: RefObject<HTMLElement | null>,
): RefObject<HTMLElement | null> {
  const panel = useRef<HTMLElement>(null);
  useRadioPanel(panel, open, close, opener, `.${MORE_OPENER}`);
  return panel;
}

/**
 * More on a laptop (`M21`): a pop-up over its own button, the bar staying under it. Opened, the focus
 * goes to its first act.
 */
export function StudioSteelMorePop({
  studio,
  words,
  panel,
}: {
  studio: MoreStudio;
  words: StudioCanvasWords;
  panel: RefObject<HTMLElement | null>;
}) {
  const keyed = useKeyLast();
  useEffect(() => {
    focusFor(panel.current?.querySelector<HTMLElement>('button:not(:disabled)'), keyed.current);
  }, [panel, keyed]);
  return (
    <section
      ref={panel}
      className="hg-studio-glass hg-steel-more-pop"
      data-part="steel-more"
      aria-label={words.steel.moreTitle}
    >
      <MoreList studio={studio} words={words} phone={false} />
    </section>
  );
}
